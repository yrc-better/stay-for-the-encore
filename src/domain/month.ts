import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import {
  ALBUM_ROYALTY_CYCLE_MONTHS,
  ERA_TRANSITION_TITLES,
  MONTHLY_ACTION_POINTS,
  STYLE_MODIFIERS,
  operatingCostForVenueLevel,
} from "./constants";
import { finishCareer } from "./endings";
import { clamp, shiftStatus } from "./formulas";
import { finishPerformanceSession } from "./performanceSession";
import { selectBandAttributes, selectPlayer } from "./selectors";
import type {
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
      if (member.stats.belonging >= 10) {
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

    if (member.stats.belonging === 0) {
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

function updateVenueUnlocks(state: GameState): void {
  const popularity = Math.round(selectBandAttributes(state).popularity);
  let unlocked: number = state.band.unlockedVenueLevel;

  if (popularity >= 10) {
    unlocked = Math.max(unlocked, 2);
  }
  if (popularity >= 30 && state.releasedAlbums.length >= 1) {
    unlocked = Math.max(unlocked, 3);
  }
  if (
    popularity >= 60 &&
    state.releasedAlbums.length >= 2 &&
    state.performanceMilestones.excellentLevel3
  ) {
    unlocked = Math.max(unlocked, 4);
  }
  if (
    popularity >= 85 &&
    state.releasedAlbums.length >= 4 &&
    state.performanceMilestones.excellentLevel4
  ) {
    unlocked = Math.max(unlocked, 5);
  }

  state.band.unlockedVenueLevel =
    unlocked as GameState["band"]["unlockedVenueLevel"];
}

function settleMonthlyRoyalties(state: GameState): number {
  const cycleLength = ALBUM_ROYALTY_CYCLE_MONTHS[state.band.genre];
  const contractShare = state.activeContract?.revenueShare ?? 1;
  const indieIndependentMultiplier =
    state.band.genre === "indie" && state.activeContract === null
      ? STYLE_MODIFIERS.indie.independentRoyaltyMultiplier
      : 1;

  let totalIncome = 0;
  for (const album of state.releasedAlbums) {
    if (album.royaltyMonthsRemaining <= 0) continue;
    const decayRatio = Math.min(1, album.royaltyMonthsRemaining / cycleLength);
    const directionMultiplier =
      album.direction === "artistic"
        ? 1.2
        : album.direction === "technical"
          ? 1.05
          : 0.9;
    const rawPayout =
      album.grossRevenue *
      0.045 *
      (0.25 + 0.75 * decayRatio) *
      directionMultiplier *
      contractShare *
      indieIndependentMultiplier;
    const payout =
      album.grossRevenue > 0 ? Math.max(100, Math.round(rawPayout)) : 0;
    album.totalRoyalties += payout;
    album.royaltyMonthsRemaining = Math.max(
      0,
      album.royaltyMonthsRemaining - 1,
    );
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
  state.band.basePopularity = clamp(state.band.basePopularity - 3);
  state.history.push({
    id: `contract-breach-${completedMonth}-${contract.kind}`,
    month: completedMonth,
    type: "contract",
    title: `${contract.title}违约`,
    description: `返还签约金 ¥${contract.signingBonus.toLocaleString("zh-CN")}，基础人气 -3。`,
  });
  state.activeContract = null;
  return `未能按期完成发行义务，已返还签约金并失去部分人气。`;
}

export function advanceMonth(state: GameState): MonthAdvanceResult {
  const currentTier = operatingCostForVenueLevel(state.band.unlockedVenueLevel);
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
        playerStatusRecoveredBy: 0,
        teammateStatusRecoveredBy: 0,
        popularityDecay: 0,
        fundsBeforeSettlement: state.band.funds,
        fundsAfterSettlement: state.band.funds,
        autoSaveDue: false,
        gameEnded: true,
        contractMessage: null,
        newVenueLevel: null,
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
  const venueLevelBeforeSettlement = nextState.band.unlockedVenueLevel;
  const operatingTier = operatingCostForVenueLevel(venueLevelBeforeSettlement);
  const completedMonth = nextState.calendar.completedMonths + 1;
  const unusedActionPoints = nextState.month.actionPointsRemaining;
  const chemistry = summarizeBandChemistryBonuses(nextState.members);

  const player = selectPlayer(nextState);
  const playerStatusBefore = player.status;
  player.status = shiftStatus(player.status, unusedActionPoints);

  let teammateStatusRecoveredBy = 1;
  for (const teammate of nextState.members.filter((member) => !member.isPlayer)) {
    const extraRecovery =
      chemistry.statusRecoveryBonus > 0 &&
      (teammate.status === "tired" || teammate.status === "awful")
        ? chemistry.statusRecoveryBonus
        : 0;
    const recovery = 1 + extraRecovery;
    if (recovery > teammateStatusRecoveredBy) {
      teammateStatusRecoveredBy = recovery;
    }
    teammate.status = shiftStatus(teammate.status, recovery);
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
      const before = nextState.band.basePopularity;
      nextState.band.basePopularity = clamp(before - 1);
      popularityDecay = before - nextState.band.basePopularity;
    }
  }

  const contractMessage = settleContract(nextState, completedMonth);
  settleFinancialCrisis(nextState);
  settleBelongingCrises(nextState);
  updateVenueUnlocks(nextState);

  if (nextState.eventHistory.length > 0 && nextState.pendingEvent === null) {
    nextState.eventCooldownMonths += 1;
  }
  for (const [eventId, months] of Object.entries(nextState.eventCooldowns)) {
    const remaining = Math.max(0, months - 1);
    if (remaining === 0) {
      delete nextState.eventCooldowns[eventId];
    } else {
      nextState.eventCooldowns[eventId] = remaining;
    }
  }

  nextState.calendar.completedMonths = completedMonth;
  if (completedMonth % 12 === 0) {
    nextState.members.forEach((member) => {
      member.age += 1;
    });
  }
  nextState.calendar.year = Math.floor(completedMonth / 12) + 1;
  nextState.calendar.month = (completedMonth % 12) + 1;

  if (
    nextState.status === "active" &&
    completedMonth >= nextState.calendar.maxMonths
  ) {
    nextState.status = "ended";
    nextState.endingReason = "twentiethAnniversary";
  }

  const eraTransitionTitle =
    nextState.status === "active"
      ? (ERA_TRANSITION_TITLES[completedMonth] ?? null)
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
      description: `${nextState.band.name}走过第 ${Math.floor(completedMonth / 12)} 年，正式迈入新的生涯阶段。`,
    });
  }

  if (nextState.status === "active") {
    nextState.month = {
      actionPointsRemaining: MONTHLY_ACTION_POINTS,
      usedActions: [],
      hadPublicActivity: false,
      feedback: [],
      eventPrepared: false,
      opportunitiesPrepared: false,
      opportunitiesAcknowledged: false,
      performanceInvitations: [],
      commercialOffers: [],
      contractOffers: [],
      activePerformance: null,
    };
  }

  const statusOrder = ["excellent", "good", "normal", "tired", "awful"];
  const playerStatusRecoveredBy = Math.max(
    0,
    statusOrder.indexOf(playerStatusBefore) - statusOrder.indexOf(player.status),
  );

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
      playerStatusRecoveredBy,
      teammateStatusRecoveredBy,
      popularityDecay,
      fundsBeforeSettlement,
      fundsAfterSettlement: finalState.band.funds,
      autoSaveDue,
      gameEnded: finalState.status === "ended",
      contractMessage,
      newVenueLevel:
        finalState.band.unlockedVenueLevel > venueLevelBeforeSettlement
          ? finalState.band.unlockedVenueLevel
          : null,
    },
  };
}
