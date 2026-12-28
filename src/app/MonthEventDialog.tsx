import { useMemo, useState } from "react";
import {
  ArrowRightIcon,
  CalendarDotsIcon,
  CurrencyCnyIcon,
  HeartIcon,
  InfoIcon,
  SparkleIcon,
  StarIcon,
  TrendDownIcon,
  TrendUpIcon,
} from "@phosphor-icons/react";
import { playSound } from "../audio/soundEngine";
import {
  ArtworkImage,
  Button,
  Dialog,
  StatusBadge,
  type StatusTone,
} from "../components";
import { EVENTS, resolveEventArtwork } from "../data";
import type {
  CoreBandStatKey,
  EventContent,
  EventEffect,
  EventEffectTarget,
  EventOutcome,
  InspirationRarity,
  MemberMood,
} from "../data/types";
import type { GameState, InspirationItem } from "../domain";
import { useGameStore } from "../store";

interface MonthEventDialogProps {
  game: GameState;
  onPresentationComplete?: () => void;
}

const CORE_STAT_LABELS: Readonly<Record<CoreBandStatKey, string>> = {
  creativity: "创作",
  musicianship: "演奏",
  popularity: "人气",
  reputation: "口碑",
  energy: "精力",
  socialContacts: "人脉",
};

const TARGET_LABELS: Readonly<Record<EventEffectTarget, string>> = {
  all: "全员",
  leader: "队长",
  randomBandmate: "队友",
  leadGuitar: "主音吉他",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

const MOOD_LABELS: Readonly<Record<MemberMood, string>> = {
  hyped: "燃起来了",
  steady: "稳健在线",
  strained: "有些紧绷",
  burnt: "透支疲惫",
};

const RARITY_LABELS: Readonly<Record<InspirationRarity, string>> = {
  common: "普通",
  rare: "稀有",
  epic: "史诗",
};

function outcomeTone(tone: EventOutcome["tone"]): StatusTone {
  if (tone === "positive") return "positive";
  if (tone === "negative") return "danger";
  return "info";
}

function effectBadgeTone(
  effect: EventEffect,
  fallback: EventOutcome["tone"],
): StatusTone {
  switch (effect.type) {
    case "funds":
    case "coreStat":
    case "bond":
    case "basePopularity":
    case "memberStat":
      return effect.amount > 0
        ? "positive"
        : effect.amount < 0
          ? "danger"
          : "neutral";
    case "mood":
      if (effect.mood === "hyped" || effect.mood === "steady") {
        return "positive";
      }
      return effect.mood === "strained" ? "warning" : "danger";
    case "dropInspiration":
      if (effect.rarity === "epic") return "accent";
      if (effect.rarity === "rare") return "info";
      return "positive";
    case "status":
      return effect.direction === "improve" ? "positive" : "warning";
    case "storyTag":
      return "info";
    case "workQuality":
    case "albumQuality":
      return effect.delta > 0 ? "positive" : "danger";
    case "bandModifier":
      if (effect.field === "conflictPenalty") {
        return effect.amount > 0 ? "danger" : "positive";
      }
      return effect.amount > 0
        ? "positive"
        : effect.amount < 0
          ? "danger"
          : "neutral";
    case "triggerSpecialEnding":
      return "accent";
    default:
      return outcomeTone(fallback);
  }
}

export function effectSummary(effect: EventEffect): string {
  switch (effect.type) {
    case "funds": {
      const sign = effect.amount > 0 ? "+" : effect.amount < 0 ? "-" : "";
      return `资金 ${sign}¥${Math.abs(effect.amount).toLocaleString("zh-CN")}`;
    }
    case "coreStat":
      return `${CORE_STAT_LABELS[effect.stat]} ${effect.amount >= 0 ? "+" : ""}${
        effect.amount
      }`;
    case "bond": {
      const targetLabel = TARGET_LABELS[effect.target];
      return `${targetLabel}羁绊 ${effect.amount >= 0 ? "+" : ""}${effect.amount}`;
    }
    case "mood": {
      const targetLabel = TARGET_LABELS[effect.target];
      return `${targetLabel}心态：${MOOD_LABELS[effect.mood]}`;
    }
    case "dropInspiration":
      return `掉落${RARITY_LABELS[effect.rarity]}灵感词条`;
    case "workQuality":
      return `作品品质 ${effect.delta > 0 ? "+" : ""}${effect.delta}`;
    case "basePopularity":
      return `基础人气 ${effect.amount >= 0 ? "+" : ""}${effect.amount}`;
    case "memberStat": {
      const labels = {
        professional: "专业",
        creation: "创作",
        performance: "表现",
        heat: "热度",
        belonging: "归属感",
      };
      return `${labels[effect.stat]} ${effect.amount >= 0 ? "+" : ""}${
        effect.amount
      }`;
    }
    case "status":
      return `状态${effect.direction === "improve" ? "恢复" : "下降"} ${
        effect.steps
      } 级`;
    case "storyTag":
      return `${effect.operation === "add" ? "获得" : "解除"}剧情标签：${
        effect.tag
      }`;
    case "albumQuality":
      return `专辑质量 ${effect.delta > 0 ? "+" : ""}${effect.delta} 星`;
    case "bandModifier": {
      const labels = {
        conflictPenalty: "冲突惩罚",
        temporaryTeamBonus: "临时团魂",
        socialContacts: "人脉",
        albumInspirationBonus: "专辑灵感",
      };
      return `${labels[effect.field]} ${effect.amount >= 0 ? "+" : ""}${
        effect.amount
      }`;
    }
    case "triggerSpecialEnding":
      return `触发特殊结局：${effect.title}`;
  }
}

function effectIcon(effect: EventEffect) {
  if (effect.type === "funds") {
    return <CurrencyCnyIcon size={14} aria-hidden="true" />;
  }
  if (effect.type === "workQuality" || effect.type === "albumQuality") {
    return <StarIcon size={14} weight="fill" aria-hidden="true" />;
  }
  if (
    effect.type === "dropInspiration" ||
    effect.type === "triggerSpecialEnding"
  ) {
    return <SparkleIcon size={14} weight="fill" aria-hidden="true" />;
  }
  if (effect.type === "bond") {
    return <HeartIcon size={14} weight="fill" aria-hidden="true" />;
  }
  return undefined;
}

function eventIcon(event: EventContent) {
  if (event.pool === "life") {
    return <CalendarDotsIcon size={22} weight="duotone" aria-hidden="true" />;
  }
  if (event.pool === "member" || event.pool === "album") {
    return <HeartIcon size={22} weight="duotone" aria-hidden="true" />;
  }
  if (event.pool === "equipment") {
    return <InfoIcon size={22} weight="duotone" aria-hidden="true" />;
  }
  return <SparkleIcon size={22} weight="duotone" aria-hidden="true" />;
}

export function MonthEventDialog({
  game,
  onPresentationComplete,
}: MonthEventDialogProps) {
  const resolveEvent = useGameStore((state) => state.resolveEvent);
  const [resolvedOutcome, setResolvedOutcome] = useState<EventOutcome | null>(
    null,
  );
  const [resolvedEvent, setResolvedEvent] = useState<EventContent | null>(null);
  const [droppedInspiration, setDroppedInspiration] =
    useState<InspirationItem | null>(null);

  const event = useMemo(
    () => EVENTS.find((item) => item.id === game.pendingEvent) ?? null,
    [game.pendingEvent],
  );

  const displayEvent = event ?? resolvedEvent;
  const artwork = displayEvent ? resolveEventArtwork(displayEvent) : null;

  if (!displayEvent && !resolvedOutcome) {
    return null;
  }

  function choose(
    currentEvent: EventContent,
    choice: EventContent["choices"][number],
  ) {
    const result = resolveEvent({
      eventId: currentEvent.id,
      choiceId: choice.id,
    });
    if (result?.ok) {
      const outcome = choice.outcomes.find(
        (item) => item.id === result.record.outcomeId,
      );
      if (outcome) {
        playSound(
          outcome.tone === "negative"
            ? "crisisWarning"
            : outcome.tone === "positive"
              ? "actionComplete"
              : "uiClick",
        );
        setResolvedEvent(currentEvent);
        setResolvedOutcome(outcome);
        setDroppedInspiration(result.droppedInspiration ?? null);
      }
    }
  }

  return (
    <Dialog
      open
      onClose={() => undefined}
      closeOnBackdrop={false}
      showCloseButton={false}
      title={resolvedOutcome ? resolvedOutcome.title : event?.title}
      description={
        resolvedOutcome
          ? "选择已经产生结果。本事件不消耗行动点。"
          : "月初事件"
      }
      size="md"
      footer={
        resolvedOutcome ? (
          <Button
            variant="primary"
            icon={<ArrowRightIcon size={18} weight="bold" aria-hidden="true" />}
            iconPosition="end"
            onClick={() => {
              playSound("uiClick");
              setResolvedOutcome(null);
              setResolvedEvent(null);
              setDroppedInspiration(null);
              onPresentationComplete?.();
            }}
          >
            继续本月
          </Button>
        ) : undefined
      }
    >
      {artwork && (
        <ArtworkImage artwork={artwork} className="month-event__art" />
      )}
      {resolvedOutcome ? (
        <div className="month-event-result">
          <div className="month-event-result__headline">
            {resolvedOutcome.tone === "positive" ? (
              <TrendUpIcon size={24} weight="duotone" aria-hidden="true" />
            ) : resolvedOutcome.tone === "negative" ? (
              <TrendDownIcon size={24} weight="duotone" aria-hidden="true" />
            ) : (
              <InfoIcon size={24} weight="duotone" aria-hidden="true" />
            )}
            <p>{resolvedOutcome.text}</p>
          </div>
          <div className="month-event-effects">
            {resolvedOutcome.effects.length > 0 ? (
              resolvedOutcome.effects.map((effect, index) => (
                <StatusBadge
                  key={`${effect.type}-${index}`}
                  tone={effectBadgeTone(effect, resolvedOutcome.tone)}
                  icon={effectIcon(effect)}
                >
                  {effect.type === "dropInspiration" && droppedInspiration
                    ? `${effectSummary(effect)}：「${droppedInspiration.name}」`
                    : effectSummary(effect)}
                </StatusBadge>
              ))
            ) : (
              <StatusBadge tone="neutral">没有数值变化</StatusBadge>
            )}
          </div>
        </div>
      ) : event ? (
        <div className="month-event">
          <div className="month-event__story">
            <span className="month-event__icon">{eventIcon(event)}</span>
            <p>{event.text}</p>
          </div>
          <div className="month-event__choices">
            {event.choices.map((choice) => (
              <button
                type="button"
                className="month-event-choice"
                key={choice.id}
                onClick={() => choose(event, choice)}
              >
                <strong>{choice.label}</strong>
                <span>{choice.hint}</span>
                <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
