import { getMusicEraById, getMusicEraForMonth } from "../data/eras";
import { settleAnnualAwards } from "./annualAwards";
import { evaluateBandRank } from "./bandLadder";
import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import {
  MONTHLY_ACTION_POINTS,
  STYLE_MODIFIERS,
  WORK_ROYALTY_CYCLE_MONTHS,
  eraTransitionTitleForCompletedMonth,
  operatingCostForRankLevel,
} from "./constants";
import { finishCareer } from "./endings";
import { clamp, shiftMood } from "./formulas";
import { finishPerformanceSession } from "./performanceSession";
import { getMemberTalent } from "./talents";
import type {
  AnnualAwardSummary,
  BelongingCrisisState,
  GameState,
  MonthAdvanceResult,
} from "./types";

function settleBelongingCrises(state: GameState): void {
  const previousByMember = new Map(
    state.belongingCrises.map((crisis) => [crisis.memberId, crisis]),
  );
  const nextCrises: BelongingCrisisState[] = [];

  for (const member of state.members) {
    const existing = previousByMember.get(member.id);
    if (existing) {
      if (member.bond >= 10) {
        continue;
      }

      const monthsRemaining = existing.monthsRemaining - 1;
      if (monthsRemaining <= 0) {
        state.status = "ended";
        state.endingReason = "memberBreakup";
        continue;
      }
      nextCrises.push({ memberId: member.id, monthsRemaining });
      continue;
    }

    if (member.bond === 0) {
      nextCrises.push({ memberId: member.id, monthsRemaining: 6 });
    }
  }

  state.belongingCrises = nextCrises;
}

function settleFinancialCrisis(state: GameState): void {
  const crisisWasActive = state.financialCrisis.active;

  if (state.band.funds >= 0) {
    state.financialCrisis = {
      active: false,
      monthsRemaining: 0,
      consecutiveNegativeMonths: 0,
    };
    return;
  }

  state.financialCrisis.consecutiveNegativeMonths += 1;
  if (
    !state.financialCrisis.active &&
    (state.band.funds <= -30_000 ||
      state.financialCrisis.consecutiveNegativeMonths >= 6)
  ) {
    state.financialCrisis.active = true;
    state.financialCrisis.monthsRemaining = 6;
  }

  if (crisisWasActive && state.financialCrisis.active) {
    state.financialCrisis.monthsRemaining -= 1;
    if (state.financialCrisis.monthsRemaining <= 0) {
      state.status = "ended";
      state.endingReason = "debtBreakup";
    }
  }
}

function settleMonthlyRoyalties(state: GameState): number {
  const era = getMusicEraById(state.band.currentEraId);
  const contractShare = state.activeContract?.revenueShare ?? 1;
  const indieIndependentMultiplier =
    state.band.genre === "indie" && state.activeContract === null
      ? STYLE_MODIFIERS.indie.independentRoyaltyMultiplier
      : 1;

  let totalIncome = 0;
  for (const work of state.releasedWorks) {
    if (work.royaltyMonthsRemaining <= 0) continue;
    const cycleLength = WORK_ROYALTY_CYCLE_MONTHS[work.kind][state.band.genre];
    const decayRatio = Math.min(1, work.royaltyMonthsRemaining / cycleLength);
    const directionMultiplier =
      work.direction === "artistic"
        ? 1.2
        : work.direction === "technical"
          ? 1.05
          : 0.92;
    const baseRate = work.kind === "album" ? 0.042 : 0.032;
    const rawPayout =
      work.grossRevenue *
      baseRate *
      (0.28 + 0.72 * decayRatio) *
      directionMultiplier *
      era.marketMultipliers.streamingRoyalty *
      contractShare *
      indieIndependentMultiplier;
    const payout =
      work.grossRevenue > 0 ? Math.max(80, Math.round(rawPayout)) : 0;
    work.totalRoyalties += payout;
    work.royaltyMonthsRemaining = Math.max(0, work.royaltyMonthsRemaining - 1);
    totalIncome += payout;
  }

  if (totalIncome > 0) {
    state.band.funds += totalIncome;
  }
  return totalIncome;
}

function settleContract(
  state: GameState,
  completedMonth: number,
): string | null {
  const contract = state.activeContract;
  if (!contract || completedMonth < contract.deadlineMonth) {
    return null;
  }

  if (contract.albumsDelivered >= contract.albumsRequired) {
    state.activeContract = null;
    return `${contract.title}已经履约结束。`;
  }

  state.band.funds -= contract.signingBonus;
  state.band.popularity = clamp(state.band.popularity - 3);
  state.band.reputation = clamp(state.band.reputation - 3);
  state.history.push({
    id: `contract-breach-${completedMonth}-${contract.kind}`,
    month: completedMonth,
    type: "contract",
    title: `${contract.title}违约`,
    description: `返还签约金 ¥${contract.signingBonus.toLocaleString("zh-CN")}，人气 -3，口碑 -3。`,
  });
  state.activeContract = null;
  return "未能按期完成发行义务，已返还签约金并失去部分人气与口碑。";
}

function decrementCooldownMap(cooldowns: Record<string, number>): void {
  for (const [id, months] of Object.entries(cooldowns)) {
    const remaining = Math.max(0, months - 1);
    if (remaining === 0) {
      delete cooldowns[id];
    } else {
      cooldowns[id] = remaining;
    }
  }
}

export function advanceMonth(state: GameState): MonthAdvanceResult {
  const currentTier = operatingCostForRankLevel(state.band.rankLevel);
  if (state.status !== "active") {
    return {
      state,
      summary: {
        completedMonth: state.calendar.completedMonths,
        unusedActionPoints: state.month.actionPointsRemaining,
        operatingCost: 0,
        operatingTierLabel: currentTier.label,
        royaltyIncome: 0,
        eraTransitionTitle: null,
        energyRecoveredBy: 0,
        popularityDecay: 0,
        fundsBeforeSettlement: state.band.funds,
        fundsAfterSettlement: state.band.funds,
        autoSaveDue: false,
        gameEnded: true,
        contractMessage: null,
        newRankLevel: null,
        newVenueLevel: null,
        annualAwardSummary: null,
      },
    };
  }

  let workingState = state;
  if (workingState.month.activePerformance?.stage === "encore") {
    const autoSettled = finishPerformanceSession(workingState, false);
    if (autoSettled.ok) {
      workingState = autoSettled.state;
    }
  }

  const nextState = cloneGameState(workingState);
  const rankBeforeSettlement = nextState.band.rankLevel;
  const venueLevelBeforeSettlement = nextState.band.unlockedVenueLevel;
  const operatingTier = operatingCostForRankLevel(rankBeforeSettlement);
  const completedMonth = nextState.calendar.completedMonths + 1;
  const unusedActionPoints = nextState.month.actionPointsRemaining;
  const chemistry = summarizeBandChemistryBonuses(nextState.members);

  // Persist routine plan if any routine core actions ran this month
  if (nextState.month.routineStepsExecuted.length > 0) {
    nextState.band.lastRoutinePlan = [...nextState.month.routineStepsExecuted];
  }

  // Track monthsSinceLastShow separately from publicInactivityMonths (Gotcha #3!)
  if (!nextState.month.usedActions.includes("liveShow")) {
    nextState.band.monthsSinceLastShow += 1;
  }

  // Evaluate talent mood drawbacks before natural rest recovery
  const energyBeforeRecovery = nextState.band.energy;
  for (const member of nextState.members) {
    const talent = getMemberTalent(member);
    if (talent.effects.lowEnergyMoodPenalty && energyBeforeRecovery < 30) {
      member.mood = shiftMood(member.mood, -1);
    }
    if (
      talent.effects.noShowMoodPenalty &&
      nextState.band.monthsSinceLastShow >= 3
    ) {
      member.mood = shiftMood(member.mood, -1);
      member.bond = clamp(member.bond - 2);
    }
  }

  // Natural monthly energy recovery (+12 base, +8 per unused AP, +8 if balanced chemistry at low energy)
  const chemistryRestBonus =
    chemistry.statusRecoveryBonus > 0 && energyBeforeRecovery < 45 ? 8 : 0;
  const targetEnergyRecovery =
    12 + unusedActionPoints * 8 + chemistryRestBonus;
  nextState.band.energy = clamp(energyBeforeRecovery + targetEnergyRecovery);
  const energyRecoveredBy = nextState.band.energy - energyBeforeRecovery;

  // Natural mood recovery when team has healthy energy
  if (nextState.band.energy >= 60) {
    for (const member of nextState.members) {
      if (member.mood === "burnt" || member.mood === "strained") {
        member.mood = shiftMood(member.mood, 1);
      }
    }
  }

  const fundsBeforeSettlement = nextState.band.funds;
  const royaltyIncome = settleMonthlyRoyalties(nextState);
  nextState.band.funds -= operatingTier.cost;

  // Monthly decay of dynamic band modifiers
  nextState.band.conflictPenalty = Math.max(
    0,
    nextState.band.conflictPenalty - 1,
  );
  nextState.band.temporaryTeamBonus = Math.max(
    0,
    nextState.band.temporaryTeamBonus - 1,
  );
  nextState.band.socialContacts = Math.max(
    0,
    nextState.band.socialContacts - 2,
  );

  let popularityDecay = 0;
  if (nextState.month.hadPublicActivity) {
    nextState.band.publicInactivityMonths = 0;
  } else {
    nextState.band.publicInactivityMonths += 1;
    const { inactivityDecayStartMonth, inactivityDecayIntervalMonths } =
      STYLE_MODIFIERS[nextState.band.genre];
    const monthsPastThreshold =
      nextState.band.publicInactivityMonths - inactivityDecayStartMonth;
    if (
      monthsPastThreshold >= 0 &&
      monthsPastThreshold % inactivityDecayIntervalMonths === 0
    ) {
      const before = nextState.band.popularity;
      nextState.band.popularity = clamp(before - 1);
      popularityDecay = before - nextState.band.popularity;
    }
  }

  const contractMessage = settleContract(nextState, completedMonth);
  settleFinancialCrisis(nextState);
  settleBelongingCrises(nextState);

  if (nextState.eventHistory.length > 0 && nextState.pendingEvent === null) {
    nextState.eventCooldownMonths += 1;
  }
  decrementCooldownMap(nextState.eventCooldowns);
  decrementCooldownMap(nextState.surpriseCooldowns);

  nextState.calendar.completedMonths = completedMonth;
  if (completedMonth % 12 === 0) {
    nextState.members.forEach((member) => {
      member.age += 1;
    });
  }
  nextState.calendar.year = Math.floor(completedMonth / 12) + 1;
  nextState.calendar.month = (completedMonth % 12) + 1;

  // Settle Annual Awards on every 12th completed month while still active (including Year 20 before final ending!)
  let annualAwardSummary: AnnualAwardSummary | null = null;
  if (completedMonth % 12 === 0 && nextState.status === "active") {
    annualAwardSummary = settleAnnualAwards(nextState, completedMonth / 12);
  }

  // Evaluate band rank promotions after royalties & annual awards
  evaluateBandRank(nextState);

  // Check 20th Anniversary completion
  if (
    nextState.status === "active" &&
    completedMonth >= nextState.calendar.maxMonths
  ) {
    nextState.status = "ended";
    nextState.endingReason = "twentiethAnniversary";
    nextState.pendingAnnualRecap = null;
  }

  // Advance era when crossing Month 60 / 120 / 180
  const nextEra = getMusicEraForMonth(
    Math.min(nextState.calendar.maxMonths, completedMonth + 1),
  );
  nextState.band.currentEraId = nextEra.id;
  const eraTransitionTitle =
    nextState.status === "active"
      ? eraTransitionTitleForCompletedMonth(completedMonth)
      : null;

  const autoSaveDue = completedMonth % 12 === 0;
  const royaltySummaryPart =
    royaltyIncome > 0
      ? `流媒体版税 +¥${royaltyIncome.toLocaleString("zh-CN")}，`
      : "";
  nextState.history.push({
    id: `month-${completedMonth}`,
    month: completedMonth,
    type: "month",
    title: `第 ${completedMonth} 个月结束`,
    description: `${royaltySummaryPart}运营费（${operatingTier.label}）¥${operatingTier.cost.toLocaleString(
      "zh-CN",
    )}，月末资金 ¥${nextState.band.funds.toLocaleString("zh-CN")}。`,
  });

  if (eraTransitionTitle) {
    nextState.history.push({
      id: `era-${completedMonth}`,
      month: completedMonth,
      type: "milestone",
      title: eraTransitionTitle,
      description: `${nextEra.subtitle} ${nextEra.trendSummary}`,
    });
  }

  if (nextState.status === "active") {
    nextState.month = {
      actionPointsRemaining: MONTHLY_ACTION_POINTS,
      usedActions: [],
      monthlySurpriseActions: [],
      usedSurpriseActionIds: [],
      hadPublicActivity: false,
      feedback: [],
      groupChatMessage: null,
      eventPrepared: false,
      opportunitiesPrepared: false,
      opportunitiesAcknowledged: false,
      performanceInvitations: [],
      commercialOffers: [],
      contractOffers: [],
      activePerformance: null,
      routineStepsExecuted: [],
    };
  }

  const finalState =
    nextState.status === "ended" &&
    nextState.endingReason &&
    nextState.endingSummary === null
      ? finishCareer(nextState, nextState.endingReason)
      : nextState;

  return {
    state: finalState,
    summary: {
      completedMonth,
      unusedActionPoints,
      operatingCost: operatingTier.cost,
      operatingTierLabel: operatingTier.label,
      royaltyIncome,
      eraTransitionTitle,
      energyRecoveredBy,
      popularityDecay,
      fundsBeforeSettlement,
      fundsAfterSettlement: finalState.band.funds,
      autoSaveDue,
      gameEnded: finalState.status === "ended",
      contractMessage,
      newRankLevel:
        finalState.band.rankLevel > rankBeforeSettlement
          ? finalState.band.rankLevel
          : null,
      newVenueLevel:
        finalState.band.unlockedVenueLevel > venueLevelBeforeSettlement
          ? finalState.band.unlockedVenueLevel
          : null,
      annualAwardSummary,
    },
  };
}
