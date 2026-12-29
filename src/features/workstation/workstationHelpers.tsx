import {
  CampfireIcon,
  MegaphoneIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
  SparkleIcon,
  StarHalfIcon,
  StarIcon,
  VinylRecordIcon,
  WalletIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { PortraitPlaceholder, StatusBadge } from "../../components";
import { ACTIONS } from "../../data/actions";
import {
  LEGACY_PORTRAITS,
  portraitArtwork,
  resolveStagePortraitArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import type { PortraitResource } from "../../data/types";
import {
  albumStepStudioCost,
  type ActionFeedback,
  type AlbumDirection,
  type BandChemistryBonuses,
  type CoreActionId,
  type CoreBandStatKey,
  type EffectRecord,
  type GameState,
  type GroupChatCategory,
  type InspirationRarity,
  type Member,
  type MemberMood,
  type MusicEraId,
  type RoutinePlanStep,
  type WorkKind,
} from "../../domain";

export type WorkstationPage =
  | "rehearsal"
  | "albums"
  | "performances"
  | "band";

export type BandHubSubTab = "members" | "management";

export type WorkstationSoundCue =
  | "uiClick"
  | "tabSwitch"
  | "actionComplete"
  | "rehearsalBeat"
  | "albumProgress"
  | "albumRelease"
  | "showLegendary"
  | "showAccident"
  | "monthSettle"
  | "crisisWarning";

export type WorkstationAction = (typeof ACTIONS)[number];

export interface CareerStageInfo {
  id: MusicEraId;
  label: string;
  subtitle: string;
}

export const CORE_STAT_LABELS: Readonly<Record<CoreBandStatKey, string>> = {
  creativity: "创作",
  musicianship: "演奏",
  popularity: "人气",
  reputation: "口碑",
  energy: "精力",
  socialContacts: "人脉",
};

export const ROLE_LABELS: Readonly<Record<Member["role"], string>> = {
  leader: "队长、吉他手兼主唱",
  leadGuitar: "主音吉他",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

export const ROLE_SHORT_LABELS: Readonly<Record<Member["role"], string>> = {
  leader: "队长",
  leadGuitar: "主音",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

export const MOOD_LABELS: Readonly<Record<MemberMood, string>> = {
  hyped: "燃起来了",
  steady: "稳健在线",
  strained: "有些紧绷",
  burnt: "透支疲惫",
};

export const MOOD_SHORT_LABELS: Readonly<Record<MemberMood, string>> = {
  hyped: "高燃",
  steady: "在线",
  strained: "紧绷",
  burnt: "疲惫",
};

export const RARITY_LABELS: Readonly<Record<InspirationRarity, string>> = {
  common: "普通",
  rare: "稀有",
  epic: "史诗",
};

export const WORK_KIND_LABELS: Readonly<Record<WorkKind, string>> = {
  single: "单曲",
  album: "专辑",
};

export const ERA_SHORT_LABELS: Readonly<Record<MusicEraId, string>> = {
  indieLivehouse: "Y1-5 独立潮",
  shortVideoBoom: "Y6-10 流量潮",
  festivalRevival: "Y11-15 音乐节",
  aiAndLegacy: "Y16-20 AI与殿堂",
};

export const GROUP_CHAT_CATEGORY_LABELS: Readonly<
  Record<GroupChatCategory, string>
> = {
  hangout: "宵夜闲聊",
  releaseHit: "爆单狂欢",
  lowMoney: "吃土打气",
  annualRecap: "年终感言",
};

export const EQUIPMENT_LABELS = {
  starter: "入门",
  advanced: "进阶",
  professional: "专业",
  top: "顶级",
} as const;

export const ALBUM_DIRECTION_LABELS: Readonly<Record<AlbumDirection, string>> =
  {
    commercial: "商业抓耳",
    artistic: "艺术表达",
    technical: "技术标杆",
  };

export const ALBUM_DIRECTION_OPTIONS: ReadonlyArray<{
  id: AlbumDirection;
  label: string;
  tagline: string;
  effectNote: string;
}> = [
  {
    id: "commercial",
    label: "商业抓耳",
    tagline: "主打副歌记忆点与全网传唱度",
    effectNote: "传播上榜倍率高 · 适配流量潮时代 · 首发爆发收入更强",
  },
  {
    id: "artistic",
    label: "艺术表达",
    tagline: "打磨完整概念与耐听私人叙事",
    effectNote: "创作占比更高 · 媒体乐评偏好 · 长尾版税系数 ×1.2",
  },
  {
    id: "technical",
    label: "技术标杆",
    tagline: "堆高编曲密度与器乐精密咬合",
    effectNote: "演奏占比更高 · 适配音乐节时代 · 硬核乐评与口碑更稳",
  },
];

export interface GenreAdvantageSummary {
  label: string;
  advantages: readonly string[];
  riskNote: string;
}

export const INDIE_ADVANTAGE_SUMMARY: GenreAdvantageSummary = {
  label: "独立摇滚",
  advantages: [
    "作品创作加成 +5",
    "专辑长尾版税 18 个月（单曲 9 个月）",
    "独立发行版税 +18%",
  ],
  riskNote: "前期商业邀约权重 ×0.75，更依赖高口碑代表作长尾沉淀",
};

export const GENRE_ADVANTAGE_SUMMARIES: Readonly<
  Partial<Record<string, GenreAdvantageSummary>>
> = {
  indie: INDIE_ADVANTAGE_SUMMARY,
};

export function getGenreAdvantageSummary(
  genre?: string,
): GenreAdvantageSummary {
  return (
    (genre ? GENRE_ADVANTAGE_SUMMARIES[genre] : undefined) ??
    INDIE_ADVANTAGE_SUMMARY
  );
}

export function formatChemistryBonusPills(
  bonuses: BandChemistryBonuses,
): string[] {
  const pills: string[] = [];
  if (bonuses.albumCreativity) {
    pills.push(`作品创作 +${bonuses.albumCreativity}`);
  }
  if (bonuses.albumMusicianship) {
    pills.push(`作品演奏 +${bonuses.albumMusicianship}`);
  }
  if (bonuses.performanceCheck) {
    pills.push(`演出判定 +${bonuses.performanceCheck}`);
  }
  if (bonuses.encoreBonus) {
    pills.push(`Encore 成功率 +${bonuses.encoreBonus}%`);
  }
  if (bonuses.promotionPopularity) {
    pills.push(`宣发人气 +${bonuses.promotionPopularity}`);
  }
  if (bonuses.conflictReduction) {
    pills.push(`冲突惩罚 -${Math.round(bonuses.conflictReduction * 100)}%`);
  }
  if (bonuses.teamBuildingBelonging) {
    pills.push(`聚餐羁绊 +${bonuses.teamBuildingBelonging}`);
  }
  if (bonuses.socialContactsBonus) {
    pills.push(`人脉获取 +${Math.round(bonuses.socialContactsBonus * 100)}%`);
  }
  if (bonuses.statusRecoveryBonus) {
    pills.push(`低精力休整 +${bonuses.statusRecoveryBonus * 8}`);
  }
  return pills;
}

export const ACTION_ICONS: Readonly<Record<CoreActionId | "surprise", ReactNode>> =
  {
    composeWork: <VinylRecordIcon size={19} weight="duotone" />,
    rehearsal: <MusicNotesIcon size={19} weight="duotone" />,
    liveShow: <MicrophoneStageIcon size={19} weight="duotone" />,
    promoteNetwork: <MegaphoneIcon size={19} weight="duotone" />,
    sideGig: <WalletIcon size={19} weight="duotone" />,
    hangoutRest: <CampfireIcon size={19} weight="duotone" />,
    surprise: <SparkleIcon size={19} weight="duotone" />,
  };

export function getCareerStage(year: number): CareerStageInfo {
  if (year <= 5) {
    return {
      id: "indieLivehouse",
      label: "独立潮",
      subtitle: "Livehouse 与豆瓣独立潮",
    };
  }
  if (year <= 10) {
    return {
      id: "shortVideoBoom",
      label: "流量潮",
      subtitle: "短视频与音综流量潮",
    };
  }
  if (year <= 15) {
    return {
      id: "festivalRevival",
      label: "音乐节",
      subtitle: "音乐节大爆发与怀旧潮",
    };
  }
  return {
    id: "aiAndLegacy",
    label: "AI与殿堂",
    subtitle: "AI 编曲冲击与经典殿堂期",
  };
}

export function formatCurrency(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}¥${Math.abs(Math.round(value)).toLocaleString("zh-CN")}`;
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("zh-CN");
}

export function moodTone(
  mood: MemberMood,
): "neutral" | "positive" | "warning" | "danger" {
  if (mood === "hyped") return "positive";
  if (mood === "strained") return "warning";
  if (mood === "burnt") return "danger";
  return "neutral";
}

export function rarityTone(
  rarity: InspirationRarity,
): "neutral" | "info" | "accent" {
  if (rarity === "epic") return "accent";
  if (rarity === "rare") return "info";
  return "neutral";
}

export function feedbackTone(
  feedback: ActionFeedback,
): "positive" | "warning" | "info" {
  if (feedback.droppedInspiration || feedback.actionId === "surprise") {
    return "positive";
  }
  const hasNegativeHighlight = feedback.effects.some(
    (effect) =>
      (effect.label === "popularity" ||
        effect.label === "reputation" ||
        effect.label === "bond") &&
      effect.amount < 0,
  );
  if (hasNegativeHighlight) {
    return "warning";
  }
  const hasPositiveGain = feedback.effects.some(
    (effect) =>
      effect.label !== "energy" &&
      effect.amount > 0,
  );
  return hasPositiveGain ? "positive" : "info";
}

export function renderStars(quality: number | null): ReactNode {
  if (quality === null) {
    return <span className="ws-stars__pending">尚未成型</span>;
  }

  const fullStars = Math.floor(quality);
  const hasHalf = quality % 1 !== 0;

  return (
    <span
      className="ws-stars"
      aria-label={`${quality} 星`}
      title={`${quality} 星`}
    >
      {Array.from({ length: fullStars }, (_, index) => (
        <StarIcon key={`full-${index}`} size={15} weight="fill" />
      ))}
      {hasHalf && <StarHalfIcon size={15} weight="fill" />}
      <span className="ws-stars__value">{quality.toFixed(1)}</span>
    </span>
  );
}

function effectLabel(effect: EffectRecord, game: GameState): string {
  const labels: Record<string, string> = {
    creativity: "创作",
    musicianship: "演奏",
    popularity: "人气",
    reputation: "口碑",
    energy: "精力",
    socialContacts: "人脉",
    funds: "资金",
    bond: "羁绊",
    steps: "制作进度",
    criticScore: "乐评得分",
    conflictPenalty: "冲突惩罚",
    temporaryTeamBonus: "临时团魂",
  };
  if (effect.target === "all") {
    return `全员${labels[effect.label] ?? effect.label}`;
  }
  const target = game.members.find((member) => member.id === effect.target);
  const prefix = target ? `${target.name} ` : "";
  return `${prefix}${labels[effect.label] ?? effect.label}`;
}

function effectValue(effect: EffectRecord): string {
  const sign = effect.amount > 0 ? "+" : "";
  if (effect.unit === "currency") {
    return `${effect.amount > 0 ? "+" : ""}${formatCurrency(effect.amount)}`;
  }
  if (effect.unit === "progress") {
    return `${sign}${effect.amount} 步`;
  }
  if (effect.unit === "level") {
    return `${sign}${effect.amount}级`;
  }
  return `${sign}${effect.amount}`;
}

export interface PresentedEffect {
  key: string;
  label: string;
  value: string;
  amount: number;
}

export function presentFeedbackEffects(
  effects: readonly EffectRecord[],
  game: GameState,
): PresentedEffect[] {
  return effects.map((effect, index) => ({
    key: `${effect.target}-${effect.label}-${index}`,
    label: effectLabel(effect, game),
    value: effectValue(effect),
    amount: effect.amount,
  }));
}

export function actionCostPips(actionId: CoreActionId): {
  min: number;
  max: number;
} {
  if (actionId === "liveShow") return { min: 2, max: 3 };
  return { min: 1, max: 1 };
}

export function actionCostLabel(
  actionId: CoreActionId,
  game?: GameState,
): string {
  if (actionId === "composeWork" && game?.activeWork) {
    if (game.activeWork.stepsCompleted >= game.activeWork.totalSteps) {
      return "0 AP · 发行";
    }
    const studioCost = albumStepStudioCost(game, game.activeWork);
    return studioCost > 0 ? `1 AP + ${formatCurrency(studioCost)}` : "1 AP";
  }
  if (actionId === "hangoutRest") {
    return "1 AP + ¥500";
  }
  if (actionId === "liveShow") return "2-3 AP";
  return "1 AP";
}

export function actionButtonLabel(
  actionId: CoreActionId,
  game: GameState,
): string {
  if (game.month.activePerformance !== null) {
    return "演出进行中";
  }
  if (
    actionId === "composeWork" &&
    game.activeWork &&
    game.activeWork.stepsCompleted >= game.activeWork.totalSteps
  ) {
    return "立即发行 (0 AP)";
  }
  if (game.month.usedActions.includes(actionId)) return "本月已执行";
  const minimumCost = actionId === "liveShow" ? 2 : 1;
  if (game.month.actionPointsRemaining < minimumCost) return "行动点不足";
  if (actionId === "hangoutRest" && game.band.funds < 500) {
    return "资金不足";
  }
  if (actionId === "composeWork" && game.activeWork) {
    const studioCost = albumStepStudioCost(game, game.activeWork);
    if (studioCost > 0 && game.band.funds < studioCost) {
      return "棚时费不足";
    }
    return `推进制作 (${game.activeWork.stepsCompleted + 1}/${game.activeWork.totalSteps})`;
  }
  if (actionId === "composeWork") {
    return "立项单曲 / 专辑";
  }
  if (actionId === "liveShow") {
    return "前往演出台";
  }
  return "执行";
}

export function actionIsDisabled(
  actionId: CoreActionId,
  game: GameState,
): boolean {
  if (game.status !== "active") return true;
  if (game.month.activePerformance !== null) return true;
  if (
    actionId === "composeWork" &&
    game.activeWork &&
    game.activeWork.stepsCompleted >= game.activeWork.totalSteps
  ) {
    return false;
  }
  if (game.month.usedActions.includes(actionId)) return true;
  const minimumCost = actionId === "liveShow" ? 2 : 1;
  if (game.month.actionPointsRemaining < minimumCost) return true;
  if (actionId === "hangoutRest" && game.band.funds < 500) return true;
  if (actionId === "composeWork" && game.activeWork) {
    const studioCost = albumStepStudioCost(game, game.activeWork);
    if (studioCost > 0 && game.band.funds < studioCost) return true;
  }
  return false;
}

export function describeRoutinePlan(plan: readonly RoutinePlanStep[]): string {
  return plan
    .map((step) => {
      switch (step.type) {
        case "rehearsal":
          return "排练";
        case "promoteNetwork":
          return step.mode === "promote" ? "买推广" : "混圈";
        case "sideGig":
          return "接活";
        case "hangoutRest":
          return "聚餐休整";
        case "composeWork":
          return "推进作品";
      }
    })
    .join(" → ");
}

export function formatStoppedRoutineReason(reason: string | null): string {
  switch (reason) {
    case "LOW_ENERGY":
      return "全队精力低于 25，已自动停下等待手动休整。";
    case "WORK_READY":
      return "作品已制作完工！已停下等待你 0 AP 发行开盲盒。";
    case "WORK_READY_OR_NONE":
      return "当前没有可继续推进的在制作品，已自动停下。";
    case "NOT_ENOUGH_FUNDS":
      return "资金不足以执行下一步，已自动停下。";
    case "NOT_ENOUGH_ACTION_POINTS":
      return "本月行动点已用完，请确认是否结束本月。";
    default:
      return "常规安排已在关键节点暂停，请手动确认后续行动。";
  }
}

export function soundCueForActionOutcome(
  feedback: ActionFeedback,
  previousGame: GameState,
  nextGame: GameState,
): WorkstationSoundCue {
  if (feedback.actionId === "liveShow") {
    const latestRecord =
      nextGame.performanceRecords[nextGame.performanceRecords.length - 1];
    if (latestRecord?.rating === "accident") return "showAccident";
    if (
      latestRecord?.rating === "legendary" ||
      latestRecord?.rating === "crowdIgnited"
    ) {
      return "showLegendary";
    }
    return "actionComplete";
  }

  if (feedback.actionId === "composeWork") {
    if (nextGame.releasedWorks.length > previousGame.releasedWorks.length) {
      return "albumRelease";
    }
    return "albumProgress";
  }

  if (feedback.actionId === "rehearsal") {
    return "rehearsalBeat";
  }

  return "actionComplete";
}

export function MemberMoodBadge({ member }: { member: Member }) {
  return (
    <StatusBadge tone={moodTone(member.mood)}>
      {MOOD_LABELS[member.mood]}
    </StatusBadge>
  );
}

export function resolveMemberPortraitResource(
  member: Member,
): PortraitResource | undefined {
  return member.isPlayer
    ? PLAYER_AVATARS.find((avatar) => avatar.id === member.avatarId)?.portrait
    : CANDIDATES.find(
        (candidate) =>
          candidate.id === member.avatarId || candidate.id === member.id,
      )?.portrait;
}

export function resolveMemberStagePortraitArtwork(
  member: Member,
  sizes = "(max-width: 720px) 18vw, 96px",
): ArtworkResource | undefined {
  return (
    resolveStagePortraitArtwork(member.avatarId || member.id, sizes) ??
    resolveStagePortraitArtwork(member.id, sizes)
  );
}

export function resolveMemberPortraitArtwork(
  member: Member,
  sizes = "(max-width: 720px) 18vw, 96px",
  preferStage = false,
): ArtworkResource | undefined {
  if (preferStage) {
    const stageArtwork = resolveMemberStagePortraitArtwork(member, sizes);
    if (stageArtwork) {
      return stageArtwork;
    }
  }
  const resource = resolveMemberPortraitResource(member);
  if (resource?.available) {
    return portraitArtwork(resource, sizes);
  }
  const legacyId = member.avatarId || member.id;
  return Object.hasOwn(LEGACY_PORTRAITS, legacyId)
    ? LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS]
    : undefined;
}

export function WorkstationPortrait({
  member,
  size,
  preferStage = false,
}: {
  member: Member;
  size: "sm" | "md" | "lg";
  preferStage?: boolean;
}) {
  const resource = resolveMemberPortraitResource(member);
  const artwork = resolveMemberPortraitArtwork(member, undefined, preferStage);

  return (
    <PortraitPlaceholder
      name={member.name}
      size={size}
      src={artwork?.src}
      srcSet={artwork?.srcSet}
      sizes={artwork?.sizes}
      objectPosition={artwork?.focalPoint}
      alt={artwork?.alt ?? resource?.alt ?? member.name}
      fallback={resource?.placeholder}
      statusTone={moodTone(member.mood)}
      statusLabel={MOOD_LABELS[member.mood]}
    />
  );
}
