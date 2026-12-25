import { EQUIPMENT_CATALOG } from "../data/career";
import { executeAction, estimatePerformanceRisk } from "./actions";
import {
  acceptCommercialOffer,
  buyEquipment,
  prepareMonthOpportunities,
  signContract,
} from "./career";
import { operatingCostForVenueLevel } from "./constants";
import { createInitialGameState } from "./initialState";
import { advanceMonth } from "./month";
import {
  choosePerformanceApproach,
  finishPerformanceSession,
  resolvePerformanceMoment,
  startPerformanceSession,
} from "./performanceSession";
import { normalizeSeed } from "./rng";
import { selectBandAttributes, selectPlayer } from "./selectors";
import {
  GENRES,
  type ActionCommand,
  type AlbumDirection,
  type EndingReason,
  type EquipmentSlot,
  type EquipmentTier,
  type GameState,
  type Genre,
  type LiveShowMomentOption,
  type MemberSeed,
  type PerformanceApproach,
  type PerformanceInvitation,
  type PerformancePlan,
  type VenueLevel,
} from "./types";

const BASE_SIMULATION_TEAMMATES: readonly MemberSeed[] = [
  {
    id: "simulation-lead-guitar",
    name: "林夏",
    age: 22,
    role: "leadGuitar",
    avatarId: "simulation-lead-guitar",
    biography: "擅长把旋律写成有记忆点的吉他段落。",
    quote: "先把这一小节弹到所有人都点头。",
    traits: ["可靠", "创作脑"],
    stats: {
      professional: 70,
      creativity: 60,
      performance: 50,
      popularity: 20,
      belonging: 70,
    },
  },
  {
    id: "simulation-bass",
    name: "周航",
    age: 22,
    role: "bass",
    avatarId: "simulation-bass",
    biography: "稳健的贝斯手，也会留意乐队的现金流。",
    quote: "根基稳了，歌才站得住。",
    traits: ["职业派", "沉稳"],
    stats: {
      professional: 60,
      creativity: 40,
      performance: 40,
      popularity: 10,
      belonging: 60,
    },
  },
  {
    id: "simulation-drums",
    name: "唐野",
    age: 22,
    role: "drums",
    avatarId: "simulation-drums",
    biography: "现场爆发力出色的鼓手。",
    quote: "节拍到了，观众自然会跟上。",
    traits: ["舞台疯子", "大胆"],
    stats: {
      professional: 50,
      creativity: 30,
      performance: 60,
      popularity: 30,
      belonging: 50,
    },
  },
  {
    id: "simulation-keyboard",
    name: "许澄",
    age: 22,
    role: "keyboard",
    avatarId: "simulation-keyboard",
    biography: "负责和声、音色设计与编曲细节。",
    quote: "再给这首歌留一点呼吸。",
    traits: ["创作脑", "善解人意"],
    stats: {
      professional: 40,
      creativity: 70,
      performance: 30,
      popularity: 40,
      belonging: 40,
    },
  },
] as const;

function rosterForSimulation(seed: number, genre: Genre): MemberSeed[] {
  const variant = normalizeSeed(seed) % 3;
  const traitSetsByGenre: Record<Genre, readonly (readonly string[])[]> = {
    pop: [
      ["网感敏锐", "可靠"],
      ["随和", "网感敏锐"],
      ["舞台疯子", "直率"],
      ["善解人意", "念旧"],
    ],
    indie: [
      ["创作脑", "细腻"],
      ["随和", "念旧"],
      ["自律", "可靠"],
      ["创作脑", "善解人意"],
    ],
    punk: [
      ["舞台疯子", "直率"],
      ["随和", "念旧"],
      ["舞台疯子", "大胆"],
      ["好奇心强", "网感敏锐"],
    ],
    metal: [
      ["完美主义", "可靠"],
      ["职业派", "沉稳"],
      ["自律", "可靠"],
      ["职业派", "细致"],
    ],
  };

  return BASE_SIMULATION_TEAMMATES.map((member, index) => {
    const baseTraits =
      variant === 2
        ? member.traits
        : traitSetsByGenre[genre][index];
    const statTilt =
      genre === "metal"
        ? { professional: 4, creativity: 0, performance: 0 }
        : genre === "punk"
          ? { professional: 0, creativity: 0, performance: 5 }
          : genre === "indie"
            ? { professional: 0, creativity: 5, performance: 0 }
            : { professional: 0, creativity: 2, performance: 3 };
    return {
      ...member,
      traits: [...baseTraits],
      stats: {
        ...member.stats,
        professional: Math.min(100, member.stats.professional + statTilt.professional),
        creativity: Math.min(100, member.stats.creativity + statTilt.creativity),
        performance: Math.min(100, member.stats.performance + statTilt.performance),
      },
    };
  });
}

export interface SimulationStrategy {
  /**
   * Defaults to a seed-selected genre so a batch of seeds naturally covers all
   * four routes.
   */
  genre: Genre;
  /** Cash reserve below which the band pauses expensive plans and takes work. */
  emergencyFundFloor: number;
  /** A live invitation is preferred every Nth career month. */
  performanceIntervalMonths: number;
  /** Reserve required before pairing an album release with promotion. */
  releaseFundFloor: number;
}

export interface SimResult {
  state: GameState;
  months: number;
  albums: number;
  highestVenue: VenueLevel;
  performances: number;
  endingReason: EndingReason | null;
}

function defaultGenre(seed: number): Genre {
  return GENRES[normalizeSeed(seed) % GENRES.length];
}

function resolveStrategy(
  seed: number,
  strategy: Partial<SimulationStrategy>,
): SimulationStrategy {
  const genre = strategy.genre ?? defaultGenre(seed);
  const defaultInterval =
    genre === "punk" ? 3 : genre === "pop" ? 4 : genre === "metal" ? 4 : 5;
  const performanceInterval = Math.max(
    1,
    Math.trunc(strategy.performanceIntervalMonths ?? defaultInterval),
  );

  return {
    genre,
    emergencyFundFloor: Math.max(0, strategy.emergencyFundFloor ?? 4_000),
    performanceIntervalMonths: performanceInterval,
    releaseFundFloor: Math.max(0, strategy.releaseFundFloor ?? 6_500),
  };
}

function createSimulationState(seed: number, genre: Genre): GameState {
  const normalizedSeed = normalizeSeed(seed);
  return createInitialGameState({
    bandName: `长局测试乐队 ${normalizedSeed}`,
    genre,
    protagonist: {
      id: "simulation-player",
      name: "陈默",
      avatarId: "simulation-player",
    },
    selectedMembers: rosterForSimulation(normalizedSeed, genre),
    seed: normalizedSeed,
    gameId: `simulation-${genre}-${normalizedSeed}`,
    createdAt: "2026-07-17T00:00:00.000Z",
  });
}

function attemptAction(state: GameState, command: ActionCommand): GameState {
  const execution = executeAction(state, command);
  return execution.ok ? execution.state : state;
}

function invitationToPlan(invitation: PerformanceInvitation): PerformancePlan {
  return {
    kind: "invited",
    invitationId: invitation.id,
    venueId: invitation.venueId,
    venueLevel: invitation.venueLevel,
    fee: invitation.fee,
    basePopularity: invitation.basePopularity,
    actionPointCost: invitation.actionPointCost,
    title: invitation.title,
  };
}

function bestSafeInvitation(
  state: GameState,
): PerformanceInvitation | null {
  const invitations = [...state.month.performanceInvitations].sort(
    (left, right) =>
      right.venueLevel - left.venueLevel ||
      right.fee - left.fee ||
      left.id.localeCompare(right.id),
  );
  if (invitations.length === 0) return null;

  const nonHard = invitations.find(
    (invitation) =>
      estimatePerformanceRisk(state, invitationToPlan(invitation)).label !==
      "很难",
  );
  return nonHard ?? invitations[invitations.length - 1];
}

function chooseMomentOption(
  state: GameState,
  options: readonly LiveShowMomentOption[],
): string {
  const attributes = selectBandAttributes(state);
  const scored = options.map((option) => {
    const baseStat =
      option.checkStat === "musicianship"
        ? attributes.musicianship
        : option.checkStat === "stagecraft"
          ? attributes.stagecraft
          : option.checkStat === "teamSpirit"
            ? attributes.teamSpirit
            : 45;
    return {
      id: option.id,
      score: baseStat - option.difficultyDelta + option.popularityBonus * 3,
    };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.id ?? options[0].id;
}

function playInteractiveInvitation(
  state: GameState,
  invitation: PerformanceInvitation,
): GameState {
  const plan = invitationToPlan(invitation);
  const started = startPerformanceSession(state, plan);
  if (!started.ok) {
    return state;
  }

  let current = started.state;
  const risk = estimatePerformanceRisk(current, plan);
  const latestAlbum =
    current.releasedAlbums[current.releasedAlbums.length - 1];
  let approach: PerformanceApproach = "steadySetlist";
  if (
    latestAlbum &&
    latestAlbum.royaltyMonthsRemaining <= 6 &&
    risk.label === "稳妥"
  ) {
    approach = "promoteAlbum";
  } else if (
    current.band.genre === "punk" &&
    risk.difference >= 12
  ) {
    approach = "improvisedRisk";
  }

  const approached = choosePerformanceApproach(current, approach);
  if (!approached.ok) return current;
  current = approached.state;

  const optionId = chooseMomentOption(current, approached.session.momentOptions);
  const resolved = resolvePerformanceMoment(current, optionId);
  if (!resolved.ok) return current;
  current = resolved.state;

  if (resolved.session.stage === "encore") {
    const rating = resolved.session.preliminaryRating;
    const attributes = selectBandAttributes(current);
    const allHealthy = current.members.every(
      (member) => member.status !== "tired" && member.status !== "awful",
    );
    const shouldEncore =
      allHealthy &&
      (rating === "crowdIgnited" || rating === "steady") &&
      (current.band.genre === "punk" || attributes.stagecraft >= 58);
    const finished = finishPerformanceSession(current, shouldEncore);
    if (finished.ok) {
      current = finished.state;
    }
  }

  if (current.month.actionPointsRemaining > 0) {
    const player = selectPlayer(current);
    if (player.status === "tired" || player.status === "awful") {
      current = attemptAction(current, { type: "rest" });
    } else if (current.band.socialContacts < 40) {
      current = attemptAction(current, { type: "social" });
    } else {
      current = attemptAction(current, { type: "rest" });
    }
  }
  return current;
}

function handleZeroApOpportunities(state: GameState, seed: number): GameState {
  let current = state;
  const avgBelonging =
    current.members.reduce((sum, member) => sum + member.stats.belonging, 0) /
    current.members.length;

  for (const offer of [...current.month.commercialOffers]) {
    if (offer.belongingChange >= 0 || avgBelonging >= 50) {
      const accepted = acceptCommercialOffer(current, offer.id);
      if (accepted.ok) {
        current = accepted.state;
      }
    }
  }

  if (!current.activeContract && current.month.contractOffers.length > 0) {
    const offer = current.month.contractOffers[0];
    const wantsContract =
      current.band.genre === "pop" ||
      (current.band.genre !== "indie" && normalizeSeed(seed) % 2 === 0) ||
      current.band.funds <
        operatingCostForVenueLevel(current.band.unlockedVenueLevel).cost * 2;
    if (wantsContract) {
      const signed = signContract(current, offer.id);
      if (signed.ok) {
        current = signed.state;
      }
    }
  }

  // Opportunistic equipment upgrades when cash reserve is comfortable
  const tierCost = operatingCostForVenueLevel(
    current.band.unlockedVenueLevel,
  ).cost;
  const reserveFactor = current.band.genre === "metal" ? 3 : 5;
  const tiers: readonly Exclude<EquipmentTier, "starter">[] = [
    "advanced",
    "professional",
    "top",
  ];
  const slots: readonly EquipmentSlot[] = ["guitar", "pedals", "amplifier"];
  for (const tier of tiers) {
    for (const slot of slots) {
      const currentTierIndex = ["starter", "advanced", "professional", "top"].indexOf(
        current.equipment[slot],
      );
      const targetTierIndex = ["starter", "advanced", "professional", "top"].indexOf(
        tier,
      );
      if (targetTierIndex !== currentTierIndex + 1) continue;
      const targetItem = EQUIPMENT_CATALOG.find(
        (item) => item.slot === slot && item.tier === tier,
      );
      const currentItem = EQUIPMENT_CATALOG.find(
        (item) => item.slot === slot && item.tier === current.equipment[slot],
      );
      if (!targetItem || !currentItem) continue;
      const netCost = targetItem.price - Math.round(currentItem.price * 0.5);
      if (current.band.funds >= tierCost * reserveFactor + netCost) {
        const bought = buyEquipment(current, slot, tier);
        if (bought.ok) {
          current = bought.state;
        }
      }
    }
  }

  return current;
}

function preferredAlbumDirection(genre: Genre, seed: number): AlbumDirection {
  switch (genre) {
    case "pop":
      return "commercial";
    case "indie":
      return "artistic";
    case "metal":
      return "technical";
    case "punk":
      return normalizeSeed(seed) % 2 === 0 ? "artistic" : "commercial";
  }
}

function workAndRecover(state: GameState): GameState {
  let nextState = attemptAction(state, { type: "partTime" });
  const player = selectPlayer(nextState);
  if (player.status === "tired" || player.status === "awful") {
    nextState = attemptAction(nextState, { type: "rest" });
  } else {
    nextState = attemptAction(nextState, { type: "social" });
  }
  return nextState;
}

function releaseAlbum(state: GameState): GameState {
  const albumNumber = state.releasedAlbums.length + 1;
  const tierCost = operatingCostForVenueLevel(
    state.band.unlockedVenueLevel,
  ).cost;
  let nextState = state;
  if (nextState.band.funds >= 6_000 + tierCost) {
    nextState = attemptAction(nextState, { type: "promotion" });
  }
  nextState = attemptAction(nextState, {
    type: "albumProduction",
    mode: "release",
    title: `第 ${albumNumber} 张专辑`,
    coverId: `simulation-cover-${albumNumber}`,
  });
  return nextState;
}

function spendSpareAp(state: GameState, absoluteMonth: number): GameState {
  let nextState = state;
  const tierCost = operatingCostForVenueLevel(
    nextState.band.unlockedVenueLevel,
  ).cost;
  const lowestBelonging = Math.min(
    ...nextState.members.map((member) => member.stats.belonging),
  );

  if (
    nextState.month.actionPointsRemaining >= 1 &&
    (lowestBelonging < 35 || nextState.band.conflictPenalty >= 3) &&
    nextState.band.funds >= 1_000 + tierCost
  ) {
    nextState = attemptAction(nextState, { type: "teamBuilding" });
  }

  if (
    nextState.month.actionPointsRemaining >= 1 &&
    nextState.band.socialContacts < 35 &&
    absoluteMonth % 3 === 1
  ) {
    nextState = attemptAction(nextState, { type: "social" });
  }

  if (
    nextState.month.actionPointsRemaining >= 1 &&
    (nextState.band.publicInactivityMonths >= 1 || absoluteMonth % 3 === 0) &&
    nextState.band.funds >= 1_500 + tierCost
  ) {
    nextState = attemptAction(nextState, { type: "promotion" });
  }

  if (nextState.month.actionPointsRemaining >= 1) {
    const player = selectPlayer(nextState);
    if (player.status === "tired" || player.status === "awful") {
      nextState = attemptAction(nextState, { type: "rest" });
    } else if (absoluteMonth % 3 === 0) {
      const targetStat =
        nextState.band.genre === "metal"
          ? "professional"
          : nextState.band.genre === "indie"
            ? "creativity"
            : "performance";
      const weakestTeammate = [...nextState.members]
        .filter((member) => !member.isPlayer)
        .sort((left, right) => left.stats[targetStat] - right.stats[targetStat])[0];
      if (weakestTeammate && absoluteMonth % 6 === 0) {
        nextState = attemptAction(nextState, {
          type: "bandTraining",
          memberId: weakestTeammate.id,
          stat: targetStat,
        });
      } else {
        nextState = attemptAction(nextState, {
          type: "personalTraining",
          stat: targetStat,
        });
      }
    } else {
      nextState = attemptAction(nextState, { type: "rehearsal" });
    }
  }

  return nextState;
}

function startAlbumWithSupport(
  state: GameState,
  seed: number,
  absoluteMonth: number,
): GameState {
  const direction = preferredAlbumDirection(state.band.genre, seed);
  let nextState = attemptAction(state, {
    type: "albumProduction",
    mode: "normal",
    title: `第 ${state.releasedAlbums.length + 1} 张专辑`,
    direction,
  });
  nextState = spendSpareAp(nextState, absoluteMonth);
  return nextState;
}

function continueAlbum(state: GameState, absoluteMonth: number): GameState {
  const contractUrgent =
    state.activeContract !== null &&
    state.activeContract.albumsDelivered < state.activeContract.albumsRequired &&
    state.activeContract.deadlineMonth - absoluteMonth <= 10;
  const mode =
    contractUrgent &&
    state.month.actionPointsRemaining >= 2 &&
    state.members.every((member) => member.status !== "awful")
      ? "concentrated"
      : "normal";

  let nextState = attemptAction(state, {
    type: "albumProduction",
    mode,
  });
  if (nextState === state) {
    return workAndRecover(state);
  }
  nextState = spendSpareAp(nextState, absoluteMonth);
  return nextState;
}

function playMonth(
  state: GameState,
  strategy: SimulationStrategy,
  seed: number,
): GameState {
  let current = handleZeroApOpportunities(state, seed);
  const absoluteMonth = current.calendar.completedMonths + 1;
  const tierCost = operatingCostForVenueLevel(
    current.band.unlockedVenueLevel,
  ).cost;
  const dynamicEmergencyFloor = Math.max(
    strategy.emergencyFundFloor,
    tierCost * 2,
  );
  const invitation = bestSafeInvitation(current);

  // Urgent belonging rescue before breakup
  const lowestBelonging = Math.min(
    ...current.members.map((member) => member.stats.belonging),
  );
  if (lowestBelonging < 20 && current.band.funds >= 1_000) {
    current = attemptAction(current, { type: "teamBuilding" });
  }

  // Cash crunch: prioritize high-value safe gig over partTime when available!
  if (current.band.funds < dynamicEmergencyFloor || current.financialCrisis.active) {
    if (invitation && invitation.fee >= Math.max(3_500, tierCost * 1.3)) {
      return playInteractiveInvitation(current, invitation);
    }
    return workAndRecover(current);
  }

  // Ready to release album
  if (current.activeAlbum?.progress === 100) {
    const releaseCost = Math.round(
      5_000 * (current.activeContract?.productionCostMultiplier ?? 1),
    );
    const needed = Math.max(strategy.releaseFundFloor, releaseCost + tierCost);
    if (current.band.funds < needed) {
      if (invitation && invitation.fee >= tierCost * 1.5) {
        return playInteractiveInvitation(current, invitation);
      }
      return workAndRecover(current);
    }
    return releaseAlbum(current);
  }

  // Touring / live shows: step up frequency when cash buffer is thin relative to operating costs,
  // otherwise follow each genre's natural gigging cadence instead of grinding every month.
  const needsTourCash = current.band.funds < tierCost * 6;
  const shouldPlayInvitation =
    invitation !== null &&
    (absoluteMonth % strategy.performanceIntervalMonths === 0 ||
      (needsTourCash && invitation.fee >= tierCost * 1.4));

  if (shouldPlayInvitation && invitation) {
    return playInteractiveInvitation(current, invitation);
  }

  if (current.activeAlbum) {
    return continueAlbum(current, absoluteMonth);
  }

  return startAlbumWithSupport(current, seed, absoluteMonth);
}

/**
 * Runs the public domain APIs exactly as a player would, without preparing or
 * resolving interactive story events. The fixed timestamp, roster and RNG seed
 * make repeated runs byte-for-byte deterministic.
 */
export function simulateCareer(
  seed: number,
  months = 240,
  strategy: Partial<SimulationStrategy> = {},
): SimResult {
  const resolvedStrategy = resolveStrategy(seed, strategy);
  const requestedMonths = Math.max(0, Math.trunc(months));
  let state = createSimulationState(seed, resolvedStrategy.genre);
  let simulatedMonths = 0;

  while (state.status === "active" && simulatedMonths < requestedMonths) {
    const monthBeforeAdvance = state.calendar.completedMonths;
    state = prepareMonthOpportunities(state);
    state = playMonth(state, resolvedStrategy, seed);
    state = advanceMonth(state).state;

    if (state.calendar.completedMonths <= monthBeforeAdvance) {
      throw new Error(
        `Career simulation stalled in month ${monthBeforeAdvance + 1}`,
      );
    }
    simulatedMonths += 1;
  }

  return {
    state,
    months: state.calendar.completedMonths,
    albums: state.releasedAlbums.length,
    highestVenue: state.band.unlockedVenueLevel,
    performances: state.performanceRecords.length,
    endingReason: state.endingReason,
  };
}
