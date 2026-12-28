import { getBandRankByLevel, getMusicEraById } from "../data/eras";
import { evaluateBandRank } from "./bandLadder";
import {
  createSocialBonusCommercialOffer,
  createSocialBonusInvitation,
} from "./career";
import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import {
  STYLE_MODIFIERS,
  SURPRISE_ACTION_COOLDOWN_MONTHS,
} from "./constants";
import { clamp, scalePositiveGrowth, shiftMood } from "./formulas";
import { advanceMonth } from "./month";
import { quickPerform } from "./performanceSession";
import { nextRandom, randomInteger } from "./rng";
import { selectAbsoluteMonth, selectPlayer } from "./selectors";
import {
  getMemberTalent,
  recordGroupChatLine,
  summarizeTeamTalents,
} from "./talents";
import type {
  ActionCommand,
  ActionExecution,
  ActionFeedback,
  CoreBandStatKey,
  DomainFailure,
  EffectRecord,
  GameState,
  InspirationItem,
  RepeatRoutineResult,
} from "./types";
import { advanceWork, dropInspiration, startWork } from "./works";

function failure(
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

function applyCoreStatDelta(
  state: GameState,
  stat: CoreBandStatKey,
  delta: number,
  effects: EffectRecord[],
  useMasteryCurve = false,
): number {
  const before = state.band[stat];
  const effectiveDelta =
    useMasteryCurve && stat !== "energy" && stat !== "socialContacts"
      ? scalePositiveGrowth(before, delta)
      : delta;
  state.band[stat] = clamp(before + effectiveDelta);
  const actual = state.band[stat] - before;
  if (actual !== 0) {
    effects.push({
      target: "band",
      label: stat,
      amount: actual,
      unit: "point",
    });
  }
  return actual;
}

function applyEnergyExhaustionMood(state: GameState): void {
  if (state.band.energy >= 25) return;
  for (const member of state.members) {
    const talent = getMemberTalent(member);
    if (state.band.energy <= 10 || talent.effects.lowEnergyMoodPenalty) {
      member.mood = shiftMood(member.mood, -1);
    }
  }
}

function executeRehearsal(state: GameState): ActionExecution {
  const nextState = cloneGameState(state);
  const teamTalents = summarizeTeamTalents(nextState.members);
  const effects: EffectRecord[] = [];
  const messages: string[] = [];

  nextState.month.actionPointsRemaining -= 1;
  nextState.month.usedActions.push("rehearsal");
  nextState.month.routineStepsExecuted.push({ type: "rehearsal" });

  applyCoreStatDelta(nextState, "energy", -14, effects);
  const rawMusGain = 5 + teamTalents.rehearsalMusicianshipBonus;
  const musGain = applyCoreStatDelta(
    nextState,
    "musicianship",
    rawMusGain,
    effects,
    true,
  );
  const creGain = applyCoreStatDelta(nextState, "creativity", 1, effects, true);
  applyEnergyExhaustionMood(nextState);

  messages.push(
    `五个人把排练室门反锁死磕合奏，演奏 +${musGain}${
      creGain > 0 ? `、创作 +${creGain}` : ""
    }，精力 -14。`,
  );

  const dropChance = clamp(
    0.45 + teamTalents.inspirationDropBonusPercent / 100,
    0,
    0.85,
  );
  const roll = nextRandom(nextState.rng);
  nextState.rng = roll.rng;
  let droppedInspiration: InspirationItem | null = null;
  if (roll.value < dropChance) {
    droppedInspiration = dropInspiration(nextState, "rehearsal");
    messages.push(
      `排练间隙撞出新灵感：「${droppedInspiration.name}」（${droppedInspiration.moodTag}）！`,
    );
  }

  const feedback: ActionFeedback = {
    actionId: "rehearsal",
    title: "乐队排练",
    actionPointsSpent: 1,
    effects,
    messages,
    droppedInspiration,
  };
  nextState.month.feedback.push(feedback);
  evaluateBandRank(nextState);

  return { ok: true, state: nextState, feedback };
}

function executePromoteNetwork(
  state: GameState,
  mode: "promote" | "network",
): ActionExecution {
  if (mode === "promote" && state.band.funds < 1_000) {
    return failure(state, "NOT_ENOUGH_FUNDS", "线上宣发需要 ¥1,000，当前资金不足");
  }

  const nextState = cloneGameState(state);
  const chemistry = summarizeBandChemistryBonuses(nextState.members);
  const effects: EffectRecord[] = [];
  const messages: string[] = [];

  nextState.month.actionPointsRemaining -= 1;
  nextState.month.usedActions.push("promoteNetwork");
  nextState.month.routineStepsExecuted.push({ type: "promoteNetwork", mode });

  applyCoreStatDelta(nextState, "energy", -6, effects);

  if (mode === "promote") {
    nextState.band.funds -= 1_000;
    effects.push({
      target: "band",
      label: "funds",
      amount: -1_000,
      unit: "currency",
    });

    const rawPopGain =
      6 +
      STYLE_MODIFIERS[nextState.band.genre].promotionPopularity +
      chemistry.promotionPopularity +
      (nextState.activeContract?.promotionBonus ?? 0);
    const popGain = applyCoreStatDelta(
      nextState,
      "popularity",
      rawPopGain,
      effects,
      true,
    );
    nextState.month.hadPublicActivity = true;

    messages.push(
      `投入 ¥1,000 做了一波线上宣发与物料切片，乐队人气 +${popGain}。`,
    );
  } else {
    const contactsGain = Math.round(12 * (1 + chemistry.socialContactsBonus));
    applyCoreStatDelta(nextState, "socialContacts", contactsGain, effects);
    const repGain = applyCoreStatDelta(
      nextState,
      "reputation",
      2,
      effects,
      true,
    );
    messages.push(
      `混迹演出现场和音乐人局，行业人脉 +${contactsGain}、口碑 +${repGain}。`,
    );

    const bonusRoll = nextRandom(nextState.rng);
    nextState.rng = bonusRoll.rng;
    if (bonusRoll.value < 0.35) {
      const kindRoll = nextRandom(nextState.rng);
      nextState.rng = kindRoll.rng;
      if (
        kindRoll.value < 0.55 &&
        nextState.month.performanceInvitations.length < 4
      ) {
        const invite = createSocialBonusInvitation(nextState);
        nextState.month.performanceInvitations.push(invite);
        messages.push(`熟人当场牵线，拿到了「${invite.title}」额外演出邀约！`);
      } else if (
        kindRoll.value < 0.85 &&
        nextState.month.commercialOffers.length < 3
      ) {
        const offer = createSocialBonusCommercialOffer(nextState);
        nextState.month.commercialOffers.push(offer);
        messages.push(`谈拢一份「${offer.title}」额外商业合作机会！`);
      } else {
        const player = selectPlayer(nextState);
        if (!player.hiddenTags.includes("场地联系人")) {
          player.hiddenTags.push("场地联系人");
          messages.push("你加上了资深场馆主理人的微信，后续演出邀约更稳定了。");
        } else {
          applyCoreStatDelta(nextState, "socialContacts", 4, effects);
          messages.push("和老朋友聊得很投机，行业人脉额外 +4。");
        }
      }
    }
  }

  applyEnergyExhaustionMood(nextState);
  evaluateBandRank(nextState);

  const feedback: ActionFeedback = {
    actionId: "promoteNetwork",
    title: mode === "promote" ? "线上宣发" : "混圈攒人脉",
    actionPointsSpent: 1,
    effects,
    messages,
  };
  nextState.month.feedback.push(feedback);

  return { ok: true, state: nextState, feedback };
}

function executeSideGig(state: GameState): ActionExecution {
  const nextState = cloneGameState(state);
  const rank = getBandRankByLevel(nextState.band.rankLevel);
  const era = getMusicEraById(nextState.band.currentEraId);
  const teamTalents = summarizeTeamTalents(nextState.members);
  const effects: EffectRecord[] = [];
  const messages: string[] = [];

  nextState.month.actionPointsRemaining -= 1;
  nextState.month.usedActions.push("sideGig");
  nextState.month.routineStepsExecuted.push({ type: "sideGig" });

  applyCoreStatDelta(nextState, "energy", -16, effects);
  applyEnergyExhaustionMood(nextState);

  const [minPayout, maxPayout] = rank.sideGigPayoutRange;
  const baseRoll = randomInteger(nextState.rng, minPayout, maxPayout);
  nextState.rng = baseRoll.rng;

  const talentMult = 1 + teamTalents.sideGigPayoutBonusPercent / 100;
  const eraMult = 0.55 + 0.45 * era.marketMultipliers.commercialOffer;
  const payout = Math.max(
    minPayout,
    Math.round((baseRoll.value * talentMult * eraMult) / 100) * 100,
  );

  const fundsBefore = nextState.band.funds;
  nextState.band.funds += payout;
  effects.push({
    target: "band",
    label: "funds",
    amount: payout,
    unit: "currency",
  });
  messages.push(
    `凭「${rank.title}」身价接了份外快，公共资金 +¥${payout.toLocaleString(
      "zh-CN",
    )}，精力 -16。`,
  );

  let droppedInspiration: InspirationItem | null = null;
  const dropChance = clamp(
    0.35 + teamTalents.inspirationDropBonusPercent / 100,
    0,
    0.8,
  );
  const dropRoll = nextRandom(nextState.rng);
  nextState.rng = dropRoll.rng;
  if (dropRoll.value < dropChance) {
    droppedInspiration = dropInspiration(nextState, "sideGig");
    messages.push(
      `干活路上捡到新灵感：「${droppedInspiration.name}」（${droppedInspiration.moodTag}）！`,
    );
  }

  let groupChat = null;
  if (fundsBefore < 2_500) {
    groupChat = recordGroupChatLine(nextState, "lowMoney");
  }

  const feedback: ActionFeedback = {
    actionId: "sideGig",
    title: "接活赚钱",
    actionPointsSpent: 1,
    effects,
    messages,
    droppedInspiration,
    groupChat,
  };
  nextState.month.feedback.push(feedback);

  return { ok: true, state: nextState, feedback };
}

function executeHangoutRest(state: GameState): ActionExecution {
  if (state.band.funds < 500) {
    return failure(state, "NOT_ENOUGH_FUNDS", "聚餐休整需要 ¥500，当前资金不足");
  }

  const nextState = cloneGameState(state);
  const chemistry = summarizeBandChemistryBonuses(nextState.members);
  const teamTalents = summarizeTeamTalents(nextState.members);
  const effects: EffectRecord[] = [];
  const messages: string[] = [];

  nextState.month.actionPointsRemaining -= 1;
  nextState.month.usedActions.push("hangoutRest");
  nextState.month.routineStepsExecuted.push({ type: "hangoutRest" });

  nextState.band.funds -= 500;
  effects.push({
    target: "band",
    label: "funds",
    amount: -500,
    unit: "currency",
  });

  const energyGain = 35 + teamTalents.hangoutEnergyBonus;
  const actualEnergyGain = applyCoreStatDelta(
    nextState,
    "energy",
    energyGain,
    effects,
  );

  const bondGain =
    5 + teamTalents.hangoutBondBonus + chemistry.teamBuildingBelonging;
  for (const member of nextState.members) {
    member.bond = clamp(member.bond + bondGain);
    if (member.mood === "burnt" || member.mood === "strained") {
      member.mood = shiftMood(member.mood, 1);
    } else if (member.mood === "steady" && nextState.band.energy >= 80) {
      member.mood = "hyped";
    }
  }
  effects.push({
    target: "all",
    label: "bond",
    amount: bondGain,
    unit: "point",
  });

  const clearedConflict = nextState.band.conflictPenalty;
  nextState.band.conflictPenalty = 0;

  const groupChat = recordGroupChatLine(nextState, "hangout", {
    preferTeammates: true,
  });

  messages.push(
    `五个人在老地方痛快吃了一顿宵夜：精力 +${actualEnergyGain}、全员羁绊 +${bondGain}${
      clearedConflict > 0 ? "，队内摩擦彻底清零" : ""
    }。`,
  );

  let droppedInspiration: InspirationItem | null = null;
  const dropChance = clamp(
    0.25 + teamTalents.inspirationDropBonusPercent / 100,
    0,
    0.75,
  );
  const dropRoll = nextRandom(nextState.rng);
  nextState.rng = dropRoll.rng;
  if (dropRoll.value < dropChance) {
    droppedInspiration = dropInspiration(nextState, "hangoutRest");
    messages.push(
      `宵夜闲聊冒出新灵感：「${droppedInspiration.name}」（${droppedInspiration.moodTag}）！`,
    );
  }

  const feedback: ActionFeedback = {
    actionId: "hangoutRest",
    title: "聚餐休整",
    actionPointsSpent: 1,
    effects,
    messages,
    droppedInspiration,
    groupChat,
  };
  nextState.month.feedback.push(feedback);

  return { ok: true, state: nextState, feedback };
}

export function executeAction(
  state: GameState,
  command: ActionCommand,
): ActionExecution {
  if (state.status !== "active") {
    return failure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  if (state.month.activePerformance !== null) {
    return failure(
      state,
      "PERFORMANCE_IN_PROGRESS",
      "当前有进行中的现场演出，请先完成本场演出",
    );
  }

  switch (command.type) {
    case "composeWork":
      return command.mode === "start"
        ? startWork(state, command.input)
        : advanceWork(state);
    case "liveShow":
      return quickPerform(state, command.plan);
    case "rehearsal":
    case "promoteNetwork":
    case "sideGig":
    case "hangoutRest": {
      if (state.month.usedActions.includes(command.type)) {
        return failure(
          state,
          "ACTION_ALREADY_USED",
          "同一个行动每个月只能执行一次",
        );
      }
      if (state.month.actionPointsRemaining < 1) {
        return failure(
          state,
          "NOT_ENOUGH_ACTION_POINTS",
          "本月剩余行动点不足",
        );
      }
      if (command.type === "rehearsal") {
        return executeRehearsal(state);
      }
      if (command.type === "promoteNetwork") {
        return executePromoteNetwork(state, command.mode);
      }
      if (command.type === "sideGig") {
        return executeSideGig(state);
      }
      return executeHangoutRest(state);
    }
  }
}

/**
 * Executes one of this month's rolled Surprise Action Cards.
 * Dynamically checks apCost (1 or 2), validates & deducts fundsCost BEFORE crediting
 * effects.funds, clamps energy/stats [0, 100], and puts the card on a 12-month cooldown.
 */
export function executeSurpriseAction(
  state: GameState,
  templateId: string,
): ActionExecution {
  if (state.status !== "active") {
    return failure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  if (state.month.activePerformance !== null) {
    return failure(
      state,
      "PERFORMANCE_IN_PROGRESS",
      "当前有进行中的现场演出，请先完成本场演出",
    );
  }

  const card = state.month.monthlySurpriseActions.find(
    (item) => item.templateId === templateId,
  );
  if (!card || state.month.usedSurpriseActionIds.includes(templateId)) {
    return failure(
      state,
      "SURPRISE_UNAVAILABLE",
      "这张本月限定机缘卡不存在或已经执行过",
    );
  }
  if (state.month.actionPointsRemaining < card.apCost) {
    return failure(
      state,
      "NOT_ENOUGH_ACTION_POINTS",
      `该机缘需要 ${card.apCost} 点行动点，当前剩余不足`,
    );
  }
  if (card.fundsCost > 0 && state.band.funds < card.fundsCost) {
    return failure(
      state,
      "NOT_ENOUGH_FUNDS",
      `该机缘需要预付 ¥${card.fundsCost.toLocaleString("zh-CN")}，当前资金不足`,
    );
  }

  const nextState = cloneGameState(state);
  const currentMonth = selectAbsoluteMonth(nextState);
  const effects: EffectRecord[] = [];
  const messages: string[] = [card.resultCopy];

  nextState.month.actionPointsRemaining -= card.apCost;
  nextState.month.usedSurpriseActionIds.push(templateId);
  nextState.surpriseCooldowns[templateId] = SURPRISE_ACTION_COOLDOWN_MONTHS;

  // Deduct fundsCost BEFORE crediting card.effects.funds (Gotcha #4!)
  if (card.fundsCost > 0) {
    nextState.band.funds -= card.fundsCost;
  }
  if (card.effects.funds) {
    nextState.band.funds += card.effects.funds;
  }
  const netFundsDelta = (card.effects.funds ?? 0) - card.fundsCost;
  if (netFundsDelta !== 0) {
    effects.push({
      target: "band",
      label: "funds",
      amount: netFundsDelta,
      unit: "currency",
    });
  }

  if (card.energyDelta !== 0) {
    applyCoreStatDelta(nextState, "energy", card.energyDelta, effects);
    if (card.energyDelta > 0) {
      for (const member of nextState.members) {
        if (member.mood === "burnt" || member.mood === "strained") {
          member.mood = shiftMood(member.mood, 1);
        }
      }
    } else {
      applyEnergyExhaustionMood(nextState);
    }
  }

  const statFields = [
    "creativity",
    "musicianship",
    "popularity",
    "reputation",
    "socialContacts",
  ] as const;
  for (const field of statFields) {
    const amount = card.effects[field];
    if (amount) {
      applyCoreStatDelta(nextState, field, amount, effects);
    }
  }

  if ((card.effects.popularity ?? 0) > 0) {
    nextState.month.hadPublicActivity = true;
  }

  if (card.effects.bondAll) {
    for (const member of nextState.members) {
      member.bond = clamp(member.bond + card.effects.bondAll);
    }
    effects.push({
      target: "all",
      label: "bond",
      amount: card.effects.bondAll,
      unit: "point",
    });
  }

  let droppedInspiration: InspirationItem | null = null;
  if (card.effects.dropInspirationRarity) {
    droppedInspiration = dropInspiration(
      nextState,
      "surprise",
      card.effects.dropInspirationRarity,
    );
    messages.push(
      `收获限定灵感：「${droppedInspiration.name}」（${droppedInspiration.moodTag}）！`,
    );
  }

  evaluateBandRank(nextState);

  const feedback: ActionFeedback = {
    actionId: "surprise",
    surpriseTemplateId: templateId,
    title: `${card.badge} · ${card.title}`,
    actionPointsSpent: card.apCost,
    effects,
    messages,
    droppedInspiration,
  };
  nextState.month.feedback.push(feedback);
  nextState.history.push({
    id: `surprise-${currentMonth}-${templateId}`,
    month: currentMonth,
    type: "surprise",
    title: `限定机缘：${card.title}`,
    description: card.resultCopy,
  });

  return { ok: true, state: nextState, feedback };
}

/**
 * Replays `band.lastRoutinePlan` steps in sequence, stopping early if an event/recap/release
 * blocks, energy drops below 25 before a non-rest action, financial crisis triggers, or
 * activeWork becomes ready to release. Advances the month automatically if all steps run cleanly.
 */
export function repeatLastRoutineMonth(state: GameState): RepeatRoutineResult {
  if (state.status !== "active") {
    return {
      ok: false,
      state,
      error: { code: "GAME_ENDED", message: "乐队生涯已经结束" },
    };
  }
  if (state.pendingEvent !== null) {
    return {
      ok: false,
      state,
      error: { code: "ROUTINE_BLOCKED", message: "请先处理本月待处理事件" },
    };
  }
  if (state.pendingReleaseWorkId !== null) {
    return {
      ok: false,
      state,
      error: { code: "ROUTINE_BLOCKED", message: "请先查看作品发行开盲盒结果" },
    };
  }
  if (state.pendingAnnualRecap !== null) {
    return {
      ok: false,
      state,
      error: { code: "ROUTINE_BLOCKED", message: "请先查看年度盘点与金曲大赏" },
    };
  }
  if (state.month.activePerformance !== null) {
    return {
      ok: false,
      state,
      error: {
        code: "PERFORMANCE_IN_PROGRESS",
        message: "当前有进行中的现场演出",
      },
    };
  }
  if (state.band.lastRoutinePlan.length === 0) {
    return {
      ok: false,
      state,
      error: {
        code: "NO_ROUTINE_PLAN",
        message: "上个月还没有可沿用的常规安排记录",
      },
    };
  }
  if (state.financialCrisis.active) {
    return {
      ok: false,
      state,
      error: {
        code: "ROUTINE_BLOCKED",
        message: "乐队正处于财务危机预警期，请手动安排本月行动",
      },
    };
  }

  let current = state;
  let executedSteps = 0;
  let stoppedReason: string | null = null;

  for (const step of state.band.lastRoutinePlan) {
    if (current.month.actionPointsRemaining < 1) {
      stoppedReason = "NOT_ENOUGH_ACTION_POINTS";
      break;
    }
    if (current.month.usedActions.includes(step.type)) {
      continue;
    }
    if (current.band.energy < 25 && step.type !== "hangoutRest") {
      stoppedReason = "LOW_ENERGY";
      break;
    }
    if (step.type === "composeWork") {
      if (
        !current.activeWork ||
        current.activeWork.stepsCompleted >= current.activeWork.totalSteps
      ) {
        stoppedReason = "WORK_READY_OR_NONE";
        break;
      }
    }

    const res = executeAction(current, step);
    if (!res.ok) {
      stoppedReason = res.error.code;
      break;
    }

    current = res.state;
    executedSteps += 1;

    // Pause immediately when activeWork hits ready-to-release so player can launch blind-box!
    if (
      current.activeWork &&
      current.activeWork.stepsCompleted >= current.activeWork.totalSteps
    ) {
      stoppedReason = "WORK_READY";
      break;
    }
  }

  if (executedSteps === 0) {
    return {
      ok: false,
      state,
      error: {
        code: "ROUTINE_BLOCKED",
        message:
          stoppedReason === "LOW_ENERGY"
            ? "全队精力低于 25，已自动停下等待手动休整"
            : "当前状态无法直接沿用上月常规安排",
      },
    };
  }

  if (stoppedReason === null) {
    const advanced = advanceMonth(current);
    return {
      ok: true,
      state: advanced.state,
      executedSteps,
      advancedMonth: true,
      monthSummary: advanced.summary,
      stoppedReason: null,
    };
  }

  return {
    ok: true,
    state: current,
    executedSteps,
    advancedMonth: false,
    monthSummary: null,
    stoppedReason,
  };
}
