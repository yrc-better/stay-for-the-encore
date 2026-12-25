import {
  CampfireIcon,
  ChatsCircleIcon,
  CoffeeIcon,
  LightningIcon,
  MegaphoneIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
  StarHalfIcon,
  StarIcon,
  UserFocusIcon,
  VinylRecordIcon,
  WalletIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { PortraitPlaceholder, StatusBadge } from "../../components";
import { ACTIONS } from "../../data/actions";
import {
  LEGACY_PORTRAITS,
  portraitArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import type { PortraitResource } from "../../data/types";
import type {
  ActionFeedback,
  ActionId,
  AlbumDirection,
  BandChemistryBonuses,
  EffectRecord,
  GameState,
  Genre,
  Member,
  MemberStatKey,
  MemberStatus,
} from "../../domain";

export type WorkstationPage =
  | "overview"
  | "members"
  | "albums"
  | "performances"
  | "management";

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
  id: "startup" | "underground" | "turning" | "mature" | "late";
  label: string;
  subtitle: string;
}

export const MEMBER_STAT_LABELS: Readonly<Record<MemberStatKey, string>> = {
  professional: "专业",
  creativity: "创作",
  performance: "表现",
  popularity: "热度",
  belonging: "归属感",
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

export const STATUS_LABELS: Readonly<Record<MemberStatus, string>> = {
  excellent: "极佳",
  good: "良好",
  normal: "普通",
  tired: "疲惫",
  awful: "糟糕",
};

export const EQUIPMENT_LABELS = {
  starter: "入门",
  advanced: "进阶",
  professional: "专业",
  top: "顶级",
} as const;

export const ALBUM_DIRECTION_LABELS: Readonly<Record<AlbumDirection, string>> = {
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
    tagline: "主打副歌记忆点与大舞台传唱度",
    effectNote: "首发收听 +20% · 首发收入 +15% · 舞台与人气辅助录音检定",
  },
  {
    id: "artistic",
    label: "艺术表达",
    tagline: "打磨完整概念与耐听私人叙事",
    effectNote: "创作检定 +4 · 媒体评分偏好 · 长尾版税系数 ×1.2",
  },
  {
    id: "technical",
    label: "技术标杆",
    tagline: "堆高编曲密度与器乐精密咬合",
    effectNote: "编曲演奏检定 +4 · 演奏 ≥80 可冲 +1.0 星突破",
  },
];

export const GENRE_ADVANTAGE_SUMMARIES: Readonly<
  Record<
    Genre,
    {
      label: string;
      advantages: readonly string[];
      riskNote: string;
    }
  >
> = {
  pop: {
    label: "流行",
    advantages: ["宣传基础人气 +1", "商业合作报酬 +20%", "商业专辑首发 +15%"],
    riskNote: "曝光敏感：连续 2 个月无公开活动即警示，第 3 个月起衰减人气",
  },
  indie: {
    label: "独立摇滚",
    advantages: ["专辑创作检定 +4", "长尾版税延长至 18 个月", "独立发行版税 +15%"],
    riskNote: "前期商业邀约权重 ×0.75，更依赖代表作长尾沉淀",
  },
  punk: {
    label: "朋克",
    advantages: ["现场演出判定 +4", "Encore 返场成功率 +10%", "沸腾现场额外团魂"],
    riskNote: "现场随机波动更大（±10），更容易在舆论与冲突中掀起波澜",
  },
  metal: {
    label: "金属",
    advantages: ["编曲与演出演奏 +4", "设备加成倍率 ×1.5", "沉寂人气衰减减半"],
    riskNote: "前期小场地与商业合作慢热，依赖设备投资与中后期大舞台",
  },
};

export function formatChemistryBonusPills(
  bonuses: BandChemistryBonuses,
): string[] {
  const pills: string[] = [];
  if (bonuses.albumCreativity) {
    pills.push(`专辑创作 +${bonuses.albumCreativity}`);
  }
  if (bonuses.albumMusicianship) {
    pills.push(`编曲演奏 +${bonuses.albumMusicianship}`);
  }
  if (bonuses.performanceCheck) {
    pills.push(`演出判定 +${bonuses.performanceCheck}`);
  }
  if (bonuses.encoreBonus) {
    pills.push(`Encore 成功率 +${bonuses.encoreBonus}%`);
  }
  if (bonuses.promotionPopularity) {
    pills.push(`宣传人气 +${bonuses.promotionPopularity}`);
  }
  if (bonuses.conflictReduction) {
    pills.push(`冲突惩罚 -${Math.round(bonuses.conflictReduction * 100)}%`);
  }
  if (bonuses.teamBuildingBelonging) {
    pills.push(`团建归属 +${bonuses.teamBuildingBelonging}`);
  }
  if (bonuses.socialContactsBonus) {
    pills.push(`人脉获取 +${Math.round(bonuses.socialContactsBonus * 100)}%`);
  }
  if (bonuses.statusRecoveryBonus) {
    pills.push(`疲惫恢复 +${bonuses.statusRecoveryBonus}级`);
  }
  return pills;
}

export const ACTION_ICONS: Readonly<Record<ActionId, ReactNode>> = {
  personalTraining: <UserFocusIcon size={19} weight="duotone" />,
  social: <ChatsCircleIcon size={19} weight="duotone" />,
  partTime: <WalletIcon size={19} weight="duotone" />,
  rest: <CoffeeIcon size={19} weight="duotone" />,
  bandTraining: <LightningIcon size={19} weight="duotone" />,
  rehearsal: <MusicNotesIcon size={19} weight="duotone" />,
  albumProduction: <VinylRecordIcon size={19} weight="duotone" />,
  performance: <MicrophoneStageIcon size={19} weight="duotone" />,
  promotion: <MegaphoneIcon size={19} weight="duotone" />,
  teamBuilding: <CampfireIcon size={19} weight="duotone" />,
};

export const PERSONAL_TRAINING_STATS: readonly MemberStatKey[] = [
  "professional",
  "creativity",
  "performance",
  "popularity",
  "belonging",
];

export const BAND_TRAINING_STATS: readonly MemberStatKey[] = [
  "professional",
  "creativity",
  "performance",
  "popularity",
  "belonging",
];

export function getCareerStage(year: number): CareerStageInfo {
  if (year <= 2) {
    return {
      id: "startup",
      label: "初创期",
      subtitle: "排练磨合与积累最初的听众",
    };
  }
  if (year <= 5) {
    return {
      id: "underground",
      label: "地下发展期",
      subtitle: "扎根 Livehouse 与打磨首张代表作",
    };
  }
  if (year <= 10) {
    return {
      id: "turning",
      label: "转折期",
      subtitle: "厂牌合作、商演机会与规模跃升",
    };
  }
  if (year <= 15) {
    return {
      id: "mature",
      label: "成熟期",
      subtitle: "代表作沉淀与大型巡演舞台",
    };
  }
  return {
    id: "late",
    label: "后期生涯",
    subtitle: "迈向二十周年的时代回响",
  };
}

export function formatCurrency(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}¥${Math.abs(Math.round(value)).toLocaleString("zh-CN")}`;
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("zh-CN");
}

export function statusTone(
  status: MemberStatus,
): "neutral" | "positive" | "warning" | "danger" {
  if (status === "excellent" || status === "good") return "positive";
  if (status === "tired") return "warning";
  if (status === "awful") return "danger";
  return "neutral";
}

export function albumPhase(progress: number): string {
  if (progress < 40) return "创作";
  if (progress < 70) return "编曲与排练";
  if (progress < 100) return "录音";
  return "等待发行";
}

export function feedbackTone(
  feedback: ActionFeedback,
): "positive" | "warning" | "info" {
  if (feedback.extra.kind === "positive") return "positive";
  if (feedback.extra.kind === "negative") return "warning";
  return "info";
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
    professional: "专业",
    creativity: "创作",
    performance: "表现",
    popularity: "热度",
    belonging: "归属感",
    status: "状态",
    funds: "资金",
    basePopularity: "基础人气",
    albumProgress: "专辑进度",
    socialContacts: "人脉",
    albumInspirationBonus: "专辑灵感",
    temporaryTeamBonus: "临时团魂",
    conflictPenalty: "冲突惩罚",
  };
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
    return `${sign}${effect.amount}%`;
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
  const memberIds = new Set(game.members.map((member) => member.id));
  const allStatusEffects = effects.filter((effect) => effect.label === "status");
  const memberStatusEffects = effects
    .map((effect, index) => ({ effect, index }))
    .filter(
      ({ effect }) =>
        effect.label === "status" && memberIds.has(effect.target),
    );
  const firstStatusEffect = memberStatusEffects[0];
  const canGroupAllMembers =
    game.members.length > 1 &&
    memberIds.size === game.members.length &&
    allStatusEffects.length === game.members.length &&
    memberStatusEffects.length === game.members.length &&
    firstStatusEffect !== undefined &&
    firstStatusEffect.effect.unit === "level" &&
    firstStatusEffect.effect.amount !== 0 &&
    new Set(memberStatusEffects.map(({ effect }) => effect.target)).size ===
      game.members.length &&
    memberStatusEffects.every(
      ({ effect }) =>
        effect.amount === firstStatusEffect.effect.amount &&
        effect.unit === firstStatusEffect.effect.unit,
    );

  return effects.flatMap((effect, index) => {
    if (
      canGroupAllMembers &&
      effect.label === "status" &&
      memberIds.has(effect.target)
    ) {
      if (index !== firstStatusEffect.index) {
        return [];
      }
      return [
        {
          key: `all-members-status-${index}`,
          label: "乐队全员 状态",
          value: effectValue(effect),
          amount: effect.amount,
        },
      ];
    }

    return [
      {
        key: `${effect.target}-${effect.label}-${index}`,
        label: effectLabel(effect, game),
        value: effectValue(effect),
        amount: effect.amount,
      },
    ];
  });
}

export function actionCostPips(actionId: ActionId): {
  min: number;
  max: number;
} {
  if (actionId === "performance") return { min: 2, max: 3 };
  if (actionId === "albumProduction") return { min: 1, max: 2 };
  return { min: 1, max: 1 };
}

export function actionCostLabel(actionId: ActionId): string {
  if (actionId === "promotion" || actionId === "teamBuilding") {
    return "1 AP + ¥1,000";
  }
  if (actionId === "performance") return "2-3 AP";
  if (actionId === "albumProduction") return "1-2 AP";
  return "1 AP";
}

export function actionPreviewLines(action: WorkstationAction): string[] {
  const lines: string[] = [];
  const costOptions = "costOptions" in action ? action.costOptions : undefined;

  if (
    costOptions &&
    (action.id === "albumProduction" || action.id === "performance")
  ) {
    costOptions.forEach((option) => {
      const optionState =
        "statePreview" in option && option.statePreview
          ? `，${option.statePreview}`
          : "";
      lines.push(`${option.label}：${option.effectPreview}${optionState}`);
    });
  }

  lines.push(...action.fixedEffectPreview);

  if ("statePreview" in action && action.statePreview) {
    lines.push(action.statePreview);
  }

  return [...new Set(lines)];
}

export function actionButtonLabel(
  actionId: ActionId,
  game: GameState,
): string {
  if (actionId === "performance" && game.month.activePerformance !== null) {
    return "演出进行中";
  }
  if (game.month.usedActions.includes(actionId)) return "本月已执行";
  const minimumCost = actionId === "performance" ? 2 : 1;
  if (game.month.actionPointsRemaining < minimumCost) return "行动点不足";
  if (
    (actionId === "promotion" || actionId === "teamBuilding") &&
    game.band.funds < 1_000
  ) {
    return "资金不足";
  }
  if (
    actionId === "albumProduction" &&
    game.activeAlbum?.progress === 100 &&
    game.band.funds < 5_000
  ) {
    return "发行资金不足";
  }
  return actionId === "albumProduction" || actionId === "performance"
    ? "安排"
    : "执行";
}

export function actionIsDisabled(actionId: ActionId, game: GameState): boolean {
  return (
    game.status !== "active" ||
    actionButtonLabel(actionId, game) !==
      (actionId === "albumProduction" || actionId === "performance"
        ? "安排"
        : "执行")
  );
}

export function isHighImpactActionOutcome(
  feedback: ActionFeedback,
  previousGame: GameState,
  nextGame: GameState,
): boolean {
  if (feedback.actionId === "performance") {
    return true;
  }

  if (feedback.actionId === "albumProduction") {
    if (nextGame.releasedAlbums.length > previousGame.releasedAlbums.length) {
      return true;
    }
    const prevAlbum = previousGame.activeAlbum;
    const nextAlbum = nextGame.activeAlbum;
    if (nextAlbum) {
      const hitCreation =
        !prevAlbum?.creationCheckpointResolved &&
        nextAlbum.creationCheckpointResolved;
      const hitArrangement =
        !prevAlbum?.arrangementCheckpointResolved &&
        nextAlbum.arrangementCheckpointResolved;
      const hitRecording =
        !prevAlbum?.recordingCheckpointResolved &&
        nextAlbum.recordingCheckpointResolved;
      if (hitCreation || hitArrangement || hitRecording) {
        return true;
      }
    }
  }

  return false;
}

export function soundCueForActionOutcome(
  feedback: ActionFeedback,
  previousGame: GameState,
  nextGame: GameState,
): WorkstationSoundCue {
  if (feedback.actionId === "performance") {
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

  if (feedback.actionId === "albumProduction") {
    if (nextGame.releasedAlbums.length > previousGame.releasedAlbums.length) {
      return "albumRelease";
    }
    return "albumProgress";
  }

  if (feedback.actionId === "rehearsal") {
    return "rehearsalBeat";
  }

  return "actionComplete";
}

export function MemberStatusBadge({ member }: { member: Member }) {
  return (
    <StatusBadge tone={statusTone(member.status)}>
      {STATUS_LABELS[member.status]}
    </StatusBadge>
  );
}

function memberPortraitResource(member: Member): PortraitResource | undefined {
  return member.isPlayer
    ? PLAYER_AVATARS.find((avatar) => avatar.id === member.avatarId)?.portrait
    : CANDIDATES.find(
        (candidate) =>
          candidate.id === member.avatarId || candidate.id === member.id,
      )?.portrait;
}

function memberPortraitArtwork(member: Member): ArtworkResource | undefined {
  const resource = memberPortraitResource(member);
  if (resource?.available) {
    return portraitArtwork(resource, "(max-width: 720px) 18vw, 96px");
  }
  const legacyId = member.avatarId || member.id;
  return Object.hasOwn(LEGACY_PORTRAITS, legacyId)
    ? LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS]
    : undefined;
}

export function WorkstationPortrait({
  member,
  size,
}: {
  member: Member;
  size: "sm" | "md" | "lg";
}) {
  const resource = memberPortraitResource(member);
  const artwork = memberPortraitArtwork(member);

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
      statusTone={statusTone(member.status)}
      statusLabel={STATUS_LABELS[member.status]}
    />
  );
}
