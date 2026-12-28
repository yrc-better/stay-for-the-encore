import { getMusicEraById } from "../data/eras";
import { GENRES as GENRE_CATALOG } from "../data/genres";
import {
  INSPIRATIONS,
  type InspirationTemplate,
} from "../data/inspirations";
import {
  RELEASE_COMMENTS,
  type ReleaseCommentTemplate,
} from "../data/releaseComments";
import { evaluateBandRank } from "./bandLadder";
import { equipmentModifier, type CareerMutationResult } from "./career";
import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import {
  MAX_INSPIRATIONS,
  STYLE_MODIFIERS,
  WORK_ROYALTY_CYCLE_MONTHS,
} from "./constants";
import {
  averageMoodModifier,
  clamp,
  energyNumericModifier,
  roundToOneDecimal,
  scalePositiveGrowth,
  shiftMood,
} from "./formulas";
import { nextRandom, randomInteger } from "./rng";
import { selectAbsoluteMonth, selectPlayer } from "./selectors";
import { getMemberTalent, recordGroupChatLine } from "./talents";
import type {
  ActionExecution,
  ActionFeedback,
  ActiveWork,
  DomainFailure,
  EffectRecord,
  GameState,
  Genre,
  InspirationItem,
  InspirationRarity,
  InspirationSource,
  ReleaseComment,
  ReleaseCommentStance,
  ReleaseWorkInput,
  ReleasedWork,
  RngState,
  StartWorkInput,
  WorkReleaseResult,
} from "./types";

export const INSPIRATIONS_BY_ID: Readonly<
  Record<string, InspirationTemplate>
> = Object.fromEntries(INSPIRATIONS.map((item) => [item.id, item]));

const GENRE_LABELS: Readonly<Record<Genre, string>> = Object.fromEntries(
  GENRE_CATALOG.map((item) => [item.id, item.label]),
) as Readonly<Record<Genre, string>>;

const RARITY_ORDER: Readonly<Record<InspirationRarity, number>> = {
  common: 0,
  rare: 1,
  epic: 2,
};

const ALL_COMMENT_STANCES: readonly ReleaseCommentStance[] = [
  "fan",
  "casual",
  "critic",
  "hater",
] as const;

export function sanitizeWorkTitle(rawTitle: string): string {
  return rawTitle.trim().replace(/^《+|》+$/gu, "").trim();
}

export function createStarterInspiration(
  _genre: Genre,
  rng: RngState,
): { item: InspirationItem; rng: RngState } {
  const preferred = INSPIRATIONS.filter(
    (item) =>
      item.rarity === "common" &&
      item.favoredEras.includes("indieLivehouse"),
  );
  const pool =
    preferred.length > 0
      ? preferred
      : INSPIRATIONS.filter((item) => item.rarity === "common");

  const roll = randomInteger(rng, 0, pool.length - 1);
  const template = pool[roll.value];
  return {
    item: {
      instanceId: `insp-0-starter-${template.id}`,
      templateId: template.id,
      name: template.name,
      moodTag: template.moodTag,
      rarity: template.rarity,
      acquiredMonth: 1,
    },
    rng: roll.rng,
  };
}

function rollInspirationRarity(state: GameState): InspirationRarity {
  const rank = state.band.rankLevel;
  const epicChance = rank >= 5 ? 0.16 : rank >= 3 ? 0.12 : 0.08;
  const rareChance = rank >= 5 ? 0.38 : rank >= 3 ? 0.35 : 0.3;
  const roll = nextRandom(state.rng);
  state.rng = roll.rng;
  if (roll.value < epicChance) return "epic";
  if (roll.value < epicChance + rareChance) return "rare";
  return "common";
}

/**
 * Deterministically draws an inspiration matching `(source, rarity)` and adds
 * it to `state.band.inspirations` (respecting MAX_INSPIRATIONS = 8).
 * Mutates cloned `state`.
 */
export function dropInspiration(
  state: GameState,
  source: InspirationSource,
  forcedRarity?: InspirationRarity,
): InspirationItem {
  const rarity = forcedRarity ?? rollInspirationRarity(state);
  const exactPool = INSPIRATIONS.filter(
    (item) => item.rarity === rarity && item.sources.includes(source),
  );
  const fallbackRarityPool = INSPIRATIONS.filter(
    (item) => item.rarity === rarity,
  );
  const pool =
    exactPool.length > 0
      ? exactPool
      : fallbackRarityPool.length > 0
        ? fallbackRarityPool
        : INSPIRATIONS;

  const heldTemplateIds = new Set(
    state.band.inspirations.map((item) => item.templateId),
  );
  const eraId = state.band.currentEraId;
  const era = getMusicEraById(eraId);

  const weights = pool.map((template) => {
    let weight = 1;
    if (template.favoredEras.includes(eraId)) weight *= 2.2;
    if (era.hotMoodTags.includes(template.moodTag)) weight *= 1.45;
    if (heldTemplateIds.has(template.id)) weight *= 0.25;
    return weight;
  });

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const roll = nextRandom(state.rng);
  state.rng = roll.rng;
  let cursor = roll.value * totalWeight;
  let chosen = pool[pool.length - 1];
  for (let index = 0; index < pool.length; index += 1) {
    cursor -= weights[index];
    if (cursor < 0) {
      chosen = pool[index];
      break;
    }
  }

  const currentMonth = selectAbsoluteMonth(state);
  const item: InspirationItem = {
    instanceId: `insp-${currentMonth}-${state.rng.draws}-${chosen.id}`,
    templateId: chosen.id,
    name: chosen.name,
    moodTag: chosen.moodTag,
    rarity: chosen.rarity,
    acquiredMonth: currentMonth,
  };

  if (state.band.inspirations.length >= MAX_INSPIRATIONS) {
    // Evict oldest lowest-rarity item so fresh/higher-rarity inspirations are never blocked
    let evictIndex = 0;
    for (let i = 1; i < state.band.inspirations.length; i += 1) {
      const candidate = state.band.inspirations[i];
      const currentVictim = state.band.inspirations[evictIndex];
      const rarityDiff =
        RARITY_ORDER[candidate.rarity] - RARITY_ORDER[currentVictim.rarity];
      if (
        rarityDiff < 0 ||
        (rarityDiff === 0 &&
          candidate.acquiredMonth < currentVictim.acquiredMonth)
      ) {
        evictIndex = i;
      }
    }
    state.band.inspirations.splice(evictIndex, 1);
  }

  state.band.inspirations.push(item);
  return item;
}

export function discardInspiration(
  state: GameState,
  instanceId: string,
): CareerMutationResult {
  const index = state.band.inspirations.findIndex(
    (item) => item.instanceId === instanceId,
  );
  if (index === -1) {
    return { ok: false, state, error: "找不到对应的灵感词条" };
  }
  const nextState = cloneGameState(state);
  const [removed] = nextState.band.inspirations.splice(index, 1);
  return {
    ok: true,
    state: nextState,
    message: `已整理并舍弃灵感「${removed.name}」。`,
  };
}

function actionFailure(
  state: GameState,
  code: DomainFailure["code"],
  message: string,
): ActionExecution {
  return { ok: false, state, error: { code, message } };
}

function releaseFailure(
  state: GameState,
  code: DomainFailure["code"],
  message: string,
): WorkReleaseResult {
  return { ok: false, state, error: { code, message } };
}

export function albumStepStudioCost(
  state: GameState,
  work: Pick<ActiveWork, "kind" | "stepsCompleted">,
): number {
  if (work.kind === "single") {
    return 0;
  }
  // Album steps 3 and 4 (when stepsCompleted is 2 or 3) require studio recording fees
  if (work.stepsCompleted >= 2) {
    const multiplier = state.activeContract?.productionCostMultiplier ?? 1;
    return Math.round(3_000 * multiplier);
  }
  return 0;
}

export function workReleaseFee(
  state: GameState,
  work: Pick<ActiveWork, "kind">,
): number {
  if (work.kind === "single") {
    return 0;
  }
  const multiplier = state.activeContract?.productionCostMultiplier ?? 1;
  return Math.round(4_000 * multiplier);
}

export function startWork(
  state: GameState,
  input: StartWorkInput,
): ActionExecution {
  if (state.status !== "active") {
    return actionFailure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  if (state.month.activePerformance !== null) {
    return actionFailure(
      state,
      "PERFORMANCE_IN_PROGRESS",
      "当前有进行中的现场演出，请先完成本场演出",
    );
  }
  if (state.activeWork !== null) {
    return actionFailure(
      state,
      "WORK_ALREADY_ACTIVE",
      "当前已有在制作品，请先推进或放弃后再立项新作",
    );
  }
  if (state.month.usedActions.includes("composeWork")) {
    return actionFailure(
      state,
      "ACTION_ALREADY_USED",
      "本月已经进行过写歌/制作行动",
    );
  }
  if (state.month.actionPointsRemaining < 1) {
    return actionFailure(state, "NOT_ENOUGH_ACTION_POINTS", "本月剩余行动点不足");
  }

  const leadWriter = state.members.find(
    (member) => member.id === input.leadWriterMemberId,
  );
  if (!leadWriter) {
    return actionFailure(state, "MEMBER_NOT_FOUND", "找不到指定的主创成员");
  }

  const uniqueInspirationInstanceIds = [...new Set(input.inspirationInstanceIds)];
  if (uniqueInspirationInstanceIds.length > 3) {
    return actionFailure(
      state,
      "INVALID_INSPIRATION",
      "单部作品最多投入 3 条灵感词条",
    );
  }

  const selectedInspirations: InspirationItem[] = [];
  for (const instanceId of uniqueInspirationInstanceIds) {
    const found = state.band.inspirations.find(
      (item) => item.instanceId === instanceId,
    );
    if (!found) {
      return actionFailure(
        state,
        "INVALID_INSPIRATION",
        "所选灵感词条不存在或已被使用",
      );
    }
    selectedInspirations.push(found);
  }

  const featuredSingleIds: string[] = [];
  if (input.kind === "album" && input.featuredSingleIds) {
    const uniqueSingles = [...new Set(input.featuredSingleIds)];
    if (uniqueSingles.length > 2) {
      return actionFailure(
        state,
        "INVALID_COMMAND",
        "专辑最多收录 2 首已发单曲作为主打加成",
      );
    }
    for (const singleId of uniqueSingles) {
      const match = state.releasedWorks.find(
        (work) => work.id === singleId && work.kind === "single",
      );
      if (!match) {
        return actionFailure(
          state,
          "INVALID_COMMAND",
          "收录的主打单曲不存在或不是已发单曲",
        );
      }
      featuredSingleIds.push(singleId);
    }
  }

  const nextState = cloneGameState(state);
  const currentMonth = selectAbsoluteMonth(nextState);
  nextState.month.actionPointsRemaining -= 1;
  nextState.month.usedActions.push("composeWork");

  // Consume selected inspirations from inventory
  const consumedIds = new Set(uniqueInspirationInstanceIds);
  nextState.band.inspirations = nextState.band.inspirations.filter(
    (item) => !consumedIds.has(item.instanceId),
  );

  const effects: EffectRecord[] = [];
  const energyBefore = nextState.band.energy;
  nextState.band.energy = clamp(energyBefore - 8);
  if (nextState.band.energy !== energyBefore) {
    effects.push({
      target: "band",
      label: "energy",
      amount: nextState.band.energy - energyBefore,
      unit: "point",
    });
  }

  const creativityBefore = nextState.band.creativity;
  nextState.band.creativity = clamp(
    creativityBefore + scalePositiveGrowth(creativityBefore, 2),
  );
  if (nextState.band.creativity !== creativityBefore) {
    effects.push({
      target: "band",
      label: "creativity",
      amount: nextState.band.creativity - creativityBefore,
      unit: "point",
    });
  }

  const kindLabel = input.kind === "single" ? "单曲" : "专辑";
  const workNumber =
    nextState.releasedWorks.filter((work) => work.kind === input.kind).length +
    1;
  const cleanedWorkingTitle = input.workingTitle
    ? sanitizeWorkTitle(input.workingTitle)
    : "";
  const workingTitle = cleanedWorkingTitle || `未命名${kindLabel} #${workNumber}`;
  const totalSteps: 2 | 4 = input.kind === "single" ? 2 : 4;

  const activeWork: ActiveWork = {
    id: `work-${input.kind}-${currentMonth}-${nextState.releasedWorks.length + 1}`,
    kind: input.kind,
    workingTitle,
    direction: input.direction,
    leadWriterMemberId: leadWriter.id,
    inspirationIds: selectedInspirations.map((item) => item.templateId),
    inspirationNames: selectedInspirations.map((item) => item.name),
    featuredSingleIds,
    stepsCompleted: 1,
    totalSteps,
    eventQualityDelta: 0,
    startedInMonth: currentMonth,
  };
  nextState.activeWork = activeWork;

  effects.push({
    target: "work",
    label: "steps",
    amount: 1,
    unit: "progress",
  });

  const talent = getMemberTalent(leadWriter);
  const inspText =
    selectedInspirations.length > 0
      ? `投入了${selectedInspirations.map((item) => `「${item.name}」`).join("、")}，`
      : "";
  const message = `${leadWriter.name}（${talent.talentName}）担任主创，${inspText}正式立项${kindLabel}《${workingTitle}》并完成第 1/${totalSteps} 步！`;

  const feedback: ActionFeedback = {
    actionId: "composeWork",
    title: `立项${kindLabel}`,
    actionPointsSpent: 1,
    effects,
    messages: [message],
  };
  nextState.month.feedback.push(feedback);
  nextState.history.push({
    id: `work-start-${currentMonth}-${nextState.history.length}`,
    month: currentMonth,
    type: "work",
    title: `立项${kindLabel}《${workingTitle}》`,
    description: message,
  });

  return { ok: true, state: nextState, feedback };
}

export function advanceWork(state: GameState): ActionExecution {
  if (state.status !== "active") {
    return actionFailure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  if (state.month.activePerformance !== null) {
    return actionFailure(
      state,
      "PERFORMANCE_IN_PROGRESS",
      "当前有进行中的现场演出，请先完成本场演出",
    );
  }
  if (state.activeWork === null) {
    return actionFailure(state, "NO_ACTIVE_WORK", "当前没有正在制作的作品");
  }
  if (state.activeWork.stepsCompleted >= state.activeWork.totalSteps) {
    return actionFailure(
      state,
      "WORK_ALREADY_READY",
      "当前作品已经制作完工，可以直接 0 AP 发行！",
    );
  }
  if (state.month.usedActions.includes("composeWork")) {
    return actionFailure(
      state,
      "ACTION_ALREADY_USED",
      "本月已经进行过写歌/制作行动",
    );
  }
  if (state.month.actionPointsRemaining < 1) {
    return actionFailure(state, "NOT_ENOUGH_ACTION_POINTS", "本月剩余行动点不足");
  }

  const studioCost = albumStepStudioCost(state, state.activeWork);
  if (studioCost > 0 && state.band.funds < studioCost) {
    return actionFailure(
      state,
      "NOT_ENOUGH_FUNDS",
      `推进录音棚制作需要 ¥${studioCost.toLocaleString("zh-CN")}，当前资金不足`,
    );
  }

  const nextState = cloneGameState(state);
  const work = nextState.activeWork!;
  const currentMonth = selectAbsoluteMonth(nextState);

  nextState.month.actionPointsRemaining -= 1;
  nextState.month.usedActions.push("composeWork");
  nextState.month.routineStepsExecuted.push({
    type: "composeWork",
    mode: "advance",
  });

  const effects: EffectRecord[] = [];
  if (studioCost > 0) {
    nextState.band.funds -= studioCost;
    effects.push({
      target: "band",
      label: "funds",
      amount: -studioCost,
      unit: "currency",
    });
  }

  const energyBefore = nextState.band.energy;
  nextState.band.energy = clamp(energyBefore - 10);
  if (nextState.band.energy !== energyBefore) {
    effects.push({
      target: "band",
      label: "energy",
      amount: nextState.band.energy - energyBefore,
      unit: "point",
    });
  }

  work.stepsCompleted += 1;
  effects.push({
    target: "work",
    label: "steps",
    amount: 1,
    unit: "progress",
  });

  const isStudioPhase = work.stepsCompleted >= 3;
  const rawCreativityGain = isStudioPhase ? 1 : 2;
  const rawMusicianshipGain = isStudioPhase ? 2 : 1;

  const creBefore = nextState.band.creativity;
  nextState.band.creativity = clamp(
    creBefore + scalePositiveGrowth(creBefore, rawCreativityGain),
  );
  if (nextState.band.creativity !== creBefore) {
    effects.push({
      target: "band",
      label: "creativity",
      amount: nextState.band.creativity - creBefore,
      unit: "point",
    });
  }

  const musBefore = nextState.band.musicianship;
  nextState.band.musicianship = clamp(
    musBefore + scalePositiveGrowth(musBefore, rawMusicianshipGain),
  );
  if (nextState.band.musicianship !== musBefore) {
    effects.push({
      target: "band",
      label: "musicianship",
      amount: nextState.band.musicianship - musBefore,
      unit: "point",
    });
  }

  const kindLabel = work.kind === "single" ? "单曲" : "专辑";
  const readyNow = work.stepsCompleted >= work.totalSteps;
  const messages = [
    readyNow
      ? `${kindLabel}《${work.workingTitle}》已完成全部 ${work.totalSteps}/${work.totalSteps} 步制作！现在即可 0 AP 发行开盲盒。`
      : `推进${kindLabel}《${work.workingTitle}》至第 ${work.stepsCompleted}/${work.totalSteps} 步${
          studioCost > 0 ? `（棚时费 ¥${studioCost.toLocaleString("zh-CN")}）` : ""
        }。`,
  ];

  const feedback: ActionFeedback = {
    actionId: "composeWork",
    title: `推进${kindLabel}`,
    actionPointsSpent: 1,
    effects,
    messages,
  };
  nextState.month.feedback.push(feedback);

  return { ok: true, state: nextState, feedback };
}

export function abandonWork(state: GameState): CareerMutationResult {
  const activeWork = state.activeWork;
  if (!activeWork) {
    return { ok: false, state, error: "当前没有在制作品" };
  }
  const nextState = cloneGameState(state);
  const kindLabel = activeWork.kind === "single" ? "单曲" : "专辑";
  nextState.activeWork = null;
  nextState.history.push({
    id: `work-abandon-${selectAbsoluteMonth(nextState)}-${nextState.history.length}`,
    month: selectAbsoluteMonth(nextState),
    type: "work",
    title: `放弃在制${kindLabel}`,
    description: `乐队中止了《${activeWork.workingTitle}》的制作，留出精力转向新方向。`,
  });
  return { ok: true, state: nextState, message: `已放弃在制${kindLabel}。` };
}

type CommentTier = "masterpiece" | "solid" | "mixed" | "flop";

export function commentTierForScore(roundedCriticScore: number): CommentTier {
  if (roundedCriticScore >= 8.8) return "masterpiece";
  if (roundedCriticScore >= 7.5) return "solid";
  if (roundedCriticScore >= 5.5) return "mixed";
  return "flop";
}

function interpolateComment(
  templateText: string,
  bandName: string,
  cleanTitle: string,
  genre: Genre,
): string {
  return templateText
    .replaceAll("{band}", bandName)
    .replaceAll("{title}", cleanTitle)
    .replaceAll("{genre}", GENRE_LABELS[genre]);
}

function pickReleaseComments(
  state: GameState,
  work: ActiveWork,
  cleanTitle: string,
  roundedCriticScore: number,
  streams: number,
): ReleaseComment[] {
  const tier = commentTierForScore(roundedCriticScore);
  const eraId = state.band.currentEraId;
  const genre = state.band.genre;
  const usedTemplateIds = new Set<string>();
  const results: ReleaseComment[] = [];

  for (const stance of ALL_COMMENT_STANCES) {
    const eligible = RELEASE_COMMENTS.filter((template) => {
      if (template.tier !== tier || template.stance !== stance) return false;
      if (usedTemplateIds.has(template.id)) return false;
      if (template.workKind && template.workKind !== work.kind) return false;
      if (template.genres && !template.genres.includes(genre)) return false;
      if (template.eras && !template.eras.includes(eraId)) return false;
      return true;
    });

    const pool =
      eligible.length > 0
        ? eligible
        : RELEASE_COMMENTS.filter(
            (template) =>
              template.tier === tier &&
              template.stance === stance &&
              !usedTemplateIds.has(template.id),
          );

    if (pool.length === 0) continue;

    // Weight specific matches (workKind / genre / era) much higher than generic fallback templates
    const weights = pool.map((template: ReleaseCommentTemplate) => {
      let weight = 1;
      if (template.workKind === work.kind) weight *= 2.5;
      if (template.genres?.includes(genre)) weight *= 3.0;
      if (template.eras?.includes(eraId)) weight *= 3.0;
      return weight;
    });

    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    const pickRoll = nextRandom(state.rng);
    state.rng = pickRoll.rng;
    let cursor = pickRoll.value * totalWeight;
    let chosen = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i += 1) {
      cursor -= weights[i];
      if (cursor < 0) {
        chosen = pool[i];
        break;
      }
    }
    usedTemplateIds.add(chosen.id);

    const handleRoll = randomInteger(
      state.rng,
      0,
      chosen.authorHandles.length - 1,
    );
    state.rng = handleRoll.rng;
    const author = chosen.authorHandles[handleRoll.value];

    const likeFactorRoll = randomInteger(state.rng, 70, 140);
    state.rng = likeFactorRoll.rng;
    const stanceMult =
      stance === "fan"
        ? 1.25
        : stance === "critic"
          ? 1.05
          : stance === "casual"
            ? 0.9
            : 0.65;
    const baseLikes = Math.max(
      12,
      Math.round(
        (Math.pow(Math.max(1_000, streams), 0.56) * 0.45 +
          state.band.popularity * 4) *
          stanceMult *
          (likeFactorRoll.value / 100),
      ),
    );

    results.push({
      author,
      stance,
      text: interpolateComment(chosen.text, state.band.name, cleanTitle, genre),
      likes: baseLikes,
    });
  }

  return results.sort((left, right) => right.likes - left.likes);
}

/**
 * Releases a completed active work (0 AP) and computes the full blind-box result:
 * criticScore, chartPeak/chartLabel, 4 listener comments, streams, revenue, royalties.
 */
export function releaseWork(
  state: GameState,
  input: ReleaseWorkInput,
): WorkReleaseResult {
  if (state.status !== "active") {
    return releaseFailure(state, "GAME_ENDED", "乐队生涯已经结束");
  }
  if (state.activeWork === null) {
    return releaseFailure(state, "NO_ACTIVE_WORK", "当前没有可发行的作品");
  }
  if (state.activeWork.stepsCompleted < state.activeWork.totalSteps) {
    return releaseFailure(
      state,
      "WORK_NOT_READY",
      `作品尚未完工（当前 ${state.activeWork.stepsCompleted}/${state.activeWork.totalSteps} 步）`,
    );
  }

  const cleanTitle = sanitizeWorkTitle(input.title);
  const coverId = input.coverId.trim();
  if (!cleanTitle || !coverId) {
    return releaseFailure(
      state,
      "WORK_DETAILS_REQUIRED",
      "发行前请填写正式作品名并选择封面",
    );
  }

  const releaseCost = workReleaseFee(state, state.activeWork);
  if (releaseCost > 0 && state.band.funds < releaseCost) {
    return releaseFailure(
      state,
      "NOT_ENOUGH_FUNDS",
      `专辑母带与发行成本需要 ¥${releaseCost.toLocaleString("zh-CN")}，当前资金不足`,
    );
  }

  const nextState = cloneGameState(state);
  const work = nextState.activeWork!;
  const currentMonth = selectAbsoluteMonth(nextState);
  const era = getMusicEraById(nextState.band.currentEraId);
  const genre = nextState.band.genre;
  const styleMod = STYLE_MODIFIERS[genre];
  const chemistry = summarizeBandChemistryBonuses(nextState.members);
  const leadWriter =
    nextState.members.find((m) => m.id === work.leadWriterMemberId) ??
    selectPlayer(nextState);
  const leadTalent = getMemberTalent(leadWriter);
  const equipBonus = equipmentModifier(nextState, "albumCheckBonus");

  // 1. Core musical ability (0..100)
  const effectiveCreativity = clamp(
    nextState.band.creativity +
      styleMod.albumCreativity +
      chemistry.albumCreativity +
      equipBonus * 0.85,
  );
  const effectiveMusicianship = clamp(
    nextState.band.musicianship +
      styleMod.albumMusicianship +
      chemistry.albumMusicianship +
      equipBonus * 0.85,
  );
  const weightedAbility =
    work.direction === "artistic"
      ? effectiveCreativity * 0.62 + effectiveMusicianship * 0.38
      : work.direction === "technical"
        ? effectiveCreativity * 0.38 + effectiveMusicianship * 0.62
        : effectiveCreativity * 0.5 + effectiveMusicianship * 0.5;

  const baseScore = 3.2 + (weightedAbility / 100) * 3.6;

  // 2. Normalized inspiration synergy (caps gracefully even with 3 epics)
  let rawInspCreativity = 0;
  let rawInspViral = 0;
  let rawInspReputation = 0;

  for (const templateId of work.inspirationIds) {
    const template = INSPIRATIONS_BY_ID[templateId];
    if (!template) continue;
    const directionMatch = template.favoredDirections.includes(work.direction);
    const eraMatch = template.favoredEras.includes(era.id);
    const moodMatch = era.hotMoodTags.includes(template.moodTag);
    const synergyMult =
      1 +
      (directionMatch ? 0.22 : 0) +
      (eraMatch ? 0.18 : 0) +
      (moodMatch ? 0.15 : 0);
    rawInspCreativity += template.bonuses.creativity * synergyMult;
    rawInspViral += template.bonuses.viral * synergyMult;
    rawInspReputation += template.bonuses.reputation * synergyMult;
  }

  const inspQualityBonus = Math.min(
    1.35,
    (rawInspCreativity * 0.036 + rawInspReputation * 0.024) *
      (work.kind === "album" ? 1.05 : 0.92),
  );
  const inspViralBonus = Math.min(26, rawInspViral * 0.8);
  const inspReputationBonus = Math.min(5, Math.round(rawInspReputation * 0.15));

  // 3. Featured singles synergy (albums only, up to 2 singles)
  let featuredScoreBonus = 0;
  let featuredStreamMultiplier = 1;
  if (work.kind === "album") {
    for (const singleId of work.featuredSingleIds) {
      const single = nextState.releasedWorks.find(
        (item) => item.id === singleId && item.kind === "single",
      );
      if (!single) continue;
      featuredScoreBonus += single.criticScore >= 7.8 ? 0.25 : 0.15;
      featuredStreamMultiplier += 0.1;
    }
  }

  // 4. Lead writer talent effects (respect exact units: leadWriterViralBonus is decimal!)
  const scoreFloorTalent = leadTalent.effects.leadWriterScoreFloor ?? 0;
  const repTalent = leadTalent.effects.leadWriterReputationBonus ?? 0;
  const viralTalentDecimal = leadTalent.effects.leadWriterViralBonus ?? 0;
  const talentScoreBonus = scoreFloorTalent * 0.3 + repTalent * 0.04;

  // 5. Era direction & mood keyword fit (Indie Rock centric)
  const eraDirectionMatch = era.hotDirection === work.direction;
  const matchedEraMoodCount = work.inspirationIds.reduce(
    (count, templateId) => {
      const template = INSPIRATIONS_BY_ID[templateId];
      return template && era.hotMoodTags.includes(template.moodTag)
        ? count + 1
        : count;
    },
    0,
  );
  const directionFit = eraDirectionMatch ? 0.25 : 0;
  const eraMoodFit = Math.min(0.24, matchedEraMoodCount * 0.12);
  const aiLegacyDelta =
    era.id === "aiAndLegacy"
      ? work.kind === "single" &&
        work.direction === "commercial" &&
        nextState.band.reputation < 45
        ? -0.55
        : work.kind === "album" && nextState.band.reputation >= 65
          ? 0.3
          : 0
      : 0;

  // 6. Craftsmanship, energy/mood condition, story tag, event delta, RNG variance
  const kindCraftBonus = work.kind === "album" ? 0.2 : 0;
  const hasCoWritingTag = nextState.members.some((member) =>
    member.hiddenTags.includes("共同创作"),
  );
  const coWritingBonus = hasCoWritingTag ? 0.15 : 0;
  const conditionMod =
    (energyNumericModifier(nextState.band.energy) +
      averageMoodModifier(nextState.members)) *
    0.035;
  const varianceRoll = randomInteger(nextState.rng, -5, 5);
  nextState.rng = varianceRoll.rng;
  const variance = varianceRoll.value / 10;

  let rawScore =
    baseScore +
    inspQualityBonus +
    featuredScoreBonus +
    talentScoreBonus +
    directionFit +
    eraMoodFit +
    aiLegacyDelta +
    kindCraftBonus +
    coWritingBonus +
    conditionMod +
    work.eventQualityDelta +
    variance;

  if (scoreFloorTalent > 0) {
    rawScore = Math.max(rawScore, 5.2 + scoreFloorTalent);
  }

  // CRITICAL: round to 1 decimal BEFORE mapping comment tier!
  const criticScore = roundToOneDecimal(clamp(rawScore, 1.0, 10.0));

  // 7. Viral power, chart peak & chart label
  const promotedThisMonth = nextState.month.usedActions.includes("promoteNetwork");
  const chartJitter = randomInteger(nextState.rng, -5, 6);
  nextState.rng = chartJitter.rng;

  const eraWorkViralMultiplier =
    work.kind === "single"
      ? era.marketMultipliers.singleViral
      : era.marketMultipliers.albumSales;
  const aiLowRepViralPenalty =
    era.id === "aiAndLegacy" &&
    work.kind === "single" &&
    nextState.band.reputation < 45
      ? 0.85
      : 1;

  const eraTrendViralMultiplier =
    eraDirectionMatch && matchedEraMoodCount > 0
      ? era.marketMultipliers.favoredDirectionBonus + 0.05
      : eraDirectionMatch || matchedEraMoodCount > 0
        ? era.marketMultipliers.favoredDirectionBonus
        : 1;

  const viralPower =
    (nextState.band.popularity * 0.52 +
      criticScore * 3.9 +
      inspViralBonus +
      (promotedThisMonth ? 8 : 0) +
      nextState.band.reputation *
        0.16 *
        era.marketMultipliers.reputationWeight +
      (work.direction === "commercial" ? 5 : 0) +
      chartJitter.value) *
    eraWorkViralMultiplier *
    (1 + viralTalentDecimal) *
    eraTrendViralMultiplier *
    aiLowRepViralPenalty;

  const chartPeak =
    viralPower < 30
      ? null
      : Math.round(clamp(51 - (viralPower - 30) * 0.72, 1, 50));

  const chartLabel =
    chartPeak === null
      ? "暂未入榜"
      : era.id === "shortVideoBoom" && work.kind === "single"
        ? `全网热歌榜 #${chartPeak}`
        : work.kind === "album" && chartPeak <= 10
          ? `华语畅销专辑榜 #${chartPeak}`
          : work.direction === "commercial" && chartPeak <= 20
            ? `新歌飙升榜 #${chartPeak}`
            : `独立新声榜 #${chartPeak}`;

  // 8. Streams & Revenue
  const baseStreams =
    (4_500 +
      Math.pow(nextState.band.popularity + 6, 1.55) * 260 +
      viralPower * 520) *
    (0.55 + criticScore / 9.2) *
    (work.kind === "album" ? 1.85 : 1.0) *
    featuredStreamMultiplier;
  const streams = Math.max(1_200, Math.round(baseStreams));

  const directionRevenueMult =
    work.direction === "commercial"
      ? styleMod.commercialAlbumGrossMultiplier
      : work.direction === "artistic"
        ? 0.96
        : 1.03;
  const scoreRevenueMult =
    criticScore >= 8.8
      ? 1.55
      : criticScore >= 7.5
        ? 1.25
        : criticScore >= 5.5
          ? 0.95
          : 0.6;

  const baseGross =
    work.kind === "single"
      ? (800 + nextState.band.popularity * 55 + viralPower * 18) *
        scoreRevenueMult *
        era.marketMultipliers.singleViral *
        directionRevenueMult
      : (3_000 + nextState.band.popularity * 240 + viralPower * 65) *
        scoreRevenueMult *
        era.marketMultipliers.albumSales *
        directionRevenueMult *
        featuredStreamMultiplier;

  const grossRevenue = Math.max(500, Math.round(baseGross / 100) * 100);
  const contractShare = nextState.activeContract?.revenueShare ?? 1;
  const bandShareRevenue = Math.round(grossRevenue * contractShare);
  const netRevenue = bandShareRevenue - releaseCost;

  // 9. Listener comments wall (4 distinct stances)
  const comments = pickReleaseComments(
    nextState,
    work,
    cleanTitle,
    criticScore,
    streams,
  );

  // 10. Apply state mutations
  const effects: EffectRecord[] = [];
  nextState.band.funds += netRevenue;
  effects.push({
    target: "band",
    label: "funds",
    amount: netRevenue,
    unit: "currency",
  });

  const basePopGain =
    work.kind === "single"
      ? criticScore >= 8.5
        ? 6
        : criticScore >= 7.0
          ? 4
          : criticScore >= 5.5
            ? 2
            : 1
      : criticScore >= 8.5
        ? 10
        : criticScore >= 7.0
          ? 7
          : criticScore >= 5.5
            ? 4
            : 2;
  const chartPopBonus =
    chartPeak !== null && chartPeak <= 5
      ? 4
      : chartPeak !== null && chartPeak <= 15
        ? 2
        : 0;
  const totalPopGain = Math.round(
    (basePopGain + chartPopBonus) *
      (1 + viralTalentDecimal * 0.5) *
      (era.id === "shortVideoBoom" && work.kind === "single" ? 1.25 : 1),
  );

  const popBefore = nextState.band.popularity;
  const scaledPopGain = scalePositiveGrowth(popBefore, totalPopGain);
  nextState.band.popularity = clamp(popBefore + scaledPopGain);
  if (nextState.band.popularity !== popBefore) {
    effects.push({
      target: "band",
      label: "popularity",
      amount: nextState.band.popularity - popBefore,
      unit: "point",
    });
  }

  const baseRepGain =
    work.kind === "single"
      ? criticScore >= 8.8
        ? 5
        : criticScore >= 7.5
          ? 3
          : criticScore >= 5.5
            ? 1
            : -2
      : criticScore >= 8.8
        ? 8
        : criticScore >= 7.5
          ? 5
          : criticScore >= 5.5
            ? 2
            : -3;
  const repTalentGain = Math.round(repTalent * 0.3);
  const rawRepGain = Math.round(
    (baseRepGain +
      (criticScore >= 6.0 ? inspReputationBonus : 0) +
      repTalentGain) *
      (0.7 + 0.3 * era.marketMultipliers.reputationWeight),
  );
  const scaledRepGain = scalePositiveGrowth(nextState.band.reputation, rawRepGain);

  const repBefore = nextState.band.reputation;
  nextState.band.reputation = clamp(repBefore + scaledRepGain);
  if (nextState.band.reputation !== repBefore) {
    effects.push({
      target: "band",
      label: "reputation",
      amount: nextState.band.reputation - repBefore,
      unit: "point",
    });
  }

  let groupChat = null;
  if (criticScore >= 7.5) {
    const bondGain = work.kind === "album" ? 4 : 2;
    for (const member of nextState.members) {
      member.bond = clamp(member.bond + bondGain);
      member.mood = shiftMood(member.mood, 1);
    }
    effects.push({
      target: "all",
      label: "bond",
      amount: bondGain,
      unit: "point",
    });
    groupChat = recordGroupChatLine(nextState, "releaseHit", {
      preferredMemberId: leadWriter.id,
    });
  } else if (criticScore < 5.5) {
    for (const member of nextState.members) {
      member.bond = clamp(member.bond - 2);
    }
    effects.push({
      target: "all",
      label: "bond",
      amount: -2,
      unit: "point",
    });
  }

  const royaltyMonthsRemaining = WORK_ROYALTY_CYCLE_MONTHS[work.kind][genre];
  const releasedWork: ReleasedWork = {
    id: work.id,
    kind: work.kind,
    title: cleanTitle,
    coverId,
    direction: work.direction,
    leadWriterMemberId: work.leadWriterMemberId,
    inspirationIds: [...work.inspirationIds],
    inspirationNames: [...work.inspirationNames],
    featuredSingleIds: [...work.featuredSingleIds],
    releasedInMonth: currentMonth,
    eraId: era.id,
    criticScore,
    chartPeak,
    chartLabel,
    comments,
    streams,
    grossRevenue,
    netRevenue,
    royaltyMonthsRemaining,
    totalRoyalties: 0,
    awardWon: null,
  };

  nextState.releasedWorks.push(releasedWork);
  nextState.activeWork = null;
  nextState.pendingReleaseWorkId = releasedWork.id;
  nextState.month.hadPublicActivity = true;

  if (work.kind === "album" && nextState.activeContract) {
    nextState.activeContract.albumsDelivered += 1;
  }

  const kindLabel = work.kind === "single" ? "单曲" : "专辑";
  const summaryMessage = `${kindLabel}《${cleanTitle}》正式上线！乐评 ${criticScore.toFixed(1)} 分（${chartLabel}），净收益 ${
    netRevenue >= 0 ? "+" : "-"
  }¥${Math.abs(netRevenue).toLocaleString("zh-CN")}。`;

  const feedback: ActionFeedback = {
    actionId: "composeWork",
    title: `发行${kindLabel}`,
    actionPointsSpent: 0,
    effects,
    messages: [summaryMessage],
    groupChat,
  };
  nextState.month.feedback.push(feedback);
  nextState.history.push({
    id: `work-release-${currentMonth}-${releasedWork.id}`,
    month: currentMonth,
    type: criticScore >= 8.8 ? "milestone" : "work",
    title: `发行${kindLabel}《${cleanTitle}》 · ${criticScore.toFixed(1)} 分`,
    description: `${chartLabel}，首月播放 ${streams.toLocaleString("zh-CN")} 次，净收益 ¥${netRevenue.toLocaleString("zh-CN")}。`,
  });

  evaluateBandRank(nextState);

  return {
    ok: true,
    state: nextState,
    work: releasedWork,
    feedback,
  };
}
