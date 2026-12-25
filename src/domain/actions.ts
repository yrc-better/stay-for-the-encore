import {
  ACTION_EXTRA_FUNDS_CHANGE,
  ACTION_POINT_COSTS,
  ALBUM_ROYALTY_CYCLE_MONTHS,
  DEFAULT_PERFORMANCE_FEE,
  DEFAULT_PERFORMANCE_POPULARITY,
  SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY,
  STATUS_EXTRA_SHIFT,
  STYLE_MODIFIERS,
  VENUE_DIFFICULTY,
  operatingCostForVenueLevel,
} from "./constants";
import {
  createSocialBonusCommercialOffer,
  createSocialBonusInvitation,
  equipmentModifier,
} from "./career";
import { summarizeBandChemistryBonuses } from "./chemistry";
import { cloneGameState } from "./clone";
import {
  averageStatusModifier,
  clamp,
  clampAlbumQuality,
  performanceRatingFromDifference,
  performanceRatingLabel,
  qualityFromCreativity,
  roundToOneDecimal,
  shiftStatus,
} from "./formulas";
import { nextRandom, randomInteger } from "./rng";
import {
  selectAbsoluteMonth,
  selectBandAttributes,
  selectPlayer,
} from "./selectors";
import {
  MEMBER_STATUSES,
  type ActionCommand,
  type ActionExecution,
  type ActionExtraKind,
  type ActionExtraResult,
  type ActionFeedback,
  type ActionId,
  type AlbumDirection,
  type AlbumState,
  type DomainFailure,
  type EffectRecord,
  type GameState,
  type Genre,
  type Member,
  type MemberStatKey,
  type PerformancePlan,
  type PerformanceRating,
  type ReleasedAlbum,
} from "./types";

const ACTION_TITLES: Readonly<Record<ActionId, string>> = {
  personalTraining: "个人训练",
  social: "社交",
  partTime: "兼职",
  rest: "休息",
  bandTraining: "成员训练",
  rehearsal: "乐队排练",
  albumProduction: "制作专辑",
  performance: "演出",
  promotion: "宣传",
  teamBuilding: "团建",
};

const EXTRA_FUNDS_LABEL = `¥${ACTION_EXTRA_FUNDS_CHANGE.toLocaleString(
  "zh-CN",
)}`;

const ACTION_EXTRA_STORIES: Readonly<
  Record<ActionId, Readonly<Record<ActionExtraKind, string>>>
> = {
  personalTraining: {
    positive: "手感彻底打开，这次训练额外收获了 1 点能力突破。",
    negative: "练习过度让手指发酸，主角状态额外下降一级。",
    narrative:
      "反复弹错的那一小节终于顺了，主角把新的指法记在了谱页边角。",
    none: "节拍器从头响到尾，训练没有惊喜，也没有偏离计划。",
  },
  social: {
    positive: "一次真诚的深聊让你被拉进了核心演出群，人脉额外 +6。",
    negative: "散场时抢着买了单，公共账户多支出 ¥400，但人情留了下来。",
    narrative:
      "散场后的一次长谈没有带来合作，却让主角听见了另一种做音乐的理由。",
    none: "名片和联系方式收进了口袋，新的关系还需要时间发酵。",
  },
  partTime: {
    positive: "班次表现出色，雇主爽快追加了 ¥1,200 奖金。",
    negative:
      "兼职收尾比预想更辛苦，主角状态额外下降一级，但收入完整到账。",
    narrative:
      "下班路上，主角在手机里哼下一段旋律，疲惫里也留下了一点创作的火花。",
    none: "班次平稳结束，工资到账，主角赶上了回排练室的末班车。",
  },
  rest: {
    positive: "难得放空的一天反而冒出几段副歌动机，专辑灵感 +2。",
    negative: "顺手处理了几桩生活琐事花了 ¥300，好在休息时间依然保住了。",
    narrative:
      "没有排练和会议的一天里，主角重新听完了那张影响自己最深的专辑。",
    none: "手机被调成静音，主角安稳睡了一觉，也暂时不去想下一场演出。",
  },
  bandTraining: {
    positive: "针对练习撞出了灵感，队友在这项能力上额外提升 1 点。",
    negative: "高强度加练消耗偏大，队友状态额外下降一级。",
    narrative:
      "队友在一次次重复里找到了自己的发力方式，结束后主动要求再来一遍。",
    none: "训练表上的项目逐项完成，队友把今天的问题记进了自己的笔记。",
  },
  rehearsal: {
    positive: "合奏中撞出绝佳律动，专辑灵感 +2，团队临时团魂 +2。",
    negative: "几处编排意见没能统一，排练室气氛紧绷，乐队摩擦上升。",
    narrative:
      "最后一次合奏结束后，没有人立刻说话，大家都听见了歌曲终于成形的瞬间。",
    none: "从第一首到最后一首，整套曲目完整走了一遍，问题也被逐一记下。",
  },
  albumProduction: {
    positive: "状态出奇顺手，本轮专辑进度额外推进 5%。",
    negative: "部分音轨需要补录重混，额外支出了录音棚损耗费。",
    narrative:
      "一段原本准备删掉的声音被留了下来，它让这张专辑第一次有了自己的呼吸。",
    none: "工程文件按版本存好，今天推进的每一轨都留在了专辑里。",
  },
  performance: {
    positive: "散场后观众排起队买周边，额外进账 ¥1,000，乐队士气大涨。",
    negative: "拆台装车时折损了线材与耗材，额外支出维护费。",
    narrative:
      "最后一个和弦落下时，台下有个陌生人准确唱出了副歌，几个人在后台记了很久。",
    none: "灯光熄灭，设备装车，这场演出按照既定流程平稳收尾。",
  },
  promotion: {
    positive: "一条排练花絮意外被转发破圈，乐队基础人气额外 +1。",
    negative: "评论区冒出不少尖锐质疑，虽然热度没掉，但乐队气氛略受影响。",
    narrative:
      "一条不起眼的留言认真写下了听歌感受，成员们在群里来回看了好几遍。",
    none: "内容按时发出，数据缓慢上涨，新的听众正在一点点靠近。",
  },
  teamBuilding: {
    positive: "夜宵摊上的长谈彻底化解了心结，既有摩擦清零，全员归属感额外 +1。",
    negative: "大家兴致太高多点了几轮夜宵，团建预算略超 ¥400。",
    narrative:
      "没有人谈工作，直到散场前才有人轻声说，这支乐队已经越来越像一个共同生活。",
    none: "大家难得把排练表放到一边，轻松度过了没有任务的一晚。",
  },
};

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

function actionPointCost(command: ActionCommand): number {
  if (command.type === "albumProduction" && command.mode === "concentrated") {
    return 2;
  }

  if (command.type === "performance") {
    return command.plan?.actionPointCost ?? ACTION_POINT_COSTS.performance;
  }

  return ACTION_POINT_COSTS[command.type];
}

function requiredFunds(state: GameState, command: ActionCommand): number {
  switch (command.type) {
    case "promotion":
    case "teamBuilding":
      return 1_000;
    case "albumProduction": {
      const multiplier = state.activeContract?.productionCostMultiplier ?? 1;
      if (command.mode === "release") {
        return Math.round(5_000 * multiplier);
      }

      if ((state.activeAlbum?.progress ?? 0) >= 70) {
        const base = command.mode === "concentrated" ? 6_000 : 3_000;
        return Math.round(base * multiplier);
      }

      return 0;
    }
    case "performance":
      return command.plan?.upfrontCost ?? 0;
    default:
      return 0;
  }
}

function resolveRelevantMembers(
  state: GameState,
  command: ActionCommand,
): Member[] {
  if (
    command.type === "personalTraining" ||
    command.type === "social" ||
    command.type === "partTime" ||
    command.type === "rest"
  ) {
    return [selectPlayer(state)];
  }

  if (command.type === "bandTraining") {
    const target = state.members.find(
      (member) => member.id === command.memberId,
    );
    return target ? [target] : state.members;
  }

  return state.members;
}

export function rollActionExtra(
  state: GameState,
  command: ActionCommand,
  relevantMembers: readonly Member[],
): ActionExtraResult {
  const averageShift =
    relevantMembers.length === 0
      ? 0
      : relevantMembers.reduce(
          (sum, member) => sum + STATUS_EXTRA_SHIFT[member.status],
          0,
        ) / relevantMembers.length;
  const punkNegativeShift = state.band.genre === "punk" ? 5 : 0;
  const balancedRelief =
    summarizeBandChemistryBonuses(state.members).statusRecoveryBonus > 0
      ? 5
      : 0;
  const trainingBonus =
    command.type === "personalTraining" && command.stat === "professional"
      ? equipmentModifier(state, "trainingCheckBonus") * 0.5
      : 0;
  const positiveProbability = clamp(
    25 + averageShift + trainingBonus,
    0,
    100,
  );
  const negativeProbability = clamp(
    15 - averageShift + punkNegativeShift - balancedRelief,
    0,
    100,
  );
  const narrativeProbability = 15;
  const result = nextRandom(state.rng);
  const roll = result.value * 100;
  state.rng = result.rng;

  let kind: ActionExtraKind;
  if (roll < positiveProbability) {
    kind = "positive";
  } else if (roll < positiveProbability + negativeProbability) {
    kind = "negative";
  } else if (
    roll <
    positiveProbability + negativeProbability + narrativeProbability
  ) {
    kind = "narrative";
  } else {
    kind = "none";
  }

  return {
    kind,
    roll: Math.round(roll * 100) / 100,
    message: ACTION_EXTRA_STORIES[command.type][kind],
  };
}

export function addStat(
  member: Member,
  stat: MemberStatKey,
  amount: number,
  effects: EffectRecord[],
): void {
  const before = member.stats[stat];
  member.stats[stat] = clamp(before + amount);
  const actual = member.stats[stat] - before;
  if (actual !== 0) {
    effects.push({
      target: member.id,
      label: stat,
      amount: actual,
      unit: "point",
    });
  }
}

export function changeStatus(
  member: Member,
  recoveryLevels: number,
  effects: EffectRecord[],
): void {
  const before = member.status;
  member.status = shiftStatus(member.status, recoveryLevels);
  if (member.status !== before) {
    const actualLevels =
      MEMBER_STATUSES.indexOf(before) - MEMBER_STATUSES.indexOf(member.status);
    effects.push({
      target: member.id,
      label: "status",
      amount: actualLevels,
      unit: "level",
    });
  }
}

export function addFunds(
  state: GameState,
  amount: number,
  effects: EffectRecord[],
): void {
  state.band.funds += amount;
  effects.push({
    target: "band",
    label: "funds",
    amount,
    unit: "currency",
  });
}

export function addBasePopularity(
  state: GameState,
  amount: number,
  effects: EffectRecord[],
): void {
  const before = state.band.basePopularity;
  state.band.basePopularity = clamp(before + amount);
  const actual = state.band.basePopularity - before;
  if (actual !== 0) {
    effects.push({
      target: "band",
      label: "basePopularity",
      amount: actual,
      unit: "point",
    });
  }
}

function addSocialContacts(
  state: GameState,
  amount: number,
  effects: EffectRecord[],
): void {
  const before = state.band.socialContacts;
  state.band.socialContacts = clamp(before + amount, 0, 100);
  const actual = state.band.socialContacts - before;
  if (actual !== 0) {
    effects.push({
      target: "band",
      label: "socialContacts",
      amount: actual,
      unit: "point",
    });
  }
}

function addAlbumInspiration(
  state: GameState,
  amount: number,
  effects: EffectRecord[],
): void {
  const before = state.band.albumInspirationBonus;
  state.band.albumInspirationBonus = clamp(before + amount, 0, 12);
  const actual = state.band.albumInspirationBonus - before;
  if (actual !== 0) {
    effects.push({
      target: "band",
      label: "albumInspirationBonus",
      amount: actual,
      unit: "point",
    });
  }
}

export function addTemporaryTeamBonus(
  state: GameState,
  amount: number,
  effects: EffectRecord[],
): void {
  const before = state.band.temporaryTeamBonus;
  state.band.temporaryTeamBonus = clamp(before + amount, 0, 20);
  const actual = state.band.temporaryTeamBonus - before;
  if (actual !== 0) {
    effects.push({
      target: "band",
      label: "temporaryTeamBonus",
      amount: actual,
      unit: "point",
    });
  }
}

function addConflictPenalty(
  state: GameState,
  rawAmount: number,
  effects: EffectRecord[],
): void {
  const reduction =
    rawAmount > 0
      ? summarizeBandChemistryBonuses(state.members).conflictReduction
      : 0;
  const adjusted =
    rawAmount > 0
      ? Math.max(1, Math.round(rawAmount * (1 - reduction)))
      : rawAmount;
  const before = state.band.conflictPenalty;
  state.band.conflictPenalty = clamp(before + adjusted, 0, 30);
  const actual = state.band.conflictPenalty - before;
  if (actual !== 0) {
    effects.push({
      target: "band",
      label: "conflictPenalty",
      amount: actual,
      unit: "point",
    });
  }
}

export function applyActionExtraEffect(
  state: GameState,
  command: ActionCommand,
  extra: ActionExtraResult,
  effects: EffectRecord[],
  messages: string[] = [],
): void {
  if (extra.kind === "none" || extra.kind === "narrative") {
    return;
  }

  switch (command.type) {
    case "personalTraining": {
      const player = selectPlayer(state);
      if (extra.kind === "positive") {
        addStat(player, command.stat, 1, effects);
      } else {
        const before = player.status;
        changeStatus(player, -1, effects);
        if (player.status === before) {
          addFunds(state, -300, effects);
          extra.message =
            "主角已经练到极限，换掉绷断的琴弦和损耗配件额外花了 ¥300。";
        }
      }
      return;
    }

    case "bandTraining": {
      const member = state.members.find(
        (item) => item.id === command.memberId,
      );
      if (!member) return;
      if (extra.kind === "positive") {
        addStat(member, command.stat, 1, effects);
      } else {
        const equipProtection =
          equipmentModifier(state, "trainingCheckBonus") >= 4;
        if (equipProtection) {
          addFunds(state, -200, effects);
          extra.message =
            "加练强度偏高，靠高档设备保住了队友状态，仅多花了 ¥200 耗材费。";
          return;
        }
        const before = member.status;
        changeStatus(member, -1, effects);
        if (member.status === before) {
          addFunds(state, -300, effects);
          extra.message =
            "队友已经疲惫见底，临时更换耗材与补给多花了 ¥300。";
        }
      }
      return;
    }

    case "rehearsal": {
      if (extra.kind === "positive") {
        const beforeInspiration = state.band.albumInspirationBonus;
        addAlbumInspiration(state, 2, effects);
        if (state.band.albumInspirationBonus === beforeInspiration) {
          addTemporaryTeamBonus(state, 3, effects);
          extra.message =
            "整套曲目合奏如行云流水，团队临时团魂额外 +3。";
        } else {
          addTemporaryTeamBonus(state, 2, effects);
        }
      } else {
        addConflictPenalty(state, 2, effects);
      }
      return;
    }

    case "albumProduction": {
      if (extra.kind === "positive") {
        if (
          command.mode !== "release" &&
          state.activeAlbum &&
          state.activeAlbum.progress < 100
        ) {
          const prevProgress = state.activeAlbum.progress;
          state.activeAlbum.progress = clamp(prevProgress + 5, 0, 100);
          effects.push({
            target: state.activeAlbum.id,
            label: "albumProgress",
            amount: state.activeAlbum.progress - prevProgress,
            unit: "progress",
          });
          resolveAlbumCheckpoints(state, prevProgress, effects, messages);
        } else {
          state.members.forEach((member) =>
            addStat(member, "creativity", 1, effects),
          );
          extra.message = "母带与细节打磨超出预期，全员创作额外 +1。";
        }
      } else {
        const tierCost = operatingCostForVenueLevel(
          state.band.unlockedVenueLevel,
        ).cost;
        const reworkFee = clamp(Math.round(tierCost * 0.4), 400, 3_000);
        addFunds(state, -reworkFee, effects);
        extra.message = `部分音轨需要补录重混，额外支出录音棚损耗费 ¥${reworkFee.toLocaleString(
          "zh-CN",
        )}。`;
      }
      return;
    }

    case "promotion": {
      if (extra.kind === "positive") {
        addBasePopularity(state, 1, effects);
      } else {
        addConflictPenalty(state, 1, effects);
      }
      return;
    }

    case "teamBuilding": {
      if (extra.kind === "positive") {
        if (state.band.conflictPenalty > 0) {
          addConflictPenalty(state, -state.band.conflictPenalty, effects);
        }
        state.members.forEach((member) =>
          addStat(member, "belonging", 1, effects),
        );
      } else {
        addFunds(state, -400, effects);
      }
      return;
    }

    case "partTime": {
      if (extra.kind === "positive") {
        const coin = nextRandom(state.rng);
        state.rng = coin.rng;
        if (coin.value < 0.5) {
          addFunds(state, 1_200, effects);
          extra.message = "班次表现出色，雇主爽快追加了 ¥1,200 奖金。";
        } else {
          addSocialContacts(state, 5, effects);
          extra.message =
            "兼职时意外结识了同城场地方熟人，乐队人脉额外 +5。";
        }
      } else {
        const player = selectPlayer(state);
        const statusBefore = player.status;
        changeStatus(player, -1, effects);
        if (player.status !== statusBefore) {
          extra.message =
            "兼职收尾比预想更辛苦，主角状态额外下降一级，但收入完整到账。";
          return;
        }
        addFunds(state, -ACTION_EXTRA_FUNDS_CHANGE, effects);
        extra.message = `主角已经累到极限，兼职收尾时只好从收入里拿出 ${EXTRA_FUNDS_LABEL} 处理恢复和补给。`;
      }
      return;
    }

    case "social": {
      if (extra.kind === "positive") {
        addSocialContacts(state, 6, effects);
      } else {
        addFunds(state, -400, effects);
      }
      return;
    }

    case "rest": {
      if (extra.kind === "positive") {
        addAlbumInspiration(state, 2, effects);
      } else {
        addFunds(state, -300, effects);
      }
      return;
    }

    case "performance": {
      if (extra.kind === "positive") {
        addFunds(state, 1_000, effects);
        addTemporaryTeamBonus(state, 2, effects);
      } else {
        const venueLevel = command.plan?.venueLevel ?? 1;
        const maintenanceFee = venueLevel * 400;
        addFunds(state, -maintenanceFee, effects);
        extra.message = `拆台装车时折损了线材与耗材，额外支出维护费 ¥${maintenanceFee.toLocaleString(
          "zh-CN",
        )}。`;
      }
      return;
    }
  }
}

function createAlbumDraft(
  state: GameState,
  title?: string,
  direction: AlbumDirection = "artistic",
): AlbumState {
  const absoluteMonth = selectAbsoluteMonth(state);
  return {
    id: `album-${state.id}-${absoluteMonth}-${state.releasedAlbums.length + 1}`,
    workingTitle: title?.trim() || "未命名专辑",
    coverId: null,
    startedInMonth: absoluteMonth,
    progress: 0,
    quality: null,
    direction,
    eventQualityDelta: 0,
    creationCheckpointResolved: false,
    arrangementCheckpointResolved: false,
    recordingCheckpointResolved: false,
  };
}

function resolveAlbumCheckpoints(
  state: GameState,
  previousProgress: number,
  effects: EffectRecord[],
  messages: string[],
): void {
  const album = state.activeAlbum;
  if (!album) {
    return;
  }

  const chemistry = summarizeBandChemistryBonuses(state.members);
  const hasCoCreationTag = state.members.some((member) =>
    member.hiddenTags.includes("共同创作"),
  );

  if (
    previousProgress < 40 &&
    album.progress >= 40 &&
    !album.creationCheckpointResolved
  ) {
    const attributes = selectBandAttributes(state);
    const directionBonus =
      album.direction === "artistic"
        ? 4
        : album.direction === "commercial"
          ? 1 + (attributes.stagecraft >= 60 ? 2 : 0)
          : 1;
    const inspirationConsumed = state.band.albumInspirationBonus;
    const effectiveCreativity =
      attributes.creativity +
      STYLE_MODIFIERS[state.band.genre].albumCreativity +
      chemistry.albumCreativity +
      equipmentModifier(state, "albumCheckBonus") * 0.5 +
      directionBonus +
      inspirationConsumed +
      (hasCoCreationTag ? 2 : 0);

    album.quality = clampAlbumQuality(
      qualityFromCreativity(effectiveCreativity) + album.eventQualityDelta,
    );
    album.creationCheckpointResolved = true;
    if (inspirationConsumed > 0) {
      state.band.albumInspirationBonus = 0;
      messages.push(`之前积累的 ${inspirationConsumed} 点灵感顺利融入了词曲创作。`);
    }
    state.members.forEach((member) => addStat(member, "creativity", 1, effects));
    messages.push(`专辑创作成型，当前质量为 ${album.quality} 星。`);
  }

  if (
    previousProgress < 70 &&
    album.progress >= 70 &&
    !album.arrangementCheckpointResolved
  ) {
    const attributes = selectBandAttributes(state);
    const directionBonus = album.direction === "technical" ? 4 : 0;
    const effectiveMusicianship =
      attributes.musicianship +
      STYLE_MODIFIERS[state.band.genre].albumMusicianship +
      chemistry.albumMusicianship +
      equipmentModifier(state, "albumCheckBonus") * 0.5 +
      directionBonus;
    if (effectiveMusicianship >= attributes.creativity - 10) {
      const technicalBreakthrough =
        album.direction === "technical" && effectiveMusicianship >= 80;
      const gain = technicalBreakthrough ? 1 : 0.5;
      album.quality = clampAlbumQuality((album.quality ?? 0.5) + gain);
      messages.push(
        technicalBreakthrough
          ? "高精密技术编曲达到标杆水准，专辑质量大幅提高 1.0 星。"
          : "乐队顺利驾驭了编曲，专辑质量提高 0.5 星。",
      );
    } else {
      messages.push("编曲已经完成，但演奏能力暂时没有带来额外质量提升。");
    }
    album.arrangementCheckpointResolved = true;
    state.members.forEach((member) =>
      addStat(member, "professional", 1, effects),
    );
  }

  if (
    previousProgress < 100 &&
    album.progress >= 100 &&
    !album.recordingCheckpointResolved
  ) {
    const attributes = selectBandAttributes(state);
    const membersReady = state.members.every(
      (member) => member.status !== "tired" && member.status !== "awful",
    );
    const commercialStageCarry =
      album.direction === "commercial" &&
      attributes.stagecraft >= 65 &&
      attributes.popularity >= 25 &&
      state.members.every((member) => member.status !== "awful");
    if ((attributes.teamSpirit >= 60 && membersReady) || commercialStageCarry) {
      album.quality = clampAlbumQuality((album.quality ?? 0.5) + 0.5);
      messages.push("录音状态与团队配合都很理想，专辑质量提高 0.5 星。");
    } else {
      messages.push("录音完成了，但团队状态没有带来额外质量提升。");
    }
    album.recordingCheckpointResolved = true;
    state.members.forEach((member) =>
      addStat(member, "professional", 1, effects),
    );
  }
}

function releaseBracket(popularity: number): {
  listeners: number;
  revenue: number;
} {
  if (popularity < 10) return { listeners: 1_000, revenue: 3_000 };
  if (popularity < 30) return { listeners: 10_000, revenue: 10_000 };
  if (popularity < 60) return { listeners: 100_000, revenue: 30_000 };
  if (popularity < 85) return { listeners: 1_000_000, revenue: 80_000 };
  return { listeners: 5_000_000, revenue: 200_000 };
}

function albumQualityOutcome(quality: number): {
  multiplier: number;
  popularity: number;
} {
  if (quality <= 1) return { multiplier: 0.4, popularity: 0 };
  if (quality <= 2) return { multiplier: 0.7, popularity: 1 };
  if (quality <= 3) return { multiplier: 1, popularity: 3 };
  if (quality <= 4) return { multiplier: 1.5, popularity: 6 };
  if (quality === 4.5) return { multiplier: 2.2, popularity: 10 };
  return { multiplier: 3, popularity: 15 };
}

export function generateAlbumCriticReview(
  state: GameState,
  title: string,
  quality: number,
  direction: AlbumDirection,
): { criticScore: number; criticBlurb: string } {
  const genre = state.band.genre;
  const attributes = selectBandAttributes(state);
  let score = quality * 1.7 + 0.7;

  if (direction === "artistic") {
    score += 0.5 + (genre === "indie" ? 0.3 : 0);
  } else if (direction === "technical") {
    score += 0.3 + (attributes.musicianship >= 70 ? 0.3 : 0) + (genre === "metal" ? 0.3 : 0);
  } else {
    score += 0.2 + (genre === "pop" ? 0.2 : 0);
  }

  const variance = randomInteger(state.rng, -4, 4);
  state.rng = variance.rng;
  const criticScore = roundToOneDecimal(
    clamp(score + variance.value / 10, 1.0, 10.0),
  );

  const genreLabel: Record<Genre, string> = {
    pop: "流行旋律",
    indie: "独立摇滚",
    punk: "朋克脉冲",
    metal: "金属声墙",
  };
  const directionFlavor: Record<AlbumDirection, string> = {
    commercial: "副歌记忆点与传播节奏拿捏精准",
    artistic: "完整概念与私人叙事令人回味良久",
    technical: "编曲密度与器乐咬合堪称硬核教科书",
  };

  let criticBlurb: string;
  if (criticScore >= 8.8) {
    criticBlurb = `年度必听之作。《${title}》将${genreLabel[genre]}推向新高度，${directionFlavor[direction]}，注定被反复重听。`;
  } else if (criticScore >= 7.5) {
    criticBlurb = `极具辨识度的一张唱片。《${title}》展现成熟气象，${directionFlavor[direction]}，值得放进长期歌单。`;
  } else if (criticScore >= 6.0) {
    criticBlurb = `扎实诚恳的阶段答卷。《${title}》在${genreLabel[genre]}框架下稳扎稳打，${directionFlavor[direction]}。`;
  } else {
    criticBlurb = `略显青涩的探索尝试。《${title}》虽然保留了排练室的真实粗粝，但整体完成度仍有打磨空间。`;
  }

  return { criticScore, criticBlurb };
}

function releaseAlbum(
  state: GameState,
  command: Extract<ActionCommand, { type: "albumProduction" }>,
  effects: EffectRecord[],
  messages: string[],
): DomainFailure | null {
  const album = state.activeAlbum;
  if (!album) {
    return { code: "NO_ACTIVE_ALBUM", message: "目前没有正在制作的专辑" };
  }
  if (album.progress < 100 || album.quality === null) {
    return { code: "ALBUM_NOT_READY", message: "专辑尚未完成，不能发行" };
  }
  if (!command.title?.trim() || !command.coverId) {
    return {
      code: "ALBUM_DETAILS_REQUIRED",
      message: "发行前需要确认专辑名称和封面",
    };
  }

  const qualityOutcome = albumQualityOutcome(album.quality);
  const popularity = selectBandAttributes(state).popularity;
  const bracket = releaseBracket(popularity);
  const promotedThisMonth = state.month.usedActions.includes("promotion");
  const promotionMultiplier = promotedThisMonth ? 1.25 : 1;
  const directionListenerMultiplier =
    album.direction === "commercial"
      ? 1.2
      : album.direction === "technical"
        ? 1.05
        : 1;
  const directionGrossMultiplier =
    album.direction === "commercial"
      ? 1.15 * STYLE_MODIFIERS[state.band.genre].commercialAlbumGrossMultiplier
      : album.direction === "artistic"
        ? 0.95
        : 1;

  const listeners = Math.round(
    bracket.listeners *
      qualityOutcome.multiplier *
      promotionMultiplier *
      directionListenerMultiplier,
  );
  const grossRevenue = Math.round(
    bracket.revenue *
      qualityOutcome.multiplier *
      promotionMultiplier *
      directionGrossMultiplier,
  );
  const contract = state.activeContract;
  const releaseCost = Math.round(
    5_000 * (contract?.productionCostMultiplier ?? 1),
  );
  const bandRevenue = Math.round(
    grossRevenue * (contract?.revenueShare ?? 1),
  );
  const netRevenue = bandRevenue - releaseCost;

  const title = command.title.trim();
  const { criticScore, criticBlurb } = generateAlbumCriticReview(
    state,
    title,
    album.quality,
    album.direction,
  );
  const royaltyCycle = ALBUM_ROYALTY_CYCLE_MONTHS[state.band.genre];

  addFunds(state, netRevenue, effects);
  addBasePopularity(
    state,
    qualityOutcome.popularity +
      (promotedThisMonth ? 1 : 0) +
      (album.direction === "commercial" && album.quality >= 3 ? 1 : 0),
    effects,
  );
  state.month.hadPublicActivity = true;

  const released: ReleasedAlbum = {
    id: album.id,
    title,
    coverId: command.coverId,
    quality: album.quality,
    releasedInMonth: selectAbsoluteMonth(state),
    listeners,
    grossRevenue,
    netRevenue,
    direction: album.direction,
    criticScore,
    criticBlurb,
    royaltyMonthsRemaining: royaltyCycle,
    totalRoyalties: 0,
  };
  state.releasedAlbums.push(released);
  if (contract) {
    contract.albumsDelivered += 1;
    if (contract.albumsDelivered >= contract.albumsRequired) {
      state.history.push({
        id: `contract-complete-${released.id}`,
        month: selectAbsoluteMonth(state),
        type: "contract",
        title: `完成${contract.title}`,
        description: "乐队按期交付了约定专辑，合约正式结束并恢复独立发行。",
      });
      state.activeContract = null;
    }
  }
  state.activeAlbum = null;
  state.history.push({
    id: `release-${released.id}`,
    month: selectAbsoluteMonth(state),
    type: "album",
    title: `发行《${released.title}》`,
    description: `${released.quality} 星 · 媒体 ${criticScore.toFixed(1)}/10，首发收听约 ${released.listeners.toLocaleString(
      "zh-CN",
    )}，净收益 ¥${released.netRevenue.toLocaleString("zh-CN")}，开启 ${royaltyCycle} 个月长尾版税。`,
  });
  messages.push(
    `《${released.title}》正式发行，媒体评分 ${criticScore.toFixed(1)}/10，获得约 ${listeners.toLocaleString(
      "zh-CN",
    )} 次首发收听。`,
  );

  return null;
}

export function estimatePerformanceRisk(
  state: GameState,
  plan: PerformancePlan,
): {
  difference: number;
  label: "稳妥" | "有风险" | "很难";
} {
  const attributes = selectBandAttributes(state);
  const chemistry = summarizeBandChemistryBonuses(state.members);
  const effectiveMusicianship = clamp(
    attributes.musicianship +
      (state.band.genre === "metal"
        ? STYLE_MODIFIERS.metal.albumMusicianship
        : 0),
  );
  const bestAlbumQuality = state.releasedAlbums.reduce(
    (best, album) => Math.max(best, album.quality),
    0,
  );
  const difference =
    effectiveMusicianship * 0.4 +
    attributes.stagecraft * 0.4 +
    attributes.teamSpirit * 0.2 +
    bestAlbumQuality +
    averageStatusModifier(state.members) +
    STYLE_MODIFIERS[state.band.genre].performance +
    chemistry.performanceCheck +
    equipmentModifier(state, "performanceCheckBonus") -
    VENUE_DIFFICULTY[plan.venueLevel] +
    (plan.kind === "selfOrganized"
      ? -SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY
      : 0);

  return {
    difference: Math.round(difference * 10) / 10,
    label: difference >= 8 ? "稳妥" : difference >= -7 ? "有风险" : "很难",
  };
}

function resolvePerformance(
  state: GameState,
  planInput: PerformancePlan | undefined,
  effects: EffectRecord[],
  messages: string[],
): void {
  const plan: PerformancePlan = planInput ?? {
    kind: "invited",
    venueLevel: 1,
    fee: DEFAULT_PERFORMANCE_FEE[1],
    basePopularity: DEFAULT_PERFORMANCE_POPULARITY[1],
    actionPointCost: 2,
    title: "小型拼盘演出",
  };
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
  const difference =
    baseAbility +
    bestAlbumQuality +
    averageStatusModifier(state.members) +
    genreModifier +
    chemistry.performanceCheck -
    VENUE_DIFFICULTY[plan.venueLevel] +
    equipmentModifier(state, "performanceCheckBonus") +
    (plan.kind === "selfOrganized"
      ? -SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY
      : 0) +
    randomResult.value;
  const rating = performanceRatingFromDifference(difference);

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
  const grossPayment = Math.round(plan.fee * paymentMultiplier[rating]);
  const upfrontCost = plan.upfrontCost ?? 0;
  addFunds(state, grossPayment - upfrontCost, effects);

  let popularityChange: number;
  if (rating === "accident") {
    popularityChange = -Math.ceil(plan.basePopularity / 2);
  } else {
    popularityChange = Math.round(
      plan.basePopularity *
        popularityMultiplier[rating] *
        (plan.kind === "selfOrganized" ? 1.2 : 1),
    );
  }
  addBasePopularity(state, popularityChange, effects);

  const stateDrop =
    plan.venueLevel >= 4 || (plan.actionPointCost ?? 2) === 3 ? -2 : -1;
  state.members.forEach((member) => changeStatus(member, stateDrop, effects));
  const excellent = rating === "crowdIgnited" || rating === "legendary";
  if (excellent) {
    state.members.forEach((member) => addStat(member, "performance", 1, effects));
    if (state.band.genre === "punk") {
      addTemporaryTeamBonus(state, 2, effects);
    }
  }

  state.month.hadPublicActivity = true;
  if (plan.invitationId) {
    state.month.performanceInvitations =
      state.month.performanceInvitations.filter(
        (invitation) => invitation.id !== plan.invitationId,
      );
  }
  const title = plan.title ?? `${plan.venueLevel} 级场地演出`;
  messages.push(
    `${title}：${performanceRatingLabel(rating)}，获得 ¥${grossPayment.toLocaleString(
      "zh-CN",
    )} 报酬。`,
  );
  state.history.push({
    id: `performance-${selectAbsoluteMonth(state)}-${state.history.length}`,
    month: selectAbsoluteMonth(state),
    type: rating === "legendary" ? "milestone" : "performance",
    title: `${title} · ${performanceRatingLabel(rating)}`,
    description: `演出差值 ${Math.round(difference * 10) / 10}，人气变化 ${
      popularityChange >= 0 ? "+" : ""
    }${popularityChange}。`,
  });
  const performanceId = `show-${selectAbsoluteMonth(state)}-${state.performanceRecords.length + 1}`;
  state.performanceRecords.push({
    id: performanceId,
    month: selectAbsoluteMonth(state),
    title,
    kind: plan.kind,
    venueLevel: plan.venueLevel,
    rating,
    difference: Math.round(difference * 10) / 10,
    grossPayment,
    upfrontCost,
    netPayment: grossPayment - upfrontCost,
    popularityChange,
    excellent,
  });
  if (excellent && plan.venueLevel === 3) {
    state.performanceMilestones.excellentLevel3 = true;
  }
  if (excellent && plan.venueLevel === 4) {
    state.performanceMilestones.excellentLevel4 = true;
  }
}

function validateCommandSpecific(
  state: GameState,
  command: ActionCommand,
): DomainFailure | null {
  if (command.type === "bandTraining") {
    const target = state.members.find(
      (member) => member.id === command.memberId,
    );
    if (!target) {
      return { code: "MEMBER_NOT_FOUND", message: "找不到要培养的成员" };
    }
    if (target.isPlayer) {
      return {
        code: "INVALID_TARGET",
        message: "乐队训练只能用于四名队友，主角请使用个人训练",
      };
    }
  }

  if (command.type === "albumProduction" && command.mode === "release") {
    if (!state.activeAlbum) {
      return { code: "NO_ACTIVE_ALBUM", message: "目前没有正在制作的专辑" };
    }
    if (state.activeAlbum.progress < 100) {
      return { code: "ALBUM_NOT_READY", message: "专辑尚未完成，不能发行" };
    }
    if (!command.title?.trim() || !command.coverId) {
      return {
        code: "ALBUM_DETAILS_REQUIRED",
        message: "发行前需要确认专辑名称和封面",
      };
    }
  }

  if (
    command.type === "albumProduction" &&
    command.mode !== "release" &&
    state.activeAlbum?.progress === 100
  ) {
    return { code: "ALBUM_NOT_READY", message: "专辑已完成，请在下个月发行" };
  }

  if (command.type === "performance") {
    if (state.month.activePerformance !== null) {
      return {
        code: "PERFORMANCE_IN_PROGRESS",
        message: "当前已有一场进行中的演出，请先完成结算",
      };
    }
    if (command.plan) {
      const plan = command.plan;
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
    }
  }

  return null;
}

export function executeAction(
  state: GameState,
  command: ActionCommand,
): ActionExecution {
  if (state.status !== "active") {
    return failure(state, "GAME_ENDED", "乐队生涯已经结束");
  }

  const actionId = command.type;
  if (state.month.usedActions.includes(actionId)) {
    return failure(
      state,
      "ACTION_ALREADY_USED",
      "同一个行动每个月只能执行一次",
    );
  }

  const specificFailure = validateCommandSpecific(state, command);
  if (specificFailure) {
    return failure(state, specificFailure.code, specificFailure.message);
  }

  const apCost = actionPointCost(command);
  if (state.month.actionPointsRemaining < apCost) {
    return failure(state, "NOT_ENOUGH_ACTION_POINTS", "本月剩余行动点不足");
  }

  const fundsNeeded = requiredFunds(state, command);
  if (fundsNeeded > 0 && fundsNeeded > state.band.funds) {
    return failure(state, "NOT_ENOUGH_FUNDS", "乐队资金不足，无法执行这个行动");
  }

  const relevantMembers = resolveRelevantMembers(state, command);
  const nextState = cloneGameState(state);
  const chemistry = summarizeBandChemistryBonuses(nextState.members);
  const effects: EffectRecord[] = [];
  const messages: string[] = [];

  switch (command.type) {
    case "personalTraining": {
      const player = selectPlayer(nextState);
      addStat(player, command.stat, 2, effects);
      changeStatus(player, -1, effects);
      messages.push(`${player.name} 完成个人训练。`);
      break;
    }
    case "social": {
      const player = selectPlayer(nextState);
      addStat(player, "popularity", 1, effects);
      const contactsGain = Math.round(8 * (1 + chemistry.socialContactsBonus));
      addSocialContacts(nextState, contactsGain, effects);
      messages.push(`${player.name} 扩展了音乐圈，人脉 +${contactsGain}。`);

      const opportunityRoll = nextRandom(nextState.rng);
      nextState.rng = opportunityRoll.rng;
      if (opportunityRoll.value < 0.35) {
        const rewardRoll = randomInteger(nextState.rng, 0, 2);
        nextState.rng = rewardRoll.rng;
        if (rewardRoll.value === 2 && !player.hiddenTags.includes("场地联系人")) {
          player.hiddenTags.push("场地联系人");
          messages.push(
            "你与主办方聊得投机，获得「场地联系人」标签，后续演出邀约更稳。",
          );
        } else if (rewardRoll.value === 1) {
          const bonusOffer = createSocialBonusCommercialOffer(nextState);
          nextState.month.commercialOffers.push(bonusOffer);
          messages.push(
            `圈内朋友牵线搭桥，当场带来一份「${bonusOffer.title}」商业合作机会！`,
          );
        } else {
          const bonusInvite = createSocialBonusInvitation(nextState);
          nextState.month.performanceInvitations.push(bonusInvite);
          messages.push(
            `结识的场地主理人当场发出「${bonusInvite.title}」演出邀请！`,
          );
        }
      }
      break;
    }
    case "partTime": {
      const player = selectPlayer(nextState);
      addFunds(nextState, 3_000, effects);
      changeStatus(player, -1, effects);
      messages.push("兼职收入存入乐队公共账户。");
      break;
    }
    case "rest": {
      const player = selectPlayer(nextState);
      changeStatus(player, 2, effects);
      messages.push(`${player.name} 暂时放下工作，好好休息了一次。`);
      break;
    }
    case "bandTraining": {
      const member = nextState.members.find(
        (item) => item.id === command.memberId,
      )!;
      addStat(member, command.stat, 2, effects);
      changeStatus(member, -1, effects);
      messages.push(`${member.name} 完成了针对性训练。`);
      break;
    }
    case "rehearsal": {
      nextState.members.forEach((member) => {
        addStat(member, "professional", 1, effects);
        changeStatus(member, -1, effects);
      });
      messages.push("全员完成一次完整排练。");
      break;
    }
    case "albumProduction": {
      if (command.mode === "release") {
        const releaseFailure = releaseAlbum(
          nextState,
          command,
          effects,
          messages,
        );
        if (releaseFailure) {
          return failure(state, releaseFailure.code, releaseFailure.message);
        }
        break;
      }

      if (!nextState.activeAlbum) {
        nextState.activeAlbum = createAlbumDraft(
          nextState,
          command.title,
          command.direction ?? "artistic",
        );
        messages.push("一张新专辑开始制作。");
      } else if (nextState.activeAlbum.progress === 0 && command.direction) {
        nextState.activeAlbum.direction = command.direction;
      }

      const previousProgress = nextState.activeAlbum.progress;
      const progress = command.mode === "concentrated" ? 20 : 10;
      if (fundsNeeded > 0) {
        addFunds(nextState, -fundsNeeded, effects);
      }
      nextState.activeAlbum.progress = clamp(
        previousProgress + progress,
        0,
        100,
      );
      effects.push({
        target: nextState.activeAlbum.id,
        label: "albumProgress",
        amount: nextState.activeAlbum.progress - previousProgress,
        unit: "progress",
      });
      if (command.mode === "concentrated") {
        nextState.members.forEach((member) => changeStatus(member, -1, effects));
      }
      resolveAlbumCheckpoints(nextState, previousProgress, effects, messages);
      messages.push(`专辑进度达到 ${nextState.activeAlbum.progress}%。`);
      break;
    }
    case "performance": {
      resolvePerformance(nextState, command.plan, effects, messages);
      break;
    }
    case "promotion": {
      addFunds(nextState, -1_000, effects);
      nextState.members.forEach((member) =>
        addStat(member, "popularity", 1, effects),
      );
      addBasePopularity(
        nextState,
        2 +
          STYLE_MODIFIERS[nextState.band.genre].promotionPopularity +
          chemistry.promotionPopularity +
          (nextState.activeContract?.promotionBonus ?? 0),
        effects,
      );
      nextState.month.hadPublicActivity = true;
      messages.push("宣传内容已经公开发布。");
      break;
    }
    case "teamBuilding": {
      addFunds(nextState, -1_000, effects);
      const belongingGain = 2 + chemistry.teamBuildingBelonging;
      nextState.members.forEach((member) => {
        addStat(member, "belonging", belongingGain, effects);
        changeStatus(member, 1, effects);
      });
      messages.push("全员一起度过了一段轻松的时间。");
      break;
    }
  }

  nextState.month.actionPointsRemaining -= apCost;
  nextState.month.usedActions.push(actionId);
  const extra = rollActionExtra(nextState, command, relevantMembers);
  applyActionExtraEffect(nextState, command, extra, effects, messages);
  const feedback: ActionFeedback = {
    actionId,
    title: ACTION_TITLES[actionId],
    actionPointsSpent: apCost,
    effects,
    messages: [...messages, extra.message],
    extra,
  };
  nextState.month.feedback.push(feedback);
  nextState.history.push({
    id: `action-${selectAbsoluteMonth(nextState)}-${nextState.month.feedback.length}`,
    month: selectAbsoluteMonth(nextState),
    type: "action",
    title: ACTION_TITLES[actionId],
    description: messages.join(" "),
  });

  return {
    ok: true,
    state: nextState,
    feedback,
  };
}
