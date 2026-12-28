import { CANDIDATES, CANDIDATES_BY_ROLE } from "../data/candidates";
import { EQUIPMENT_CATALOG } from "../data/career";
import { getMusicEraById } from "../data/eras";
import { executeAction, executeSurpriseAction } from "./actions";
import {
  acceptCommercialOffer,
  buyEquipment,
  prepareMonthOpportunities,
  signContract,
} from "./career";
import { operatingCostForRankLevel } from "./constants";
import { createInitialGameState } from "./initialState";
import { advanceMonth } from "./month";
import {
  choosePerformanceApproach,
  estimatePerformanceRisk,
  finishPerformanceSession,
  quickPerform,
  resolvePerformanceMoment,
  startPerformanceSession,
} from "./performanceSession";
import { normalizeSeed } from "./rng";
import { selectBandAttributes } from "./selectors";
import { getMemberTalent } from "./talents";
import {
  type ActionCommand,
  type AlbumDirection,
  type BandRankLevel,
  type EndingReason,
  type EquipmentSlot,
  type EquipmentTier,
  type GameState,
  type Genre,
  type InspirationRarity,
  type LiveShowMomentOption,
  type Member,
  type MemberSeed,
  type PerformanceApproach,
  type PerformanceInvitation,
  type PerformancePlan,
  type VenueLevel,
} from "./types";
import {
  INSPIRATIONS_BY_ID,
  albumStepStudioCost,
  releaseWork,
  workReleaseFee,
} from "./works";

const RARITY_SCORE: Readonly<Record<InspirationRarity, number>> = {
  common: 1,
  rare: 3,
  epic: 6,
};

function candidateSeedById(id: string): MemberSeed {
  const candidate = CANDIDATES.find((item) => item.id === id);
  if (!candidate) {
    throw new Error(`Missing candidate ${id}`);
  }
  return {
    id: candidate.id,
    name: candidate.name,
    age: candidate.age,
    role: candidate.role,
    avatarId: candidate.id,
    biography: candidate.biography,
    quote: candidate.quote,
    traits: candidate.tags.map((tag) => tag.label),
    talentId: candidate.id,
    initialBond: candidate.stats.belonging,
  };
}

export const SIMULATION_PLAYSTYLES = [
  "commercial",
  "artistic",
  "technical",
  "live",
] as const;

export type SimulationPlaystyle = (typeof SIMULATION_PLAYSTYLES)[number];

/**
 * Selects real CANDIDATES rosters tailored to each Indie Rock playstyle (with
 * deterministic seed variants) so every simulated run exercises real MemberTalentProfiles.
 */
function rosterForSimulation(
  seed: number,
  playstyle: SimulationPlaystyle,
): MemberSeed[] {
  const variant = normalizeSeed(seed) % 3;
  const presets: Record<
    SimulationPlaystyle,
    readonly (readonly [string, string, string, string])[]
  > = {
    commercial: [
      ["gu-yanchuan", "shen-anning", "han-zimo", "song-qinghe"],
      ["lin-jianxia", "shen-anning", "su-tang", "chen-xingyao"],
      ["zhou-jibai", "shen-anning", "han-zimo", "chen-xingyao"],
    ],
    artistic: [
      ["zhou-jibai", "xu-zhiyao", "han-zimo", "lu-sixian"],
      ["gu-yanchuan", "xu-zhiyao", "wei-xingzhi", "chen-xingyao"],
      ["zhou-jibai", "xu-zhiyao", "wei-xingzhi", "lu-sixian"],
    ],
    live: [
      ["lin-jianxia", "xu-zhiyao", "su-tang", "chen-xingyao"],
      ["lin-jianxia", "shen-anning", "su-tang", "lu-sixian"],
      ["lin-jianxia", "tang-wenzhou", "su-tang", "song-qinghe"],
    ],
    technical: [
      ["gu-yanchuan", "tang-wenzhou", "wei-xingzhi", "song-qinghe"],
      ["gu-yanchuan", "tang-wenzhou", "wei-xingzhi", "lu-sixian"],
      ["lin-jianxia", "tang-wenzhou", "wei-xingzhi", "song-qinghe"],
    ],
  };

  // Fallback check against CANDIDATES_BY_ROLE to guarantee all 4 roles are valid
  const chosenIds = presets[playstyle][variant];
  const fallbackIds = [
    CANDIDATES_BY_ROLE.leadGuitar[0].id,
    CANDIDATES_BY_ROLE.bass[0].id,
    CANDIDATES_BY_ROLE.drums[0].id,
    CANDIDATES_BY_ROLE.keyboard[0].id,
  ];
  return chosenIds.map((id, index) => {
    const exists = CANDIDATES.some((item) => item.id === id);
    return candidateSeedById(exists ? id : fallbackIds[index]);
  });
}

export interface SimulationStrategy {
  genre: Genre;
  playstyle: SimulationPlaystyle;
  emergencyFundFloor: number;
  performanceIntervalMonths: number;
}

export interface SimResult {
  state: GameState;
  months: number;
  works: number;
  singles: number;
  albums: number;
  firstSingleMonth: number | null;
  highestRank: BandRankLevel;
  highestVenue: VenueLevel;
  performances: number;
  awardsWon: number;
  surpriseActionsUsed: number;
  endingReason: EndingReason | null;
}

function defaultPlaystyle(seed: number): SimulationPlaystyle {
  return SIMULATION_PLAYSTYLES[
    normalizeSeed(seed) % SIMULATION_PLAYSTYLES.length
  ];
}

function resolveStrategy(
  seed: number,
  strategy: Partial<SimulationStrategy>,
): SimulationStrategy {
  const genre: Genre = strategy.genre ?? "indie";
  const playstyle = strategy.playstyle ?? defaultPlaystyle(seed);
  const defaultInterval = playstyle === "live" ? 3 : 4;
  return {
    genre,
    playstyle,
    emergencyFundFloor: Math.max(0, strategy.emergencyFundFloor ?? 3_500),
    performanceIntervalMonths: Math.max(
      1,
      Math.trunc(strategy.performanceIntervalMonths ?? defaultInterval),
    ),
  };
}

function createSimulationState(
  seed: number,
  strategy: SimulationStrategy,
): GameState {
  const normalizedSeed = normalizeSeed(seed);
  return createInitialGameState({
    bandName: `长局测试乐队 ${normalizedSeed}`,
    genre: strategy.genre,
    protagonist: {
      id: "player",
      name: "陈默",
      avatarId: "player-midnight",
    },
    selectedMembers: rosterForSimulation(normalizedSeed, strategy.playstyle),
    seed: normalizedSeed,
    gameId: `simulation-${strategy.playstyle}-${normalizedSeed}`,
    createdAt: "2026-07-17T00:00:00.000Z",
  });
}

function attemptAction(state: GameState, command: ActionCommand): GameState {
  const res = executeAction(state, command);
  return res.ok ? res.state : state;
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

function bestSafeInvitation(state: GameState): PerformanceInvitation | null {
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

function playShow(
  state: GameState,
  invitation: PerformanceInvitation,
  useQuick: boolean,
  playstyle: SimulationPlaystyle,
): GameState {
  const plan = invitationToPlan(invitation);
  if (useQuick) {
    const res = quickPerform(state, plan);
    return res.ok ? res.state : state;
  }

  const started = startPerformanceSession(state, plan);
  if (!started.ok) {
    return state;
  }

  let current = started.state;
  const risk = estimatePerformanceRisk(current, plan);
  const latestWork = current.releasedWorks[current.releasedWorks.length - 1];
  let approach: PerformanceApproach = "steadySetlist";
  if (
    latestWork &&
    latestWork.royaltyMonthsRemaining <= 5 &&
    risk.label === "稳妥"
  ) {
    approach = "promoteAlbum";
  } else if (playstyle === "live" && risk.difference >= 10) {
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
    const shouldEncore =
      current.band.energy >= 40 &&
      (playstyle === "live"
        ? rating === "crowdIgnited" ||
          rating === "legendary" ||
          rating === "steady"
        : (rating === "crowdIgnited" || rating === "steady") &&
          attributes.stagecraft >= 64);
    const finished = finishPerformanceSession(current, shouldEncore);
    if (finished.ok) {
      current = finished.state;
    }
  }

  return current;
}

function handleZeroApOpportunities(
  state: GameState,
  strategy: SimulationStrategy,
  seed: number,
): GameState {
  let current = state;
  const avgBond =
    current.members.reduce((sum, member) => sum + member.bond, 0) /
    current.members.length;

  for (const offer of [...current.month.commercialOffers]) {
    if (offer.belongingChange >= 0 || avgBond >= 45) {
      const accepted = acceptCommercialOffer(current, offer.id);
      if (accepted.ok) {
        current = accepted.state;
      }
    }
  }

  if (!current.activeContract && current.month.contractOffers.length > 0) {
    const offer = current.month.contractOffers[0];
    const wantsContract =
      strategy.playstyle === "commercial" ||
      (strategy.playstyle !== "artistic" && normalizeSeed(seed) % 2 === 0) ||
      current.band.funds <
        operatingCostForRankLevel(current.band.rankLevel).cost * 2;
    if (wantsContract) {
      const signed = signContract(current, offer.id);
      if (signed.ok) {
        current = signed.state;
      }
    }
  }

  // Opportunistic equipment upgrades when cash reserve is comfortable
  const tierCost = operatingCostForRankLevel(current.band.rankLevel).cost;
  const reserveFactor = strategy.playstyle === "technical" ? 3 : 4;
  const tiers: readonly Exclude<EquipmentTier, "starter">[] = [
    "advanced",
    "professional",
    "top",
  ];
  const slots: readonly EquipmentSlot[] = ["guitar", "pedals", "amplifier"];
  for (const tier of tiers) {
    for (const slot of slots) {
      const currentTierIndex = [
        "starter",
        "advanced",
        "professional",
        "top",
      ].indexOf(current.equipment[slot]);
      const targetTierIndex = [
        "starter",
        "advanced",
        "professional",
        "top",
      ].indexOf(tier);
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

function preferredDirection(
  state: GameState,
  playstyle: SimulationPlaystyle,
  seed: number,
): AlbumDirection {
  const era = getMusicEraById(state.band.currentEraId);
  if (playstyle === "commercial") return "commercial";
  if (playstyle === "artistic") return "artistic";
  if (playstyle === "technical") return "technical";
  const cycle: readonly AlbumDirection[] = [
    "artistic",
    "commercial",
    "technical",
  ];
  return (state.releasedWorks.length + normalizeSeed(seed)) % 4 === 0
    ? era.hotDirection
    : cycle[state.releasedWorks.length % cycle.length];
}

function chooseLeadWriter(
  state: GameState,
  direction: AlbumDirection,
): Member {
  const scored = state.members.map((member) => {
    const effects = getMemberTalent(member).effects;
    let score = 0;
    if (direction === "commercial") {
      score += (effects.leadWriterViralBonus ?? 0) * 100;
      score += (effects.leadWriterScoreFloor ?? 0) * 8;
    } else {
      score += (effects.leadWriterReputationBonus ?? 0) * 2.5;
      score += (effects.leadWriterScoreFloor ?? 0) * 14;
      score += (effects.leadWriterViralBonus ?? 0) * 30;
    }
    return { member, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.member ?? state.members[0];
}

function chooseInspirationsForWork(
  state: GameState,
  maxCount: number,
  direction: AlbumDirection,
): string[] {
  const era = getMusicEraById(state.band.currentEraId);
  const scored = state.band.inspirations.map((item) => {
    const template = INSPIRATIONS_BY_ID[item.templateId];
    let score = RARITY_SCORE[item.rarity] * 10;
    if (template) {
      if (template.favoredEras.includes(era.id)) score += 8;
      if (template.favoredDirections.includes(direction)) score += 7;
      if (era.hotMoodTags.includes(template.moodTag)) score += 6;
      score +=
        template.bonuses.creativity +
        template.bonuses.reputation +
        template.bonuses.viral * 0.7;
    }
    return { instanceId: item.instanceId, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxCount).map((entry) => entry.instanceId);
}

function tryReleaseReadyWork(state: GameState): GameState {
  const work = state.activeWork;
  if (!work || work.stepsCompleted < work.totalSteps) {
    return state;
  }
  const fee = workReleaseFee(state, work);
  const tierCost = operatingCostForRankLevel(state.band.rankLevel).cost;
  if (fee > 0 && state.band.funds < fee + Math.min(tierCost, 2_000)) {
    return state;
  }

  let current = state;
  // Pair album release with promotion when affordable and AP remains
  if (
    work.kind === "album" &&
    current.month.actionPointsRemaining >= 1 &&
    !current.month.usedActions.includes("promoteNetwork") &&
    current.band.funds >= fee + 1_000 + tierCost
  ) {
    current = attemptAction(current, {
      type: "promoteNetwork",
      mode: "promote",
    });
  }

  const count = current.releasedWorks.length + 1;
  const res = releaseWork(current, {
    title: `${work.kind === "single" ? "单曲" : "专辑"}作品 ${count}`,
    coverId: `${current.band.genre}-stage-light`,
  });
  if (res.ok) {
    const released = res.state;
    released.pendingReleaseWorkId = null;
    return released;
  }
  return current;
}

function maybeExecuteSurprise(
  state: GameState,
  counter: { count: number },
): GameState {
  const tierCost = operatingCostForRankLevel(state.band.rankLevel).cost;
  for (const card of state.month.monthlySurpriseActions) {
    if (state.month.usedSurpriseActionIds.includes(card.templateId)) continue;
    if (state.month.actionPointsRemaining < card.apCost) continue;
    if (card.fundsCost > 0 && state.band.funds < card.fundsCost + tierCost) {
      continue;
    }
    if (card.energyDelta < 0 && state.band.energy + card.energyDelta < 22) {
      continue;
    }
    const isHelpful =
      (card.effects.funds ?? 0) > card.fundsCost ||
      card.energyDelta > 0 ||
      card.effects.dropInspirationRarity !== undefined ||
      (card.effects.reputation ?? 0) >= 2 ||
      (card.effects.popularity ?? 0) >= 2;
    if (!isHelpful) continue;

    const res = executeSurpriseAction(state, card.templateId);
    if (res.ok) {
      counter.count += 1;
      return res.state;
    }
  }
  return state;
}

function playMonth(
  state: GameState,
  strategy: SimulationStrategy,
  seed: number,
  surpriseCounter: { count: number },
): GameState {
  let current = handleZeroApOpportunities(state, strategy, seed);
  // Acknowledge pending annual recap cleanly in automated sim
  if (current.pendingAnnualRecap !== null) {
    current = { ...current, pendingAnnualRecap: null };
  }

  const absoluteMonth = current.calendar.completedMonths + 1;
  const tierCost = operatingCostForRankLevel(current.band.rankLevel).cost;
  const dynamicEmergencyFloor = Math.max(
    strategy.emergencyFundFloor,
    tierCost * 2,
  );
  const invitation = bestSafeInvitation(current);

  // Release ready work immediately (0 AP!)
  current = tryReleaseReadyWork(current);

  // 1. Urgent rest / bond rescue
  const lowestBond = Math.min(...current.members.map((m) => m.bond));
  if (
    (current.band.energy < 35 ||
      lowestBond < 25 ||
      current.band.conflictPenalty >= 4) &&
    current.band.funds >= 500 &&
    current.month.actionPointsRemaining >= 1
  ) {
    current = attemptAction(current, { type: "hangoutRest" });
  }

  // 2. Month 1–2 fast-track: start & finish first single quickly so player feels early loop!
  if (absoluteMonth <= 2 && current.releasedWorks.length === 0) {
    if (!current.activeWork && current.month.actionPointsRemaining >= 1) {
      const direction = preferredDirection(current, strategy.playstyle, seed);
      const lead = chooseLeadWriter(current, direction);
      const inspIds = chooseInspirationsForWork(current, 1, direction);
      current = attemptAction(current, {
        type: "composeWork",
        mode: "start",
        input: {
          kind: "single",
          workingTitle: "首支试水单曲",
          direction,
          leadWriterMemberId: lead.id,
          inspirationInstanceIds: inspIds,
        },
      });
    } else if (
      current.activeWork &&
      current.activeWork.stepsCompleted < current.activeWork.totalSteps &&
      current.month.actionPointsRemaining >= 1
    ) {
      current = attemptAction(current, {
        type: "composeWork",
        mode: "advance",
      });
      current = tryReleaseReadyWork(current);
    }
  }

  // 3. Cash crunch handling
  if (
    current.band.funds < dynamicEmergencyFloor ||
    current.financialCrisis.active
  ) {
    if (
      invitation &&
      invitation.fee >= Math.max(3_000, tierCost * 1.25) &&
      current.month.actionPointsRemaining >= invitation.actionPointCost &&
      current.band.energy >= 28
    ) {
      current = playShow(
        current,
        invitation,
        strategy.playstyle !== "live" && absoluteMonth % 2 === 0,
        strategy.playstyle,
      );
    } else if (current.month.actionPointsRemaining >= 1) {
      current = attemptAction(current, { type: "sideGig" });
    }
  }

  // 4. Live shows: realistic touring cadence (~3-5 shows/year, more for stage-animal rosters or thin cash buffer)
  const hasStageAnimal = current.members.some(
    (member) => getMemberTalent(member).effects.noShowMoodPenalty === true,
  );
  const needsShowForMood = hasStageAnimal && current.band.monthsSinceLastShow >= 2;
  const needsTourCash = current.band.funds < tierCost * 3.5;
  const shouldPlayShow =
    invitation !== null &&
    !current.month.usedActions.includes("liveShow") &&
    current.month.actionPointsRemaining >= invitation.actionPointCost &&
    current.band.energy >= 35 &&
    (needsShowForMood ||
      absoluteMonth % strategy.performanceIntervalMonths === 0 ||
      (needsTourCash && invitation.fee >= tierCost * 1.4));

  if (shouldPlayShow && invitation) {
    // Mix interactive Encore & quickPerform (live playstyle always plays interactive Encore)
    current = playShow(
      current,
      invitation,
      strategy.playstyle !== "live" && absoluteMonth % 3 === 0,
      strategy.playstyle,
    );
  }

  // 5. Try one worthwhile surprise card if AP allows
  if (current.month.actionPointsRemaining >= 1 && absoluteMonth % 3 === 1) {
    current = maybeExecuteSurprise(current, surpriseCounter);
  }

  // 6. Advance or start dual-track work (pace realistic releases: wait until at least 1-2 inspirations ready for new works after Month 2)
  if (
    current.month.actionPointsRemaining >= 1 &&
    !current.month.usedActions.includes("composeWork") &&
    current.band.energy >= 24
  ) {
    if (current.activeWork) {
      const nextStepCost = albumStepStudioCost(current, current.activeWork);
      if (current.band.funds >= nextStepCost + Math.min(tierCost, 2_000)) {
        current = attemptAction(current, {
          type: "composeWork",
          mode: "advance",
        });
        current = tryReleaseReadyWork(current);
      }
    } else if (
      current.band.inspirations.length >= 2 ||
      (current.activeContract !== null &&
        current.activeContract.albumsDelivered <
          current.activeContract.albumsRequired)
    ) {
      const releasedAlbums = current.releasedWorks.filter(
        (w) => w.kind === "album",
      ).length;
      const releasedSingles = current.releasedWorks.filter(
        (w) => w.kind === "single",
      );
      const contractNeedsAlbum =
        current.activeContract !== null &&
        current.activeContract.albumsDelivered <
          current.activeContract.albumsRequired;
      const shouldMakeAlbum =
        contractNeedsAlbum ||
        (current.releasedWorks.length >= 1 &&
          (current.band.currentEraId !== "shortVideoBoom" ||
            releasedAlbums < 3) &&
          (current.releasedWorks.length % 2 === 1 || releasedAlbums < 6) &&
          current.band.funds >= 6_000);

      const kind = shouldMakeAlbum ? "album" : "single";
      const direction = preferredDirection(current, strategy.playstyle, seed);
      const lead = chooseLeadWriter(current, direction);
      const inspIds = chooseInspirationsForWork(
        current,
        kind === "album" ? 3 : 2,
        direction,
      );
      const featuredSingleIds =
        kind === "album"
          ? [...releasedSingles]
              .sort((a, b) => b.criticScore - a.criticScore)
              .slice(0, 2)
              .map((s) => s.id)
          : [];

      current = attemptAction(current, {
        type: "composeWork",
        mode: "start",
        input: {
          kind,
          workingTitle: `${kind === "single" ? "单曲" : "专辑"}企划 ${
            current.releasedWorks.length + 1
          }`,
          direction,
          leadWriterMemberId: lead.id,
          inspirationInstanceIds: inspIds,
          featuredSingleIds,
        },
      });
    }
  }

  // 7. Spend remaining AP intelligently
  for (let guard = 0; guard < 3 && current.month.actionPointsRemaining >= 1; guard += 1) {
    if (
      current.band.energy < 42 &&
      !current.month.usedActions.includes("hangoutRest") &&
      current.band.funds >= 500
    ) {
      current = attemptAction(current, { type: "hangoutRest" });
      continue;
    }

    if (
      current.band.funds < tierCost * 3 &&
      !current.month.usedActions.includes("sideGig") &&
      current.band.energy >= 24
    ) {
      current = attemptAction(current, { type: "sideGig" });
      continue;
    }

    if (
      !current.month.usedActions.includes("rehearsal") &&
      current.band.energy >= 30 &&
      (current.band.musicianship < 92 || current.band.inspirations.length < 3)
    ) {
      current = attemptAction(current, { type: "rehearsal" });
      continue;
    }

    if (!current.month.usedActions.includes("promoteNetwork")) {
      const wantPromote =
        (current.band.popularity < 92 &&
          current.band.funds >= 1_000 + tierCost) &&
        (current.band.publicInactivityMonths >= 1 ||
          current.band.socialContacts >= 30 ||
          absoluteMonth % 2 === 0);
      current = attemptAction(current, {
        type: "promoteNetwork",
        mode: wantPromote ? "promote" : "network",
      });
      continue;
    }

    if (
      !current.month.usedActions.includes("sideGig") &&
      current.band.energy >= 28
    ) {
      current = attemptAction(current, { type: "sideGig" });
      continue;
    }

    if (
      !current.month.usedActions.includes("hangoutRest") &&
      current.band.funds >= 500
    ) {
      current = attemptAction(current, { type: "hangoutRest" });
      continue;
    }

    break;
  }

  return current;
}

export function simulateCareer(
  seed: number,
  months = 240,
  strategy: Partial<SimulationStrategy> = {},
): SimResult {
  const resolvedStrategy = resolveStrategy(seed, strategy);
  const requestedMonths = Math.max(0, Math.trunc(months));
  let state = createSimulationState(seed, resolvedStrategy);
  let simulatedMonths = 0;
  const surpriseCounter = { count: 0 };

  while (state.status === "active" && simulatedMonths < requestedMonths) {
    const monthBeforeAdvance = state.calendar.completedMonths;
    state = prepareMonthOpportunities(state);
    state = playMonth(state, resolvedStrategy, seed, surpriseCounter);
    state = advanceMonth(state).state;

    if (state.calendar.completedMonths <= monthBeforeAdvance) {
      throw new Error(
        `Career simulation stalled in month ${monthBeforeAdvance + 1}`,
      );
    }
    simulatedMonths += 1;
  }

  const singles = state.releasedWorks.filter((w) => w.kind === "single");
  const albums = state.releasedWorks.filter((w) => w.kind === "album");
  const firstSingleMonth =
    singles.length > 0
      ? Math.min(...singles.map((s) => s.releasedInMonth))
      : null;

  return {
    state,
    months: state.calendar.completedMonths,
    works: state.releasedWorks.length,
    singles: singles.length,
    albums: albums.length,
    firstSingleMonth,
    highestRank: state.band.rankLevel,
    highestVenue: state.band.unlockedVenueLevel,
    performances: state.performanceRecords.length,
    awardsWon: state.band.awardsHistory.filter((a) => a.awardWon !== null)
      .length,
    surpriseActionsUsed: surpriseCounter.count,
    endingReason: state.endingReason,
  };
}
