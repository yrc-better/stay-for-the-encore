import {
  LIVE_SHOW_MOMENTS,
  type LiveShowMomentContent,
} from "../data/liveMoments";
import { evaluateBandRank } from "./bandLadder";
import { equipmentModifier } from "./career";
import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import {
  ACTION_POINT_COSTS,
  DEFAULT_PERFORMANCE_FEE,
  DEFAULT_PERFORMANCE_POPULARITY,
  SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY,
  STYLE_MODIFIERS,
  VENUE_DIFFICULTY,
} from "./constants";
import {
  averageMoodModifier,
  clamp,
  energyNumericModifier,
  performanceRatingFromDifference,
  performanceRatingLabel,
  roundToOneDecimal,
  scalePositiveGrowth,
  shiftMood,
  shiftPerformanceRating,
} from "./formulas";
import { nextRandom, randomInteger } from "./rng";
import { selectAbsoluteMonth, selectBandAttributes } from "./selectors";
import { summarizeTeamTalents } from "./talents";
import type {
  ActionExecution,
  ActionFeedback,
  ActivePerformanceSession,
  DomainFailure,
  EffectRecord,
  GameState,
  InspirationItem,
  LiveShowMomentOption,
  PerformanceApproach,
  PerformancePlan,
  PerformanceRating,
} from "./types";
import { dropInspiration } from "./works";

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

export interface PerformanceRiskAssessment {
  difference: number;
  expectedRating: PerformanceRating;
  label: "稳妥" | "有挑战" | "很难";
}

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

function quickFailure(
  state: GameState,
  code: DomainFailure["code"],
  message: string,
): ActionExecution {
  return {
    ok: false,
    state,
    error: { code, message },
  };
}

export function normalizePerformancePlan(
  plan?: PerformancePlan,
): PerformancePlan {
  if (plan) {
    return {
      ...plan,
      actionPointCost:
        plan.actionPointCost ?? (plan.venueLevel >= 4 ? 3 : 2),
      upfrontCost: plan.upfrontCost ?? 0,
    };
  }
  return {
    kind: "selfOrganized",
    venueLevel: 1,
    fee: DEFAULT_PERFORMANCE_FEE[1],
    basePopularity: DEFAULT_PERFORMANCE_POPULARITY[1],
    upfrontCost: 2_000,
    actionPointCost: 2,
    title: "自主小型演出",
  };
}

function validatePerformanceStart(
  state: GameState,
  plan: PerformancePlan,
): DomainFailure | null {
  if (state.status !== "active") {
    return { code: "GAME_ENDED", message: "乐队生涯已经结束" };
  }
  if (state.month.activePerformance !== null) {
    return {
      code: "PERFORMANCE_IN_PROGRESS",
      message: "当前已有一场进行中的演出",
    };
  }
  if (state.month.usedActions.includes("liveShow")) {
    return {
      code: "ACTION_ALREADY_USED",
      message: "本月已经登台演出过一次",
    };
  }
  if (plan.venueLevel > state.band.unlockedVenueLevel) {
    return { code: "INVALID_COMMAND", message: "该级别场地尚未解锁" };
  }
  if (plan.kind === "selfOrganized" && plan.venueLevel >= 4) {
    return {
      code: "INVALID_COMMAND",
      message: "四级和五级场地只能通过正式邀请参加",
    };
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
      return { code: "INVALID_COMMAND", message: "这份演出邀请已经失效" };
    }
  }
  const apCost = plan.actionPointCost ?? ACTION_POINT_COSTS.liveShow;
  if (state.month.actionPointsRemaining < apCost) {
    return { code: "NOT_ENOUGH_ACTION_POINTS", message: "本月剩余行动点不足" };
  }
  const upfrontCost = plan.upfrontCost ?? 0;
  if (upfrontCost > 0 && upfrontCost > state.band.funds) {
    return { code: "NOT_ENOUGH_FUNDS", message: "乐队资金不足，无法支付场租" };
  }
  return null;
}

function basePerformanceDifference(
  state: GameState,
  plan: PerformancePlan,
): number {
  const attributes = selectBandAttributes(state);
  const chemistry = summarizeBandChemistryBonuses(state.members);
  const effectiveMusicianship = clamp(
    state.band.musicianship +
      (state.band.genre === "metal"
        ? STYLE_MODIFIERS.metal.albumMusicianship
        : 0),
  );
  const baseAbility =
    effectiveMusicianship * 0.4 +
    attributes.stagecraft * 0.4 +
    attributes.teamSpirit * 0.2;
  const bestWorkScore = state.releasedWorks.reduce(
    (best, work) => Math.max(best, work.criticScore),
    0,
  );
  const bestWorkBonus = Math.min(7, bestWorkScore * 0.65);
  const conditionMod =
    energyNumericModifier(state.band.energy) * 0.7 +
    averageMoodModifier(state.members) * 0.8;
  const genreModifier = STYLE_MODIFIERS[state.band.genre].performance;

  return (
    baseAbility +
    bestWorkBonus +
    conditionMod +
    genreModifier +
    chemistry.performanceCheck +
    equipmentModifier(state, "performanceCheckBonus") -
    VENUE_DIFFICULTY[plan.venueLevel] +
    (plan.kind === "selfOrganized"
      ? -SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY
      : 0)
  );
}

export function estimatePerformanceRisk(
  state: GameState,
  plan: PerformancePlan,
): PerformanceRiskAssessment {
  const difference = roundToOneDecimal(basePerformanceDifference(state, plan));
  const expectedRating = performanceRatingFromDifference(difference);
  const label =
    difference >= 4 ? "稳妥" : difference >= -10 ? "有挑战" : "很难";
  return { difference, expectedRating, label };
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
        state.band.musicianship +
          (state.band.genre === "metal"
            ? STYLE_MODIFIERS.metal.albumMusicianship
            : 0),
      );
    case "stagecraft":
      return attributes.stagecraft;
    case "teamSpirit":
      return attributes.teamSpirit;
    case "equipment":
      return 42 + equipmentModifier(state, "performanceCheckBonus") * 8;
  }
}

function computePreliminaryPerformance(
  state: GameState,
  plan: PerformancePlan,
  accumulatedDifferenceBonus: number,
): { difference: number; rating: PerformanceRating } {
  const rngSpread = STYLE_MODIFIERS[state.band.genre].liveRngSpread;
  const randomResult = randomInteger(state.rng, -rngSpread, rngSpread);
  state.rng = randomResult.rng;

  const difference = roundToOneDecimal(
    basePerformanceDifference(state, plan) +
      accumulatedDifferenceBonus +
      randomResult.value,
  );

  return {
    difference,
    rating: performanceRatingFromDifference(difference),
  };
}

interface SettleShowInput {
  plan: PerformancePlan;
  approach: PerformanceApproach | null;
  preliminaryDifference: number;
  preliminaryRating: PerformanceRating;
  accumulatedPopularityBonus: number;
  accumulatedBelongingDelta: number;
  accumulatedStatusDelta: number;
  attemptEncore: boolean;
  isQuickPerform: boolean;
}

function settlePerformanceCommon(
  nextState: GameState,
  input: SettleShowInput,
): {
  finalRating: PerformanceRating;
  encoreSucceeded: boolean | null;
  feedback: ActionFeedback;
} {
  const { plan, attemptEncore } = input;
  const effects: EffectRecord[] = [];
  const messages: string[] = [];

  let finalRating: PerformanceRating = input.preliminaryRating;
  const finalDifference = input.preliminaryDifference;
  let encoreSucceeded: boolean | null = null;
  let encoreBonusPopularity = 0;
  let encoreBondBonus = 0;

  if (attemptEncore) {
    const attributes = selectBandAttributes(nextState);
    const chemistry = summarizeBandChemistryBonuses(nextState.members);
    const teamTalents = summarizeTeamTalents(nextState.members);
    const baseChance =
      0.44 +
      (attributes.stagecraft - 50) * 0.005 +
      (attributes.teamSpirit - 50) * 0.004 +
      (nextState.band.energy - 60) * 0.003;
    const genreEncoreBonus =
      STYLE_MODIFIERS[nextState.band.genre].encoreBonusPercent / 100;
    const chemistryEncoreBonus = chemistry.encoreBonus / 100;
    const talentEncoreBonus = teamTalents.encoreBonusPercent / 100;
    const successChance = clamp(
      baseChance + genreEncoreBonus + chemistryEncoreBonus + talentEncoreBonus,
      0.15,
      0.92,
    );
    const roll = nextRandom(nextState.rng);
    nextState.rng = roll.rng;

    if (roll.value < successChance) {
      encoreSucceeded = true;
      const wasAlreadyLegendary = finalRating === "legendary";
      finalRating = shiftPerformanceRating(finalRating, 1);
      encoreBondBonus = 3;
      encoreBonusPopularity =
        finalRating === "legendary" ? (wasAlreadyLegendary ? 4 : 3) : 2;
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
    barelyCompleted: 0.85,
    steady: 0.95,
    crowdIgnited: 1.15,
    legendary: 1.35,
  };
  const popularityMultiplier: Record<PerformanceRating, number> = {
    accident: -0.5,
    barelyCompleted: 0.3,
    steady: 1,
    crowdIgnited: 1.35,
    legendary: 1.75,
  };
  const reputationDeltaByRating: Record<PerformanceRating, number> = {
    accident: -3,
    barelyCompleted: 0,
    steady: 1,
    crowdIgnited: 2,
    legendary: 4,
  };

  const excellent =
    finalRating === "crowdIgnited" || finalRating === "legendary";
  const riskMultiplier =
    input.approach === "improvisedRisk" && excellent ? 1.25 : 1;

  // Large festival / arena tours split production/stage crew expenses
  const tourProductionShare =
    plan.venueLevel === 5 ? 0.38 : plan.venueLevel === 4 ? 0.58 : 1;
  const grossPayment = Math.round(
    plan.fee *
      paymentMultiplier[finalRating] *
      riskMultiplier *
      tourProductionShare,
  );
  const upfrontCost = plan.upfrontCost ?? 0;
  const netPayment = grossPayment - upfrontCost;

  // Upfront cost was deducted on start, so credit grossPayment now.
  nextState.band.funds += grossPayment;
  effects.push({
    target: "band",
    label: "funds",
    amount: netPayment,
    unit: "currency",
  });

  // Energy cost: -18 regular / -28 large, plus moment/encore stamina cost
  const baseEnergyCost =
    plan.venueLevel >= 4 || (plan.actionPointCost ?? 2) === 3 ? 28 : 18;
  const momentEnergyCost = Math.max(0, -input.accumulatedStatusDelta) * 6;
  const encoreEnergyCost = attemptEncore ? 10 : 0;
  const totalEnergyCost = baseEnergyCost + momentEnergyCost + encoreEnergyCost;

  const energyBefore = nextState.band.energy;
  nextState.band.energy = clamp(energyBefore - totalEnergyCost);
  if (nextState.band.energy !== energyBefore) {
    effects.push({
      target: "band",
      label: "energy",
      amount: nextState.band.energy - energyBefore,
      unit: "point",
    });
  }

  // Popularity change
  let popularityChange: number;
  if (finalRating === "accident") {
    popularityChange = -Math.max(1, Math.ceil(plan.basePopularity / 2));
  } else {
    popularityChange =
      Math.max(
        finalRating === "barelyCompleted" ? 0 : 1,
        Math.round(
          plan.basePopularity *
            popularityMultiplier[finalRating] *
            (plan.kind === "selfOrganized" ? 1.2 : 1) *
            riskMultiplier,
        ),
      ) +
      input.accumulatedPopularityBonus +
      encoreBonusPopularity;
  }

  const popBefore = nextState.band.popularity;
  const scaledPopChange = scalePositiveGrowth(popBefore, popularityChange);
  nextState.band.popularity = clamp(popBefore + scaledPopChange);
  if (nextState.band.popularity !== popBefore) {
    effects.push({
      target: "band",
      label: "popularity",
      amount: nextState.band.popularity - popBefore,
      unit: "point",
    });
  }

  // Reputation change
  const rawRepDelta =
    reputationDeltaByRating[finalRating] +
    (plan.venueLevel >= 4 && excellent ? 1 : 0);
  const repDelta = scalePositiveGrowth(nextState.band.reputation, rawRepDelta);
  const repBefore = nextState.band.reputation;
  nextState.band.reputation = clamp(repBefore + repDelta);
  if (nextState.band.reputation !== repBefore) {
    effects.push({
      target: "band",
      label: "reputation",
      amount: nextState.band.reputation - repBefore,
      unit: "point",
    });
  }

  // Bond & mood updates
  const totalBondDelta =
    input.accumulatedBelongingDelta +
    encoreBondBonus +
    (finalRating === "legendary" ? 3 : finalRating === "crowdIgnited" ? 1 : 0) +
    (finalRating === "accident" ? -2 : 0);
  if (totalBondDelta !== 0) {
    for (const member of nextState.members) {
      member.bond = clamp(member.bond + totalBondDelta);
    }
    effects.push({
      target: "all",
      label: "bond",
      amount: totalBondDelta,
      unit: "point",
    });
  }

  if (excellent) {
    const musBefore = nextState.band.musicianship;
    nextState.band.musicianship = clamp(musBefore + 1);
    if (nextState.band.musicianship !== musBefore) {
      effects.push({
        target: "band",
        label: "musicianship",
        amount: 1,
        unit: "point",
      });
    }
    for (const member of nextState.members) {
      member.mood = shiftMood(member.mood, 1);
    }
    if (nextState.band.genre === "punk") {
      nextState.band.temporaryTeamBonus = clamp(
        nextState.band.temporaryTeamBonus + 2,
        0,
        20,
      );
    }
  } else if (finalRating === "accident") {
    for (const member of nextState.members) {
      member.mood = shiftMood(member.mood, -1);
    }
  }

  // Promote latest work extends royalty tail
  if (
    input.approach === "promoteAlbum" &&
    finalRating !== "accident" &&
    finalRating !== "barelyCompleted" &&
    nextState.releasedWorks.length > 0
  ) {
    const latestWork =
      nextState.releasedWorks[nextState.releasedWorks.length - 1];
    latestWork.royaltyMonthsRemaining += 3;
    messages.push(
      `现场力推奏效，《${latestWork.title}》的长尾版税周期延长 3 个月。`,
    );
  }

  // Drop "liveShow" inspiration on crowdIgnited / legendary
  let droppedInspiration: InspirationItem | null = null;
  if (excellent) {
    const teamTalents = summarizeTeamTalents(nextState.members);
    const dropChance =
      finalRating === "legendary"
        ? 1.0
        : clamp(0.6 + teamTalents.inspirationDropBonusPercent / 100, 0, 0.9);
    const dropRoll = nextRandom(nextState.rng);
    nextState.rng = dropRoll.rng;
    if (dropRoll.value < dropChance) {
      droppedInspiration = dropInspiration(nextState, "liveShow");
      messages.push(
        `现场情绪炸出新灵感：「${droppedInspiration.name}」（${droppedInspiration.moodTag}）！`,
      );
    }
  }

  // Reset monthsSinceLastShow & mark public activity!
  nextState.band.monthsSinceLastShow = 0;
  nextState.month.hadPublicActivity = true;
  if (!nextState.month.usedActions.includes("liveShow")) {
    nextState.month.usedActions.push("liveShow");
  }

  const title = plan.title ?? `${plan.venueLevel} 级场地演出`;
  messages.unshift(
    `${title}${input.isQuickPerform ? "（速演）" : ""}：${performanceRatingLabel(
      finalRating,
    )}，获得 ¥${grossPayment.toLocaleString("zh-CN")} 报酬，人气 ${
      popularityChange >= 0 ? "+" : ""
    }${popularityChange}。`,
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

  const feedback: ActionFeedback = {
    actionId: "liveShow",
    title: input.isQuickPerform ? "一键速演" : "登台演出",
    actionPointsSpent: plan.actionPointCost ?? ACTION_POINT_COSTS.liveShow,
    effects,
    messages,
    droppedInspiration,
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
    }${popularityChange}，口碑 ${repDelta >= 0 ? "+" : ""}${repDelta}。`,
  });

  evaluateBandRank(nextState);

  return { finalRating, encoreSucceeded, feedback };
}

/**
 * One-click deterministic quick show settlement (一键速演).
 */
export function quickPerform(
  state: GameState,
  rawPlan?: PerformancePlan,
): ActionExecution {
  const plan = normalizePerformancePlan(rawPlan);
  const validationError = validatePerformanceStart(state, plan);
  if (validationError) {
    return quickFailure(state, validationError.code, validationError.message);
  }

  const nextState = cloneGameState(state);
  const apCost = plan.actionPointCost ?? ACTION_POINT_COSTS.liveShow;
  const upfrontCost = plan.upfrontCost ?? 0;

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

  const preliminary = computePreliminaryPerformance(nextState, plan, 2);
  const settled = settlePerformanceCommon(nextState, {
    plan,
    approach: "steadySetlist",
    preliminaryDifference: preliminary.difference,
    preliminaryRating: preliminary.rating,
    accumulatedPopularityBonus: 0,
    accumulatedBelongingDelta: 0,
    accumulatedStatusDelta: 0,
    attemptEncore: false,
    isQuickPerform: true,
  });

  return {
    ok: true,
    state: nextState,
    feedback: settled.feedback,
  };
}

export function startPerformanceSession(
  state: GameState,
  rawPlan: PerformancePlan,
): PerformanceSessionResult {
  const plan = normalizePerformancePlan(rawPlan);
  const validationError = validatePerformanceStart(state, plan);
  if (validationError) {
    return sessionFailure(state, validationError.code, validationError.message);
  }

  const apCost: 2 | 3 = plan.actionPointCost ?? 2;
  const upfrontCost = plan.upfrontCost ?? 0;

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
  if (approach === "promoteAlbum" && state.releasedWorks.length === 0) {
    return sessionFailure(
      state,
      "INVALID_COMMAND",
      "还没有已发行作品，无法选择强推新歌曲目",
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

  const preliminary = computePreliminaryPerformance(
    nextState,
    session.plan,
    session.accumulatedDifferenceBonus,
  );
  session.preliminaryDifference = preliminary.difference;
  session.preliminaryRating = preliminary.rating;

  if (preliminary.rating === "accident") {
    const settled = settlePerformanceCommon(nextState, {
      plan: session.plan,
      approach: session.approach,
      preliminaryDifference: preliminary.difference,
      preliminaryRating: preliminary.rating,
      accumulatedPopularityBonus: session.accumulatedPopularityBonus,
      accumulatedBelongingDelta: session.accumulatedBelongingDelta,
      accumulatedStatusDelta: session.accumulatedStatusDelta,
      attemptEncore: false,
      isQuickPerform: false,
    });
    const settledSnapshot: ActivePerformanceSession = {
      ...session,
      stage: "settled",
      preliminaryRating: settled.finalRating,
      encoreAttempted: false,
      encoreSucceeded: null,
    };
    nextState.month.activePerformance = null;
    return {
      ok: true,
      state: nextState,
      session: settledSnapshot,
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
  const session = nextState.month.activePerformance!;
  const settled = settlePerformanceCommon(nextState, {
    plan: session.plan,
    approach: session.approach,
    preliminaryDifference: session.preliminaryDifference ?? 0,
    preliminaryRating: session.preliminaryRating ?? "steady",
    accumulatedPopularityBonus: session.accumulatedPopularityBonus,
    accumulatedBelongingDelta: session.accumulatedBelongingDelta,
    accumulatedStatusDelta: session.accumulatedStatusDelta,
    attemptEncore,
    isQuickPerform: false,
  });

  const settledSnapshot: ActivePerformanceSession = {
    ...session,
    stage: "settled",
    preliminaryRating: settled.finalRating,
    encoreAttempted: attemptEncore,
    encoreSucceeded: settled.encoreSucceeded,
  };
  nextState.month.activePerformance = null;

  return {
    ok: true,
    state: nextState,
    session: settledSnapshot,
    feedback: settled.feedback,
  };
}
