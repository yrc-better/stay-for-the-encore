import {
  GuitarIcon,
  HandshakeIcon,
  ListChecksIcon,
  MegaphoneIcon,
  SparkleIcon,
  WarningCircleIcon,
  WaveformIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { AttributeMeter, Button, Panel, StatusBadge } from "../../components";
import { selectBandAttributes, type GameState } from "../../domain";
import {
  EQUIPMENT_LABELS,
  formatCurrency,
  ROLE_SHORT_LABELS,
  STATUS_LABELS,
  statusTone,
  WorkstationPortrait,
} from "./workstationHelpers";

type TrackedMetricKey =
  | "creativity"
  | "musicianship"
  | "stagecraft"
  | "popularity"
  | "teamSpirit"
  | "funds";

interface DeltaEntry {
  delta: number;
  nonce: number;
}

type DeltaMap = Partial<Record<TrackedMetricKey, DeltaEntry>>;

export interface BandLeftRailProps {
  game: GameState;
  genreEnglishLabel: string;
  onSelectMember: (memberId: string) => void;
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

export function BandLeftRail({
  game,
  genreEnglishLabel,
  onSelectMember,
  onOpenGear,
  onOpenHistory,
}: BandLeftRailProps) {
  const attributes = selectBandAttributes(game);
  const [deltas, setDeltas] = useState<DeltaMap>({});
  const previousRef = useRef<{
    gameId: string;
    values: Record<TrackedMetricKey, number>;
  } | null>(null);
  const nonceRef = useRef(0);

  useEffect(() => {
    const currentValues: Record<TrackedMetricKey, number> = {
      creativity: attributes.creativity,
      musicianship: attributes.musicianship,
      stagecraft: attributes.stagecraft,
      popularity: attributes.popularity,
      teamSpirit: attributes.teamSpirit,
      funds: attributes.funds,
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
    attributes.creativity,
    attributes.funds,
    attributes.musicianship,
    attributes.popularity,
    attributes.stagecraft,
    attributes.teamSpirit,
    game.id,
  ]);

  const bandRows: ReadonlyArray<{
    key: Exclude<TrackedMetricKey, "funds">;
    label: string;
    value: number;
  }> = [
    { key: "creativity", label: "创作力", value: attributes.creativity },
    { key: "musicianship", label: "演奏力", value: attributes.musicianship },
    { key: "stagecraft", label: "舞台力", value: attributes.stagecraft },
    { key: "popularity", label: "人气", value: attributes.popularity },
    { key: "teamSpirit", label: "团魂", value: attributes.teamSpirit },
  ];

  const fundsDelta = deltas.funds;

  return (
    <aside className="ws-band-rail" aria-label="乐队档案">
      <Panel
        title={game.band.name}
        eyebrow={genreEnglishLabel}
        accent
        action={
          <StatusBadge tone="neutral" showIcon={false}>
            {game.band.unlockedVenueLevel} 级场地
          </StatusBadge>
        }
        bodyClassName="ws-band-rail__profile-body"
      >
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
            data-negative={attributes.funds < 0}
          >
            {formatCurrency(attributes.funds)}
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
          <span className="ws-band-pulse-pill" title="行业与演艺圈人脉（影响高质量邀约与商业报酬）">
            <HandshakeIcon size={12} weight="duotone" aria-hidden="true" />
            <span>人脉</span>
            <strong className="bb-mono-number">
              {game.band.socialContacts}
            </strong>
          </span>
          {game.band.albumInspirationBonus > 0 && (
            <span
              className="ws-band-pulse-pill"
              data-tone="accent"
              title="已蓄积的专辑创作灵感加成"
            >
              <SparkleIcon size={12} weight="fill" aria-hidden="true" />
              <span>专辑灵感</span>
              <strong className="bb-mono-number">
                +{game.band.albumInspirationBonus}
              </strong>
            </span>
          )}
          {game.band.conflictPenalty > 0 && (
            <span
              className="ws-band-pulse-pill"
              data-tone="danger"
              title="当前队内冲突惩罚（每月自然衰减 1 点，团建可化解）"
            >
              <WarningCircleIcon size={12} weight="fill" aria-hidden="true" />
              <span>冲突惩罚</span>
              <strong className="bb-mono-number">
                -{game.band.conflictPenalty}
              </strong>
            </span>
          )}
        </div>
      </Panel>

      <section
        className="ws-roster-pulse"
        aria-label="乐队阵容速览"
      >
        <header className="ws-roster-pulse__header">
          <span>阵容状态</span>
          <small>点击查看成员</small>
        </header>
        <div className="ws-roster-pulse__list">
          {game.members.map((member) => {
            const tone = statusTone(member.status);
            const belongingLow = member.stats.belonging < 35;
            return (
              <button
                key={member.id}
                type="button"
                className="ws-roster-pulse__member"
                onClick={() => onSelectMember(member.id)}
                aria-label={`查看成员 ${member.name}，状态${STATUS_LABELS[member.status]}，归属感 ${Math.round(member.stats.belonging)}`}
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
                      {STATUS_LABELS[member.status]}
                    </span>
                  </div>
                  <div
                    className="ws-roster-pulse__belonging"
                    data-low={belongingLow}
                  >
                    <span className="ws-roster-pulse__bar" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.max(0, Math.min(100, member.stats.belonging))}%`,
                        }}
                      />
                    </span>
                    <span className="bb-mono-number">
                      {Math.round(member.stats.belonging)}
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
