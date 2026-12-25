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
  EffectRecord,
  GameState,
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
    conflictPenalty: "乐队摩擦",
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
