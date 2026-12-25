import { LIVE_SHOW_MOMENTS, type LiveShowMomentContent } from "../data/liveMoments";
import {
  addBasePopularity,
  addStat,
  addTemporaryTeamBonus,
  applyActionExtraEffect,
  changeStatus,
  rollActionExtra,
} from "./actions";
import { equipmentModifier } from "./career";
import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import {
  ACTION_POINT_COSTS,
  SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY,
  STYLE_MODIFIERS,
  VENUE_DIFFICULTY,
} from "./constants";
import {
  averageStatusModifier,
  clamp,
  performanceRatingFromDifference,
  performanceRatingLabel,
  roundToOneDecimal,
  shiftPerformanceRating,
} from "./formulas";
import { nextRandom, randomInteger } from "./rng";
import { selectAbsoluteMonth, selectBandAttributes } from "./selectors";
import type {
  ActionFeedback,
  ActivePerformanceSession,
  DomainFailure,
  EffectRecord,
  GameState,
  LiveShowMomentOption,
  PerformanceApproach,
  PerformancePlan,
  PerformanceRating,
} from "./types";

export type PerformanceSessionResult =
  | {
      ok: true;
      state: GameState;
      session: ActivePerformanceSession;
      feedback?: ActionFeedback;
    }
  | {
      ok: false;
      state: GameState;
      error: DomainFailure;
    };

function sessionFailure(
  state: GameState,
  code: DomainFailure["code"],
  message: string,
): PerformanceSessionResult {
  return {
    ok: false,
    state,
    error: { code, message },
  };
}

function selectEligibleMoment(
  state: GameState,
  venueLevel: PerformancePlan["venueLevel"],
): LiveShowMomentContent {
  const genre = state.band.genre;
  const venueEligible = LIVE_SHOW_MOMENTS.filter((moment) => {
    const minOk =
      moment.minVenueLevel === undefined || venueLevel >= moment.minVenueLevel;
    const maxOk =
      moment.maxVenueLevel === undefined || venueLevel <= moment.maxVenueLevel;
    const genreOk =
      moment.genres === undefined || moment.genres.includes(genre);
    return minOk && maxOk && genreOk;
  });
  const pool = venueEligible.length > 0 ? venueEligible : LIVE_SHOW_MOMENTS;
  const roll = randomInteger(state.rng, 0, pool.length - 1);
  state.rng = roll.rng;
  return pool[roll.value];
}

function statScoreForMomentOption(
  state: GameState,
  option: LiveShowMomentOption,
): number {
  const attributes = selectBandAttributes(state);
  switch (option.checkStat) {
    case "musicianship":
      return clamp(
        attributes.musicianship +
          (state.band.genre === "metal"
            ? STYLE_MODIFIERS.metal.albumMusicianship
            : 0),
      );
    case "stagecraft":
      return attributes.stagecraft;
    case "teamSpirit":
      return attributes.teamSpirit;
    case "equipment":
      return 40 + equipmentModifier(state, "performanceCheckBonus") * 8;
  }
}

function computePreliminaryPerformance(
  state: GameState,
  session: ActivePerformanceSession,
): { difference: number; rating: PerformanceRating } {
  const plan = session.plan;
  const attributes = selectBandAttributes(state);
  const chemistry = summarizeBandChemistryBonuses(state.members);
  const effectiveMusicianship = clamp(
    attributes.musicianship +
      (state.band.genre === "metal"
        ? STYLE_MODIFIERS.metal.albumMusicianship
        : 0),
  );
  const baseAbility =
    effectiveMusicianship * 0.4 +
    attributes.stagecraft * 0.4 +
    attributes.teamSpirit * 0.2;
  const bestAlbumQuality = state.releasedAlbums.reduce(
    (best, album) => Math.max(best, album.quality),
    0,
  );
  const genreModifier = STYLE_MODIFIERS[state.band.genre].performance;
  const rngSpread = STYLE_MODIFIERS[state.band.genre].liveRngSpread;
  const randomResult = randomInteger(state.rng, -rngSpread, rngSpread);
  state.rng = randomResult.rng;

  const difference = roundToOneDecimal(
    baseAbility +
      bestAlbumQuality +
      averageStatusModifier(state.members) +
      genreModifier +
      chemistry.performanceCheck +
      equipmentModifier(state, "performanceCheckBonus") -
      VENUE_DIFFICULTY[plan.venueLevel] +
      (plan.kind === "selfOrganized"
        ? -SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY
        : 0) +
      session.accumulatedDifferenceBonus +
      randomResult.value,
  );

  return {
    difference,
    rating: performanceRatingFromDifference(difference),
  };
}

function settlePerformanceSession(
  nextState: GameState,
  attemptEncore: boolean,
): { session: ActivePerformanceSession; feedback: ActionFeedback } {
  const session = nextState.month.activePerformance!;
  const plan = session.plan;
  const effects: EffectRecord[] = [];
  const messages: string[] = [];

  let finalRating: PerformanceRating = session.preliminaryRating ?? "steady";
  const finalDifference = session.preliminaryDifference ?? 0;
  let encoreSucceeded: boolean | null = null;
  let encoreBonusPopularity = 0;
  let encoreBelongingBonus = 0;

  if (attemptEncore) {
    const attributes = selectBandAttributes(nextState);
    const chemistry = summarizeBandChemistryBonuses(nextState.members);
    const baseChance =
      0.45 +
      (attributes.stagecraft - 50) * 0.005 +
      (attributes.teamSpirit - 50) * 0.004 +
      averageStatusModifier(nextState.members) * 0.02;
    const genreEncoreBonus =
      STYLE_MODIFIERS[nextState.band.genre].encoreBonusPercent / 100;
    const chemistryEncoreBonus = chemistry.encoreBonus / 100;
    const successChance = clamp(
      baseChance + genreEncoreBonus + chemistryEncoreBonus,
      0.15,
      0.92,
    );
    const roll = nextRandom(nextState.rng);
    nextState.rng = roll.rng;

    if (roll.value < successChance) {
      encoreSucceeded = true;
      const wasAlreadyLegendary = finalRating === "legendary";
      finalRating = shiftPerformanceRating(finalRating, 1);
      encoreBelongingBonus = 2;
      encoreBonusPopularity =
        finalRating === "legendary" ? (wasAlreadyLegendary ? 3 : 2) : 1;
      messages.push(
        "返场加演引爆全场！台下的欢呼一直延续到灯光重新亮起。",
      );
    } else {
      encoreSucceeded = false;
      finalRating = shiftPerformanceRating(finalRating, -1);
      messages.push(
        "体力见底让返场段落略显松垮，整场演出的最终评价回落了一档。",
      );
    }
  }

  const paymentMultiplier: Record<PerformanceRating, number> = {
    accident: 0.5,
    barelyCompleted: 1,
    steady: 1,
    crowdIgnited: 1.2,
    legendary: 1.5,
  };
  const popularityMultiplier: Record<PerformanceRating, number> = {
    accident: -0.5,
    barelyCompleted: 0,
    steady: 1,
    crowdIgnited: 1.5,
    legendary: 2,
  };
  const excellent =
    finalRating === "crowdIgnited" || finalRating === "legendary";
  const riskMultiplier =
    session.approach === "improvisedRisk" && excellent ? 1.25 : 1;

  const grossPayment = Math.round(
    plan.fee * paymentMultiplier[finalRating] * riskMultiplier,
  );
  const upfrontCost = plan.upfrontCost ?? 0;
  const netPayment = grossPayment - upfrontCost;

  // Upfront cost was deducted on startPerformanceSession, so credit grossPayment now.
  nextState.band.funds += grossPayment;
  effects.push({
    target: "band",
    label: "funds",
    amount: netPayment,
    unit: "currency",
  });

  let popularityChange: number;
  if (finalRating === "accident") {
    popularityChange = -Math.ceil(plan.basePopularity / 2);
  } else {
    popularityChange =
      Math.round(
        plan.basePopularity *
          popularityMultiplier[finalRating] *
          (plan.kind === "selfOrganized" ? 1.2 : 1) *
          riskMultiplier,
      ) +
      session.accumulatedPopularityBonus +
      encoreBonusPopularity;
  }
  addBasePopularity(nextState, popularityChange, effects);

  const baseStatusDrop =
    plan.venueLevel >= 4 || (plan.actionPointCost ?? 2) === 3 ? -2 : -1;
  const totalStatusDrop =
    baseStatusDrop + session.accumulatedStatusDelta + (attemptEncore ? -1 : 0);
  nextState.members.forEach((member) =>
    changeStatus(member, totalStatusDrop, effects),
  );

  const totalBelongingDelta =
    session.accumulatedBelongingDelta + encoreBelongingBonus;
  if (totalBelongingDelta !== 0) {
    nextState.members.forEach((member) =>
      addStat(member, "belonging", totalBelongingDelta, effects),
    );
  }

  if (excellent) {
    nextState.members.forEach((member) =>
      addStat(member, "performance", 1, effects),
    );
    if (nextState.band.genre === "punk") {
      addTemporaryTeamBonus(nextState, 2, effects);
    }
  }

  if (
    session.approach === "promoteAlbum" &&
    finalRating !== "accident" &&
    finalRating !== "barelyCompleted" &&
    nextState.releasedAlbums.length > 0
  ) {
    const latestAlbum =
      nextState.releasedAlbums[nextState.releasedAlbums.length - 1];
    latestAlbum.royaltyMonthsRemaining += 3;
    messages.push(
      `现场力推奏效，《${latestAlbum.title}》的长尾版税周期延长 3 个月。`,
    );
  }

  nextState.month.hadPublicActivity = true;
  if (!nextState.month.usedActions.includes("performance")) {
    nextState.month.usedActions.push("performance");
  }

  const title = plan.title ?? `${plan.venueLevel} 级场地演出`;
  messages.unshift(
    `${title}：${performanceRatingLabel(finalRating)}，获得 ¥${grossPayment.toLocaleString(
      "zh-CN",
    )} 报酬。`,
  );

  const absoluteMonth = selectAbsoluteMonth(nextState);
  const performanceId = `show-${absoluteMonth}-${nextState.performanceRecords.length + 1}`;
  nextState.performanceRecords.push({
    id: performanceId,
    month: absoluteMonth,
    title,
    kind: plan.kind,
    venueLevel: plan.venueLevel,
    rating: finalRating,
    difference: finalDifference,
    grossPayment,
    upfrontCost,
    netPayment,
    popularityChange,
    excellent,
    encoreAttempted: attemptEncore,
    encoreSucceeded: encoreSucceeded ?? undefined,
  });

  if (excellent && plan.venueLevel === 3) {
    nextState.performanceMilestones.excellentLevel3 = true;
  }
  if (excellent && plan.venueLevel === 4) {
    nextState.performanceMilestones.excellentLevel4 = true;
  }

  const command = { type: "performance" as const, plan };
  const extra = rollActionExtra(nextState, command, nextState.members);
  applyActionExtraEffect(nextState, command, extra, effects, messages);

  const feedback: ActionFeedback = {
    actionId: "performance",
    title: "演出",
    actionPointsSpent: plan.actionPointCost ?? ACTION_POINT_COSTS.performance,
    effects,
    messages: [...messages, extra.message],
    extra,
  };
  nextState.month.feedback.push(feedback);
  nextState.history.push({
    id: `performance-${absoluteMonth}-${nextState.history.length}`,
    month: absoluteMonth,
    type: finalRating === "legendary" ? "milestone" : "performance",
    title: `${title} · ${performanceRatingLabel(finalRating)}${
      attemptEncore && encoreSucceeded ? "（Encore）" : ""
    }`,
    description: `演出差值 ${finalDifference}，人气变化 ${
      popularityChange >= 0 ? "+" : ""
    }${popularityChange}。`,
  });

  const settledSnapshot: ActivePerformanceSession = {
    ...session,
    stage: "settled",
    preliminaryRating: finalRating,
    encoreAttempted: attemptEncore,
    encoreSucceeded,
  };
  nextState.month.activePerformance = null;

  return { session: settledSnapshot, feedback };
}

export function startPerformanceSession(
  state: GameState,
  plan: PerformancePlan,
): PerformanceSessionResult {
  if (state.status !== "active") {
    return sessionFailure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  if (state.month.activePerformance !== null) {
    return sessionFailure(
      state,
      "PERFORMANCE_IN_PROGRESS",
      "当前已有一场进行中的演出",
    );
  }
  if (state.month.usedActions.includes("performance")) {
    return sessionFailure(
      state,
      "ACTION_ALREADY_USED",
      "同一个行动每个月只能执行一次",
    );
  }
  if (plan.venueLevel > state.band.unlockedVenueLevel) {
    return sessionFailure(state, "INVALID_COMMAND", "该级别场地尚未解锁");
  }
  if (plan.kind === "selfOrganized" && plan.venueLevel >= 4) {
    return sessionFailure(
      state,
      "INVALID_COMMAND",
      "四级和五级场地只能通过正式邀请参加",
    );
  }
  if (plan.kind === "invited" && plan.invitationId) {
    const invitation = state.month.performanceInvitations.find(
      (item) => item.id === plan.invitationId,
    );
    if (
      !invitation ||
      invitation.expiresAtMonth !== selectAbsoluteMonth(state) ||
      invitation.venueLevel !== plan.venueLevel
    ) {
      return sessionFailure(state, "INVALID_COMMAND", "这份演出邀请已经失效");
    }
  }

  const apCost: 2 | 3 = plan.actionPointCost ?? 2;
  if (state.month.actionPointsRemaining < apCost) {
    return sessionFailure(
      state,
      "NOT_ENOUGH_ACTION_POINTS",
      "本月剩余行动点不足",
    );
  }

  const upfrontCost = plan.upfrontCost ?? 0;
  if (upfrontCost > 0 && upfrontCost > state.band.funds) {
    return sessionFailure(
      state,
      "NOT_ENOUGH_FUNDS",
      "乐队资金不足，无法支付场租",
    );
  }

  const nextState = cloneGameState(state);
  nextState.month.actionPointsRemaining -= apCost;
  if (upfrontCost > 0) {
    nextState.band.funds -= upfrontCost;
  }
  if (plan.invitationId) {
    nextState.month.performanceInvitations =
      nextState.month.performanceInvitations.filter(
        (item) => item.id !== plan.invitationId,
      );
  }

  const session: ActivePerformanceSession = {
    plan: {
      ...plan,
      actionPointCost: apCost,
      upfrontCost,
    },
    stage: "approach",
    approach: null,
    momentId: null,
    momentTitle: null,
    momentText: null,
    momentOptions: [],
    chosenMomentOptionId: null,
    momentOutcomeText: null,
    accumulatedDifferenceBonus: 0,
    accumulatedPopularityBonus: 0,
    accumulatedBelongingDelta: 0,
    accumulatedStatusDelta: 0,
    preliminaryDifference: null,
    preliminaryRating: null,
    encoreAttempted: false,
    encoreSucceeded: null,
  };
  nextState.month.activePerformance = session;

  return {
    ok: true,
    state: nextState,
    session,
  };
}

export function choosePerformanceApproach(
  state: GameState,
  approach: PerformanceApproach,
): PerformanceSessionResult {
  if (state.status !== "active") {
    return sessionFailure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  const active = state.month.activePerformance;
  if (!active) {
    return sessionFailure(
      state,
      "NO_ACTIVE_PERFORMANCE",
      "当前没有正在进行的演出",
    );
  }
  if (active.stage !== "approach") {
    return sessionFailure(
      state,
      "INVALID_PERFORMANCE_STAGE",
      "当前演出阶段不能再选择歌单策略",
    );
  }
  if (approach === "promoteAlbum" && state.releasedAlbums.length === 0) {
    return sessionFailure(
      state,
      "INVALID_COMMAND",
      "还没有已发行专辑，无法选择强推新专曲目",
    );
  }

  const nextState = cloneGameState(state);
  const session = nextState.month.activePerformance!;
  session.approach = approach;
  if (approach === "steadySetlist") {
    session.accumulatedDifferenceBonus += 3;
  } else if (approach === "promoteAlbum") {
    session.accumulatedDifferenceBonus -= 2;
  } else {
    session.accumulatedDifferenceBonus -= 6;
  }

  const moment = selectEligibleMoment(nextState, session.plan.venueLevel);
  session.momentId = moment.id;
  session.momentTitle = moment.title;
  session.momentText = moment.text;
  session.momentOptions = moment.options.map((option) => ({ ...option }));
  session.stage = "moment";

  return {
    ok: true,
    state: nextState,
    session,
  };
}

export function resolvePerformanceMoment(
  state: GameState,
  optionId: string,
): PerformanceSessionResult {
  if (state.status !== "active") {
    return sessionFailure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  const active = state.month.activePerformance;
  if (!active) {
    return sessionFailure(
      state,
      "NO_ACTIVE_PERFORMANCE",
      "当前没有正在进行的演出",
    );
  }
  if (active.stage !== "moment") {
    return sessionFailure(
      state,
      "INVALID_PERFORMANCE_STAGE",
      "当前演出阶段不处于现场突发处理",
    );
  }

  const option = active.momentOptions.find((item) => item.id === optionId);
  if (!option) {
    return sessionFailure(state, "INVALID_COMMAND", "找不到对应的现场应对选项");
  }

  const nextState = cloneGameState(state);
  const session = nextState.month.activePerformance!;
  const statScore = statScoreForMomentOption(nextState, option);
  const threshold =
    VENUE_DIFFICULTY[session.plan.venueLevel] + option.difficultyDelta;
  const checkRoll = randomInteger(nextState.rng, -10, 10);
  nextState.rng = checkRoll.rng;

  const passed = statScore + checkRoll.value >= threshold;
  session.chosenMomentOptionId = option.id;
  session.accumulatedStatusDelta += option.statusDelta;

  if (passed) {
    session.accumulatedDifferenceBonus +=
      4 + Math.max(0, Math.round(option.difficultyDelta / 2));
    session.accumulatedPopularityBonus += option.popularityBonus;
    session.accumulatedBelongingDelta += Math.max(0, option.belongingDelta);
    session.momentOutcomeText = `应对奏效！「${option.label}」稳住了全场气场，现场张力显著抬升。`;
  } else {
    session.accumulatedDifferenceBonus -= 4;
    session.accumulatedBelongingDelta += Math.min(0, option.belongingDelta);
    session.momentOutcomeText = `现场突发未能完全压住：「${option.label}」略显仓促，乐队在后半段尽力找回节奏。`;
  }

  const preliminary = computePreliminaryPerformance(nextState, session);
  session.preliminaryDifference = preliminary.difference;
  session.preliminaryRating = preliminary.rating;

  if (preliminary.rating === "accident") {
    const settled = settlePerformanceSession(nextState, false);
    return {
      ok: true,
      state: nextState,
      session: settled.session,
      feedback: settled.feedback,
    };
  }

  session.stage = "encore";
  return {
    ok: true,
    state: nextState,
    session,
  };
}

export function finishPerformanceSession(
  state: GameState,
  attemptEncore: boolean,
): PerformanceSessionResult {
  if (state.status !== "active") {
    return sessionFailure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  const active = state.month.activePerformance;
  if (!active) {
    return sessionFailure(
      state,
      "NO_ACTIVE_PERFORMANCE",
      "当前没有正在进行的演出",
    );
  }
  if (active.stage !== "encore") {
    return sessionFailure(
      state,
      "INVALID_PERFORMANCE_STAGE",
      "当前演出尚未进入返场结算阶段",
    );
  }

  const nextState = cloneGameState(state);
  const settled = settlePerformanceSession(nextState, attemptEncore);
  return {
    ok: true,
    state: nextState,
    session: settled.session,
    feedback: settled.feedback,
  };
}
