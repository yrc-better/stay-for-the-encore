import {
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
  Panel,
  StatusBadge,
  type AttributeTone,
} from "../../components";
import {
  MAX_INSPIRATIONS,
  selectBandRank,
  selectCoreBandStats,
  selectNextBandRankProgress,
  type GameState,
} from "../../domain";
import {
  EQUIPMENT_LABELS,
  formatCurrency,
  MOOD_LABELS,
  MOOD_SHORT_LABELS,
  moodTone,
  ROLE_SHORT_LABELS,
  WorkstationPortrait,
} from "./workstationHelpers";

type TrackedMetricKey =
  | "creativity"
  | "musicianship"
  | "popularity"
  | "reputation"
  | "energy"
  | "funds";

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
  genreEnglishLabel: string;
  onSelectMember: (memberId: string) => void;
  onOpenWorks?: () => void;
  onOpenGear: () => void;
  onOpenHistory: () => void;
}

function formatMetricDelta(key: TrackedMetricKey, delta: number): string {
  if (key === "funds") {
    return `${delta > 0 ? "+" : ""}${formatCurrency(delta)}`;
  }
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
  genreEnglishLabel,
  onSelectMember,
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
      funds: coreStats.funds,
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
    coreStats.funds,
    coreStats.musicianship,
    coreStats.popularity,
    coreStats.reputation,
    game.id,
  ]);

  const bandRows: ReadonlyArray<{
    key: Exclude<TrackedMetricKey, "funds">;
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

  const fundsDelta = deltas.funds;

  return (
    <aside className="ws-band-rail" aria-label="乐队档案">
      <Panel
        title={game.band.name}
        eyebrow={genreEnglishLabel}
        accent
        action={
          <StatusBadge
            tone="warning"
            icon={<CrownSimpleIcon size={11} weight="fill" aria-hidden="true" />}
          >
            {currentRank.level}/6 {currentRank.title}
          </StatusBadge>
        }
        bodyClassName="ws-band-rail__profile-body"
      >
        {/* Compact 6-Tier Band Rank Progress Card */}
        <div
          className="ws-rank-progress-card"
          aria-label="乐队咖位晋升进度"
        >
          {nextRankProgress ? (
            <>
              <div className="ws-rank-progress-card__head">
                <span>
                  下一档：<strong>{nextRankProgress.nextRank.title}</strong>
                </span>
                <span className="bb-mono-number">
                  {nextRankProgress.completedCount}/{nextRankProgress.totalCount}
                </span>
              </div>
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
            </>
          ) : (
            <div className="ws-rank-progress-card__max">
              <CrownSimpleIcon size={13} weight="fill" aria-hidden="true" />
              <span>已达最高咖位 · 6/6 时代传奇</span>
            </div>
          )}
        </div>

        <div className="ws-funds-card">
          <div className="ws-funds-card__label">
            <span>公共资金</span>
            {fundsDelta && (
              <span
                key={fundsDelta.nonce}
                className="ws-delta-badge"
                data-direction={fundsDelta.delta > 0 ? "up" : "down"}
              >
                {formatMetricDelta("funds", fundsDelta.delta)}
              </span>
            )}
          </div>
          <strong
            className="bb-mono-number"
            data-negative={coreStats.funds < 0}
          >
            {formatCurrency(coreStats.funds)}
          </strong>
        </div>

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
                          {formatMetricDelta(row.key, entry.delta)}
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
      </Panel>

      <section className="ws-roster-pulse" aria-label="乐队阵容速览">
        <header className="ws-roster-pulse__header">
          <span>队友心态与羁绊</span>
          <small>点击查看天赋</small>
        </header>
        <div className="ws-roster-pulse__list">
          {game.members.map((member) => {
            const tone = moodTone(member.mood);
            const bondLow = member.bond < 35;
            return (
              <button
                key={member.id}
                type="button"
                className="ws-roster-pulse__member"
                onClick={() => onSelectMember(member.id)}
                aria-label={`查看成员 ${member.name}，心态${MOOD_LABELS[member.mood]}，羁绊 ${Math.round(member.bond)}`}
              >
                <WorkstationPortrait member={member} size="sm" />
                <div className="ws-roster-pulse__info">
                  <div className="ws-roster-pulse__top">
                    <strong>{member.name}</strong>
                    <span className="ws-roster-pulse__role">
                      {ROLE_SHORT_LABELS[member.role]}
                    </span>
                    <span
                      className="ws-roster-pulse__status"
                      data-tone={tone}
                    >
                      {MOOD_SHORT_LABELS[member.mood]}
                    </span>
                  </div>
                  <div
                    className="ws-roster-pulse__belonging"
                    data-low={bondLow}
                  >
                    <span className="ws-roster-pulse__bar" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.max(0, Math.min(100, member.bond))}%`,
                        }}
                      />
                    </span>
                    <span className="bb-mono-number">
                      {Math.round(member.bond)}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="ws-rail-footer">
        <button
          type="button"
          className="ws-gear-strip"
          onClick={onOpenGear}
          aria-label="随身设备，前往经营页管理"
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
          icon={<ListChecksIcon size={16} weight="bold" aria-hidden="true" />}
          onClick={onOpenHistory}
        >
          乐队履历
        </Button>
      </div>
    </aside>
  );
}
