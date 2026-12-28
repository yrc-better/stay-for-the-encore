import { evaluateBandRank } from "./bandLadder";
import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import { finishCareer } from "./endings";
import { clamp, shiftMood } from "./formulas";
import { nextRandom, randomInteger } from "./rng";
import type {
  EventChoiceResolution,
  EventEffect,
  EventHistoryEntry,
  EventMemberTarget,
  EventOutcomeCandidate,
  EventResolutionResult,
  GameState,
  InspirationItem,
  Member,
  SpecialEndingMeta,
  WeightedEventCandidate,
} from "./types";
import { dropInspiration } from "./works";

function normalizeCandidates(
  candidatesInput: readonly (string | WeightedEventCandidate)[],
): WeightedEventCandidate[] {
  const byId = new Map<string, number>();
  for (const item of candidatesInput) {
    const id = (typeof item === "string" ? item : item.id).trim();
    if (!id) continue;
    const rawWeight = typeof item === "string" ? 1 : item.weight;
    const weight =
      Number.isFinite(rawWeight) && rawWeight > 0 ? rawWeight : 0;
    if (weight <= 0) continue;
    const existing = byId.get(id);
    if (existing === undefined || weight > existing) {
      byId.set(id, weight);
    }
  }
  return [...byId.entries()].map(([id, weight]) => ({ id, weight }));
}

/**
 * v4 high-frequency event pacing:
 * - 1 month after event: 35%
 * - 2 months after event: 75%
 * - 3+ months after event: 100%
 */
function triggerProbability(cooldownMonths: number): number {
  if (cooldownMonths <= 0) {
    return 0;
  }
  if (cooldownMonths === 1) {
    return 0.35;
  }
  if (cooldownMonths === 2) {
    return 0.75;
  }
  return 1;
}

function selectWeightedCandidateId(
  state: GameState,
  candidates: readonly WeightedEventCandidate[],
): string {
  const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0);
  const roll = nextRandom(state.rng);
  state.rng = roll.rng;
  let cursor = roll.value * totalWeight;
  for (const candidate of candidates) {
    cursor -= candidate.weight;
    if (cursor < 0) {
      return candidate.id;
    }
  }
  return candidates[candidates.length - 1].id;
}

/**
 * Prepares at most one event for the current month.
 * First event is eligible starting Month 2 (50% M2, 80% M3, 100% M4+).
 * Subsequent events use 35% (cooldown 1) / 75% (cooldown 2) / 100% (cooldown 3+).
 */
export function prepareMonthEvent(
  state: GameState,
  candidateInput: readonly string[] | readonly WeightedEventCandidate[],
): GameState {
  if (
    state.status !== "active" ||
    state.pendingEvent !== null ||
    state.month.eventPrepared
  ) {
    return state;
  }

  const normalized = normalizeCandidates(candidateInput);
  const candidateIdSet = new Set(normalized.map((item) => item.id));
  const currentMonth = state.calendar.completedMonths + 1;
  const dueScheduled = state.scheduledEvents.find(
    (scheduled) =>
      scheduled.dueMonth <= currentMonth &&
      candidateIdSet.has(scheduled.eventId),
  );
  const candidates = normalized.filter(
    (item) =>
      !state.completedEventIds.includes(item.id) &&
      (state.eventCooldowns[item.id] ?? 0) <= 0,
  );
  if (candidates.length === 0) {
    return state;
  }

  const nextState = cloneGameState(state);
  nextState.month.eventPrepared = true;

  // Month 1 stays clear of random events so players focus on first actions & starter single
  if (currentMonth <= 1) {
    return nextState;
  }

  if (dueScheduled) {
    nextState.pendingEvent = dueScheduled.eventId;
    return nextState;
  }

  const firstEvent = nextState.eventHistory.length === 0;
  let shouldTrigger = false;

  if (firstEvent) {
    const probability =
      currentMonth === 2 ? 0.5 : currentMonth === 3 ? 0.8 : 1;
    if (probability === 1) {
      shouldTrigger = true;
    } else {
      const roll = nextRandom(nextState.rng);
      nextState.rng = roll.rng;
      shouldTrigger = roll.value < probability;
    }
  } else {
    const probability = triggerProbability(nextState.eventCooldownMonths);
    if (probability === 0) {
      return nextState;
    }
    if (probability === 1) {
      shouldTrigger = true;
    } else {
      const roll = nextRandom(nextState.rng);
      nextState.rng = roll.rng;
      shouldTrigger = roll.value < probability;
    }
  }

  if (!shouldTrigger) {
    return nextState;
  }

  nextState.pendingEvent = selectWeightedCandidateId(nextState, candidates);
  return nextState;
}

interface EventResolutionContext {
  randomBandmate: Member | null | undefined;
  specialEnding: SpecialEndingMeta | null;
  droppedInspiration: InspirationItem | null;
}

function resolveTargetMembers(
  state: GameState,
  target: EventMemberTarget,
  context: EventResolutionContext,
): Member[] {
  if (target === "all") {
    return state.members;
  }
  if (target === "leader") {
    return state.members.filter((member) => member.isPlayer);
  }
  if (target === "randomBandmate") {
    if (context.randomBandmate !== undefined) {
      return context.randomBandmate ? [context.randomBandmate] : [];
    }

    const teammates = state.members.filter((member) => !member.isPlayer);
    if (teammates.length === 0) {
      context.randomBandmate = null;
      return [];
    }
    const selection = randomInteger(state.rng, 0, teammates.length - 1);
    state.rng = selection.rng;
    context.randomBandmate = teammates[selection.value];
    return [context.randomBandmate];
  }
  if (target.startsWith("member:")) {
    const memberId = target.slice("member:".length);
    return state.members.filter((member) => member.id === memberId);
  }
  return state.members.filter((member) => member.role === target);
}

function applyEffect(
  state: GameState,
  effect: EventEffect,
  context: EventResolutionContext,
): void {
  switch (effect.type) {
    case "funds":
      state.band.funds += effect.amount;
      return;

    // Native v4 effects
    case "coreStat": {
      state.band[effect.stat] = clamp(state.band[effect.stat] + effect.amount);
      if (
        effect.stat === "popularity" &&
        effect.amount !== 0 &&
        effect.countsAsPublicActivity !== false
      ) {
        state.month.hadPublicActivity = true;
      }
      return;
    }

    case "bond": {
      for (const member of resolveTargetMembers(state, effect.target, context)) {
        member.bond = clamp(member.bond + effect.amount);
      }
      return;
    }

    case "mood": {
      for (const member of resolveTargetMembers(state, effect.target, context)) {
        member.mood = effect.mood;
      }
      return;
    }

    case "dropInspiration": {
      context.droppedInspiration = dropInspiration(
        state,
        "event",
        effect.rarity,
      );
      return;
    }

    case "workQuality":
    case "albumQuality": {
      if (state.activeWork) {
        state.activeWork.eventQualityDelta = clamp(
          state.activeWork.eventQualityDelta + effect.delta,
          -2,
          2,
        );
      }
      return;
    }

    case "storyTag": {
      for (const member of resolveTargetMembers(
        state,
        effect.target ?? "leader",
        context,
      )) {
        if (effect.operation === "add") {
          if (!member.hiddenTags.includes(effect.tag)) {
            member.hiddenTags.push(effect.tag);
          }
        } else {
          member.hiddenTags = member.hiddenTags.filter(
            (tag) => tag !== effect.tag,
          );
        }
      }
      // Late-game catalog buyout hook (Gotcha #7!)
      if (effect.operation === "add" && effect.tag === "老歌版权已买断") {
        state.band.catalogBuyoutActive = true;
        for (const work of state.releasedWorks) {
          work.royaltyMonthsRemaining = 0;
        }
      }
      return;
    }

    case "triggerSpecialEnding": {
      const meta: SpecialEndingMeta = {
        title: effect.title.trim() || "特别终章",
        summary: effect.summary.trim(),
      };
      state.specialEndingMeta = meta;
      context.specialEnding = meta;
      return;
    }

    // Legacy v3 effects mapped natively onto v4 state
    case "basePopularity": {
      state.band.popularity = clamp(state.band.popularity + effect.amount);
      if (effect.countsAsPublicActivity) {
        state.month.hadPublicActivity = true;
      }
      return;
    }

    case "memberStat": {
      if (effect.stat === "belonging") {
        for (const member of resolveTargetMembers(state, effect.target, context)) {
          member.bond = clamp(member.bond + effect.amount);
        }
        return;
      }
      // Ensure randomBandmate still resolves deterministically if paired with storyTag
      if (effect.target === "randomBandmate") {
        resolveTargetMembers(state, effect.target, context);
      }
      if (effect.stat === "creativity") {
        state.band.creativity = clamp(state.band.creativity + effect.amount);
      } else if (effect.stat === "professional") {
        state.band.musicianship = clamp(state.band.musicianship + effect.amount);
      } else if (effect.stat === "performance") {
        state.band.reputation = clamp(state.band.reputation + effect.amount);
      } else if (effect.stat === "popularity") {
        state.band.popularity = clamp(state.band.popularity + effect.amount);
      }
      return;
    }

    case "status": {
      const direction = effect.direction === "improve" ? 1 : -1;
      for (const member of resolveTargetMembers(state, effect.target, context)) {
        member.mood = shiftMood(member.mood, direction * effect.steps);
      }
      const energyDelta =
        direction * effect.steps * (effect.target === "all" ? 8 : 5);
      state.band.energy = clamp(state.band.energy + energyDelta);
      return;
    }

    case "bandModifier": {
      switch (effect.field) {
        case "conflictPenalty": {
          const reduction =
            effect.amount > 0
              ? summarizeBandChemistryBonuses(state.members).conflictReduction
              : 0;
          const adjusted =
            effect.amount > 0
              ? Math.max(1, Math.round(effect.amount * (1 - reduction)))
              : effect.amount;
          state.band.conflictPenalty = clamp(
            state.band.conflictPenalty + adjusted,
            0,
            30,
          );
          break;
        }
        case "temporaryTeamBonus":
          state.band.temporaryTeamBonus = clamp(
            state.band.temporaryTeamBonus + effect.amount,
            0,
            20,
          );
          break;
        case "socialContacts":
          state.band.socialContacts = clamp(
            state.band.socialContacts + effect.amount,
            0,
            100,
          );
          break;
        case "albumInspirationBonus":
          if (effect.amount > 0) {
            const rarity =
              effect.amount >= 3 ? "rare" : "common";
            context.droppedInspiration = dropInspiration(state, "event", rarity);
          }
          break;
      }
      return;
    }
  }
}

function selectWeightedOutcome(
  state: GameState,
  outcomes: readonly EventOutcomeCandidate[],
): EventOutcomeCandidate | null {
  const totalWeight = outcomes.reduce(
    (total, outcome) => total + Math.max(0, outcome.weight),
    0,
  );
  if (outcomes.length === 0 || totalWeight <= 0) {
    return null;
  }

  const roll = nextRandom(state.rng);
  state.rng = roll.rng;
  let cursor = roll.value * totalWeight;

  for (const outcome of outcomes) {
    cursor -= Math.max(0, outcome.weight);
    if (cursor < 0) {
      return outcome;
    }
  }

  return outcomes[outcomes.length - 1];
}

export function resolveEvent(
  state: GameState,
  resolution: EventChoiceResolution,
): EventResolutionResult {
  if (state.status !== "active") {
    return {
      ok: false,
      state,
      error: {
        code: "GAME_ENDED",
        message: "游戏已经结束，无法处理事件",
      },
    };
  }
  if (state.pendingEvent === null) {
    return {
      ok: false,
      state,
      error: {
        code: "NO_PENDING_EVENT",
        message: "当前没有待处理事件",
      },
    };
  }
  if (state.pendingEvent !== resolution.eventId) {
    return {
      ok: false,
      state,
      error: {
        code: "EVENT_MISMATCH",
        message: "提交的事件与当前待处理事件不一致",
      },
    };
  }

  const nextState = cloneGameState(state);
  const outcome = selectWeightedOutcome(nextState, resolution.outcomes);
  if (!outcome) {
    return {
      ok: false,
      state,
      error: {
        code: "NO_EVENT_OUTCOMES",
        message: "这个选择没有可结算的事件结果",
      },
    };
  }

  const context: EventResolutionContext = {
    randomBandmate: undefined,
    specialEnding: null,
    droppedInspiration: null,
  };
  for (const effect of outcome.effects) {
    applyEffect(nextState, effect, context);
  }

  const month = nextState.calendar.completedMonths + 1;
  const record: EventHistoryEntry = {
    eventId: resolution.eventId,
    month,
    choiceId: resolution.choiceId,
    outcomeId: outcome.id,
  };
  nextState.pendingEvent = null;
  nextState.eventCooldownMonths = 0;
  nextState.eventCooldowns[resolution.eventId] =
    resolution.cooldownMonths ?? 6;
  if (!resolution.repeatable) {
    nextState.completedEventIds.push(resolution.eventId);
  }
  nextState.scheduledEvents = nextState.scheduledEvents.filter(
    (scheduled) => scheduled.eventId !== resolution.eventId,
  );
  if (outcome.nextEventId) {
    nextState.scheduledEvents.push({
      eventId: outcome.nextEventId,
      dueMonth: month + Math.max(1, outcome.nextEventDelayMonths ?? 1),
      chainId: resolution.chainId ?? resolution.eventId,
    });
  }
  nextState.eventHistory.push(record);
  nextState.history.push({
    id: `event-${month}-${nextState.eventHistory.length}`,
    month,
    type: "event",
    title: resolution.eventTitle,
    description: `${resolution.choiceLabel}：${outcome.title}。${outcome.text}`,
  });

  if (!context.specialEnding) {
    evaluateBandRank(nextState);
  }

  const finalState = context.specialEnding
    ? finishCareer(nextState, "specialStory")
    : nextState;

  return {
    ok: true,
    state: finalState,
    record,
    droppedInspiration: context.droppedInspiration,
  };
}
