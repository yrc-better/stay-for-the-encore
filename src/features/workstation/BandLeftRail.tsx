import {
  CaretDownIcon,
  CheckIcon,
  CrownSimpleIcon,
  GuitarIcon,
  HandshakeIcon,
  LightbulbIcon,
  ListChecksIcon,
  MegaphoneIcon,
  WarningCircleIcon,
  WaveformIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import {
  AttributeMeter,
  Button,
  type AttributeTone,
} from "../../components";
import {
  MAX_INSPIRATIONS,
  selectBandRank,
  selectCoreBandStats,
  selectNextBandRankProgress,
  type GameState,
} from "../../domain";
import { EQUIPMENT_LABELS } from "./workstationHelpers";

type TrackedMetricKey =
  | "creativity"
  | "musicianship"
  | "popularity"
  | "reputation"
  | "energy";

interface DeltaEntry {
  delta: number;
  nonce: number;
}

type DeltaMap = Partial<Record<TrackedMetricKey, DeltaEntry>>;

const RANK_PILL_SHORT_LABELS: Readonly<Record<string, string>> = {
  popularity: "人气",
  reputation: "口碑",
  releasedWorks: "作品",
  releasedAlbums: "专辑",
  bestCriticScore: "评分",
  showsPlayed: "演出",
  awardsWon: "奖项",
};

export interface BandLeftRailProps {
  game: GameState;
  onOpenWorks?: () => void;
  onOpenGear: () => void;
  onOpenHistory: () => void;
}

function formatMetricDelta(delta: number): string {
  const rounded = Math.round(delta * 10) / 10;
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1);
  return `${rounded > 0 ? "+" : ""}${text}`;
}

function energyMeterTone(energy: number): AttributeTone {
  if (energy < 25) return "danger";
  if (energy < 45) return "warning";
  if (energy >= 75) return "positive";
  return "accent";
}

export function BandLeftRail({
  game,
  onOpenWorks,
  onOpenGear,
  onOpenHistory,
}: BandLeftRailProps) {
  const coreStats = selectCoreBandStats(game);
  const currentRank = selectBandRank(game);
  const nextRankProgress = selectNextBandRankProgress(game);

  const [deltas, setDeltas] = useState<DeltaMap>({});
  const previousRef = useRef<{
    gameId: string;
    values: Record<TrackedMetricKey, number>;
  } | null>(null);
  const nonceRef = useRef(0);

  useEffect(() => {
    const currentValues: Record<TrackedMetricKey, number> = {
      creativity: coreStats.creativity,
      musicianship: coreStats.musicianship,
      popularity: coreStats.popularity,
      reputation: coreStats.reputation,
      energy: coreStats.energy,
    };

    const previous = previousRef.current;
    previousRef.current = { gameId: game.id, values: currentValues };

    if (!previous || previous.gameId !== game.id) {
      setDeltas({});
      return;
    }

    const nextChanges: DeltaMap = {};
    let hasChange = false;

    (Object.keys(currentValues) as TrackedMetricKey[]).forEach((key) => {
      const diff =
        Math.round((currentValues[key] - previous.values[key]) * 10) / 10;
      if (diff !== 0) {
        nonceRef.current += 1;
        nextChanges[key] = { delta: diff, nonce: nonceRef.current };
        hasChange = true;
      }
    });

    if (!hasChange) {
      return;
    }

    setDeltas((existing) => ({ ...existing, ...nextChanges }));

    const changedKeys = Object.keys(nextChanges) as TrackedMetricKey[];
    const timer = window.setTimeout(() => {
      setDeltas((existing) => {
        const updated = { ...existing };
        changedKeys.forEach((key) => {
          if (updated[key]?.nonce === nextChanges[key]?.nonce) {
            delete updated[key];
          }
        });
        return updated;
      });
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [
    coreStats.creativity,
    coreStats.energy,
    coreStats.musicianship,
    coreStats.popularity,
    coreStats.reputation,
    game.id,
  ]);

  const bandRows: ReadonlyArray<{
    key: TrackedMetricKey;
    label: string;
    value: number;
    tone: AttributeTone;
  }> = [
    {
      key: "creativity",
      label: "创作",
      value: coreStats.creativity,
      tone: "accent",
    },
    {
      key: "musicianship",
      label: "演奏",
      value: coreStats.musicianship,
      tone: "accent",
    },
    {
      key: "popularity",
      label: "人气",
      value: coreStats.popularity,
      tone: "accent",
    },
    {
      key: "reputation",
      label: "口碑",
      value: coreStats.reputation,
      tone: "positive",
    },
    {
      key: "energy",
      label: "精力",
      value: coreStats.energy,
      tone: energyMeterTone(coreStats.energy),
    },
  ];

  const rankPercent = nextRankProgress
    ? Math.round(
        (nextRankProgress.completedCount /
          Math.max(1, nextRankProgress.totalCount)) *
          100,
      )
    : 100;

  return (
    <aside className="ws-band-rail" aria-label="乐队档案">
      {/* 1. Compact Rank Progress Card */}
      <section
        className="ws-rank-progress-card"
        aria-label="乐队咖位晋升进度"
      >
        <div className="ws-rank-progress-card__title-row">
          <span className="ws-rank-progress-card__current">
            <CrownSimpleIcon size={14} weight="fill" aria-hidden="true" />
            <strong>
              {currentRank.level}/6 {currentRank.title}
            </strong>
          </span>
          {nextRankProgress ? (
            <span className="ws-rank-progress-card__count bb-mono-number">
              {nextRankProgress.completedCount}/{nextRankProgress.totalCount}
            </span>
          ) : (
            <span className="ws-rank-progress-card__max-badge">最高档</span>
          )}
        </div>

        {nextRankProgress ? (
          <>
            <div className="ws-rank-progress-card__next">
              <span>下一档</span>
              <strong>{nextRankProgress.nextRank.title}</strong>
            </div>
            <div
              className="ws-rank-progress-bar"
              role="progressbar"
              aria-label={`晋升${nextRankProgress.nextRank.title}进度`}
              aria-valuemin={0}
              aria-valuemax={nextRankProgress.totalCount}
              aria-valuenow={nextRankProgress.completedCount}
            >
              <span style={{ width: `${rankPercent}%` }} />
            </div>

            <details className="ws-rank-details">
              <summary className="ws-rank-details__summary">
                <span>查看晋升条件</span>
                <CaretDownIcon size={12} weight="bold" aria-hidden="true" />
              </summary>
              <div className="ws-rank-progress-pills">
                {nextRankProgress.items.map((item) => {
                  const shortLabel =
                    RANK_PILL_SHORT_LABELS[item.key] ?? item.label;
                  const currentText =
                    item.key === "bestCriticScore"
                      ? item.current.toFixed(1)
                      : String(item.current);
                  const targetText =
                    item.key === "bestCriticScore"
                      ? item.target.toFixed(1)
                      : String(item.target);
                  return (
                    <span
                      key={item.key}
                      className="ws-rank-pill"
                      data-met={item.met}
                      title={`${item.label}：${currentText} / ${targetText}`}
                    >
                      {item.met && (
                        <CheckIcon size={10} weight="bold" aria-hidden="true" />
                      )}
                      <span>{shortLabel}</span>
                      <strong className="bb-mono-number">
                        {currentText}/{targetText}
                      </strong>
                    </span>
                  );
                })}
              </div>
            </details>
          </>
        ) : (
          <p className="ws-rank-progress-card__max">
            已登顶最高咖位 · 6/6 时代传奇
          </p>
        )}
      </section>

      {/* 2. 5 Core Attribute Meters */}
      <section className="ws-rail-card ws-rail-attributes" aria-label="核心能力">
        <div className="ws-attribute-list">
          {bandRows.map((row) => {
            const entry = deltas[row.key];
            return (
              <div className="ws-attribute-row" key={row.key}>
                <AttributeMeter
                  label={row.label}
                  value={row.value}
                  tone={row.tone}
                  size="compact"
                  valueFormatter={(current) => (
                    <span className="ws-attribute-value-wrap">
                      {entry && (
                        <span
                          key={entry.nonce}
                          className="ws-delta-badge"
                          data-direction={entry.delta > 0 ? "up" : "down"}
                        >
                          {formatMetricDelta(entry.delta)}
                        </span>
                      )}
                      <span>{Math.round(current)}</span>
                    </span>
                  )}
                />
              </div>
            );
          })}
        </div>

        {/* 3. Quick Info Pills: Contacts, Inspirations, Active Conflict Warning */}
        <div className="ws-band-pulse-line" aria-label="乐队动态脉搏">
          <span
            className="ws-band-pulse-pill"
            title="行业与演艺圈人脉（影响高档邀约与商单报价）"
          >
            <HandshakeIcon size={12} weight="duotone" aria-hidden="true" />
            <span>人脉</span>
            <strong className="bb-mono-number">
              {Math.round(coreStats.socialContacts)}
            </strong>
          </span>

          {onOpenWorks ? (
            <button
              type="button"
              className="ws-band-pulse-pill ws-band-pulse-pill--clickable"
              data-tone="accent"
              onClick={onOpenWorks}
              title="查看已收集的音乐灵感词条（最多 8 条）"
            >
              <LightbulbIcon size={12} weight="fill" aria-hidden="true" />
              <span>灵感</span>
              <strong className="bb-mono-number">
                {game.band.inspirations.length}/{MAX_INSPIRATIONS}
              </strong>
            </button>
          ) : (
            <span
              className="ws-band-pulse-pill"
              data-tone="accent"
              title="已收集的音乐灵感词条（最多 8 条）"
            >
              <LightbulbIcon size={12} weight="fill" aria-hidden="true" />
              <span>灵感</span>
              <strong className="bb-mono-number">
                {game.band.inspirations.length}/{MAX_INSPIRATIONS}
              </strong>
            </span>
          )}

          {game.band.conflictPenalty > 0 && (
            <span
              className="ws-band-pulse-pill"
              data-tone="danger"
              title="当前队内摩擦惩罚（聚餐休整可清空）"
            >
              <WarningCircleIcon size={12} weight="fill" aria-hidden="true" />
              <span>摩擦</span>
              <strong className="bb-mono-number">
                -{game.band.conflictPenalty}
              </strong>
            </span>
          )}
        </div>
      </section>

      {/* 4. Compact Gear Summary + Career History Shortcuts */}
      <div className="ws-rail-footer">
        <button
          type="button"
          className="ws-gear-strip"
          onClick={onOpenGear}
          aria-label="随身设备，前往设备与厂牌管理"
        >
          <span>
            <GuitarIcon size={14} weight="duotone" aria-hidden="true" />
            {EQUIPMENT_LABELS[game.equipment.guitar]}
          </span>
          <span>
            <WaveformIcon size={14} weight="duotone" aria-hidden="true" />
            {EQUIPMENT_LABELS[game.equipment.pedals]}
          </span>
          <span>
            <MegaphoneIcon size={14} weight="duotone" aria-hidden="true" />
            {EQUIPMENT_LABELS[game.equipment.amplifier]}
          </span>
        </button>

        <Button
          className="ws-history-button"
          variant="secondary"
          size="sm"
          fullWidth
          icon={<ListChecksIcon size={15} weight="bold" aria-hidden="true" />}
          onClick={onOpenHistory}
        >
          乐队履历
        </Button>
      </div>
    </aside>
  );
}
