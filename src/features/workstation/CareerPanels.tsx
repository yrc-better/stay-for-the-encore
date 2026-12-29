import {
  CheckIcon,
  ClockCountdownIcon,
  FastForwardIcon,
  GuitarIcon,
  HandshakeIcon,
  LightningIcon,
  MapPinIcon,
  MegaphoneIcon,
  MicrophoneStageIcon,
  ReceiptIcon,
  SparkleIcon,
  StarIcon,
  VinylRecordIcon,
  WarningCircleIcon,
  WaveformIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import {
  ArtworkImage,
  Button,
  Dialog,
  Panel,
  StatusBadge,
} from "../../components";
import {
  resolveEquipmentArtwork,
  resolveVenueArtwork,
} from "../../data/artwork";
import { CAREER_VENUE_LEVELS, EQUIPMENT_CATALOG } from "../../data/career";
import { LEVEL_ONE_VENUES } from "../../data/venues";
import {
  estimatePerformanceRisk,
  operatingCostForRankLevel,
  selectAbsoluteMonth,
  selectBandAttributes,
  selectBandRank,
  selectCurrentEra,
  type EquipmentSlot,
  type EquipmentTier,
  type GameState,
  type PerformancePlan,
  type PerformanceRating,
  type VenueLevel,
} from "../../domain";
import { useGameStore } from "../../store";
import { getGenreAdvantageSummary } from "./workstationHelpers";
import "./career-panels.css";

const RATING_LABELS: Readonly<Record<PerformanceRating, string>> = {
  accident: "演出事故",
  barelyCompleted: "勉强完成",
  steady: "稳定发挥",
  crowdIgnited: "全场沸腾",
  legendary: "传奇现场",
};

const EQUIPMENT_TIER_LABELS: Readonly<Record<EquipmentTier, string>> = {
  starter: "入门",
  advanced: "进阶",
  professional: "专业",
  top: "顶级",
};

const EQUIPMENT_TIER_ORDER: readonly EquipmentTier[] = [
  "starter",
  "advanced",
  "professional",
  "top",
];

const EQUIPMENT_SLOT_ICONS: Readonly<Record<EquipmentSlot, ReactNode>> = {
  guitar: <GuitarIcon size={22} weight="duotone" aria-hidden="true" />,
  pedals: <WaveformIcon size={22} weight="duotone" aria-hidden="true" />,
  amplifier: <MegaphoneIcon size={22} weight="duotone" aria-hidden="true" />,
};

function formatCurrency(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}¥${Math.abs(value).toLocaleString("zh-CN")}`;
}

function formatSigned(value: number): string {
  return `${value > 0 ? "+" : ""}${value}`;
}

function riskTone(label: "稳妥" | "有挑战" | "很难") {
  if (label === "稳妥") return "positive" as const;
  if (label === "有挑战") return "warning" as const;
  return "danger" as const;
}

function ratingTone(rating: PerformanceRating) {
  if (rating === "legendary" || rating === "crowdIgnited") {
    return "positive" as const;
  }
  if (rating === "accident") return "danger" as const;
  if (rating === "barelyCompleted") return "warning" as const;
  return "info" as const;
}

function resolvePerformanceVenueArtwork(
  venueId: string | null | undefined,
  venueLevel: VenueLevel,
  venueNameOrTitle?: string,
) {
  const normalizedId = venueId?.trim().toLowerCase();
  if (
    normalizedId &&
    LEVEL_ONE_VENUES.some((venue) => venue.id === normalizedId)
  ) {
    return resolveVenueArtwork(normalizedId, venueLevel);
  }
  if (venueLevel === 1 && venueNameOrTitle) {
    const matched = LEVEL_ONE_VENUES.find((venue) =>
      venueNameOrTitle.includes(venue.name),
    );
    if (matched) {
      return resolveVenueArtwork(matched.id, venueLevel);
    }
  }
  return resolveVenueArtwork(venueId ?? venueLevel, venueLevel);
}

function invitationPlan(
  invitation: GameState["month"]["performanceInvitations"][number],
): PerformancePlan {
  return {
    kind: "invited",
    invitationId: invitation.id,
    venueId: invitation.venueId,
    venueLevel: invitation.venueLevel,
    fee: invitation.fee,
    basePopularity: invitation.basePopularity,
    actionPointCost: invitation.actionPointCost,
    title: invitation.title,
  };
}

function selfOrganizedPlan(
  venue: (typeof CAREER_VENUE_LEVELS)[number],
): PerformancePlan | null {
  if (!venue.selfHosted.available) return null;

  return {
    kind: "selfOrganized",
    venueId: venue.id,
    venueLevel: venue.level,
    fee: venue.selfHosted.stableRevenue,
    basePopularity: venue.basePopularityGain,
    upfrontCost: venue.selfHosted.upfrontCost,
    actionPointCost: venue.actionPointCost,
    title: `${venue.name}自主演出`,
  };
}

function performanceDisabledReason(
  game: GameState,
  plan: PerformancePlan,
): string | null {
  if (game.status !== "active") return "乐队生涯已经结束";
  if (game.month.activePerformance !== null) {
    return "当前已有一场进行中的演出";
  }
  if (game.month.usedActions.includes("liveShow")) {
    return "本月已经登台演出过一次";
  }
  if (game.month.actionPointsRemaining < (plan.actionPointCost ?? 2)) {
    return "本月剩余行动点不足";
  }
  if (plan.venueLevel > game.band.unlockedVenueLevel) {
    return "该级别场地尚未解锁";
  }
  if ((plan.upfrontCost ?? 0) > game.band.funds) {
    return "公共资金不足以支付前期投入";
  }
  return null;
}

function PlanRisk({
  game,
  plan,
}: {
  game: GameState;
  plan: PerformancePlan;
}) {
  const risk = estimatePerformanceRisk(game, plan);

  return (
    <div className="career-risk" data-tone={riskTone(risk.label)}>
      <span>当前计划风险</span>
      <StatusBadge tone={riskTone(risk.label)}>{risk.label}</StatusBadge>
      <span className="career-risk__difference">
        预计差值 {formatSigned(risk.difference)}
      </span>
    </div>
  );
}

function RouteCondition({
  met,
  children,
}: {
  met: boolean;
  children: ReactNode;
}) {
  return (
    <li data-met={met}>
      <span className="career-condition__icon" aria-hidden="true">
        {met ? (
          <CheckIcon size={13} weight="bold" />
        ) : (
          <XCircleIcon size={13} weight="bold" />
        )}
      </span>
      <span>{children}</span>
    </li>
  );
}

export interface CareerPerformancePanelProps {
  game: GameState;
  onPerform: (plan: PerformancePlan) => void;
  onQuickPerform?: (plan: PerformancePlan) => void;
  onMessage: (message: string) => void;
}

export function CareerPerformancePanel({
  game,
  onPerform,
  onQuickPerform,
  onMessage,
}: CareerPerformancePanelProps) {
  const [venueRouteOpen, setVenueRouteOpen] = useState(false);
  const currentMonth = selectAbsoluteMonth(game);
  const attributes = selectBandAttributes(game);
  const currentEra = selectCurrentEra(game);
  const bandRank = selectBandRank(game);
  const roundedPopularity = Math.round(attributes.popularity);
  const releasedAlbumsCount = game.releasedWorks.filter(
    (work) => work.kind === "album",
  ).length;
  const invitedPlans = game.month.performanceInvitations.map((invitation) => ({
    invitation,
    plan: invitationPlan(invitation),
  }));
  const levelOneRule = CAREER_VENUE_LEVELS[0];
  const selfHostedVenueCards = [
    ...LEVEL_ONE_VENUES.map((venue) => ({
      id: venue.id,
      level: venue.level,
      name: venue.name,
      subtitle: `${venue.district} · ${venue.kind}`,
      description: venue.description,
      unlockDescription: levelOneRule.unlock.description,
      plan: {
        kind: "selfOrganized" as const,
        venueId: venue.id,
        venueLevel: venue.level,
        fee: venue.selfHosted.stableRevenue,
        basePopularity: venue.basePopularityGain,
        upfrontCost: venue.selfHosted.upfrontCost,
        actionPointCost: levelOneRule.actionPointCost,
        title: `${venue.name}自主演出`,
      },
    })),
    ...CAREER_VENUE_LEVELS.filter(
      (venue) => venue.level === 2 || venue.level === 3,
    ).flatMap((venue) => {
      const plan = selfOrganizedPlan(venue);
      if (!plan) return [];
      return [
        {
          id: venue.id,
          level: venue.level,
          name: venue.name,
          subtitle: "当前可安排",
          description: null,
          unlockDescription: venue.unlock.description,
          plan,
        },
      ];
    }),
  ];
  const records = [...game.performanceRecords].reverse();

  function submitPlan(plan: PerformancePlan, quick: boolean) {
    const disabledReason = performanceDisabledReason(game, plan);
    if (disabledReason) {
      onMessage(disabledReason);
      return;
    }

    if (quick && onQuickPerform) {
      onQuickPerform(plan);
      return;
    }
    onPerform(plan);
  }

  return (
    <div className="career-stack" data-genre={game.band.genre}>
      <header className="career-page-heading">
        <div>
          <p className="career-kicker">LIVE DESK · DUAL MODE</p>
          <h2>演出与场地成长</h2>
          <p>
            每场演出均支持「亲自盯场（3 步 Encore 博弈）」与「一键速演」双模式；当前时代（{currentEra.title}）现场报酬倍率 ×
            {currentEra.marketMultipliers.liveShowPayout.toFixed(2)}。
          </p>
        </div>
        <div className="career-page-heading__status">
          <StatusBadge tone="accent">
            已解锁 {game.band.unlockedVenueLevel} 级场地 · {bandRank.title}
          </StatusBadge>
          <span className="career-page-heading__popularity">
            乐队人气 {roundedPopularity} · 演奏 {Math.round(game.band.musicianship)}
          </span>
          <Button
            variant="secondary"
            size="sm"
            icon={<MapPinIcon size={16} weight="bold" aria-hidden="true" />}
            onClick={() => setVenueRouteOpen(true)}
          >
            解锁场地
          </Button>
        </div>
      </header>

      <Dialog
        open={venueRouteOpen}
        onClose={() => setVenueRouteOpen(false)}
        title="五级场地路线"
        description="随着咖位晋升或满足对应条件，场地会在月结算时永久解锁。"
        size="lg"
        closeLabel="关闭场地路线"
      >
        <div
          className="career-route-dialog__content"
          data-genre={game.band.genre}
        >
          <ol className="career-route">
            {CAREER_VENUE_LEVELS.map((venue) => {
              const unlocked = venue.level <= game.band.unlockedVenueLevel;
              const milestoneMet =
                venue.unlock.requiredExcellentPerformanceLevel === null ||
                (venue.unlock.requiredExcellentPerformanceLevel === 3
                  ? game.performanceMilestones.excellentLevel3
                  : game.performanceMilestones.excellentLevel4);

              return (
                <li
                  className="career-route__stop"
                  data-unlocked={unlocked}
                  key={venue.id}
                >
                  <div className="career-route__marker">
                    <span>{venue.level}</span>
                  </div>
                  <ArtworkImage
                    artwork={resolveVenueArtwork(venue.id, venue.level)}
                    className="career-venue-art career-venue-art--route"
                    decorative
                    sizes="(max-width: 48rem) calc(100vw - 7rem), 128px"
                  />
                  <div className="career-route__content">
                    <div>
                      <h4>{venue.name}</h4>
                      <StatusBadge tone={unlocked ? "positive" : "neutral"}>
                        {unlocked ? "已永久解锁" : "尚未解锁"}
                      </StatusBadge>
                    </div>
                    <p>{venue.unlock.description}</p>
                    <ul className="career-conditions">
                      <RouteCondition
                        met={roundedPopularity >= venue.unlock.minPopularity}
                      >
                        乐队人气 {venue.unlock.minPopularity}
                      </RouteCondition>
                      <RouteCondition
                        met={
                          releasedAlbumsCount >= venue.unlock.minReleasedAlbums
                        }
                      >
                        已发行专辑 {venue.unlock.minReleasedAlbums} 张
                      </RouteCondition>
                      {venue.unlock.requiredExcellentPerformanceLevel !==
                        null && (
                        <RouteCondition met={milestoneMet}>
                          优秀
                          {venue.unlock.requiredExcellentPerformanceLevel}
                          级演出里程碑
                        </RouteCondition>
                      )}
                    </ul>
                    {venue.level === 1 && (
                      <div
                        className="career-route__l1-venues"
                        aria-label="一级常驻场地预览"
                      >
                        {LEVEL_ONE_VENUES.map((l1Venue) => (
                          <div
                            className="career-route__l1-card"
                            key={l1Venue.id}
                          >
                            <ArtworkImage
                              artwork={resolveVenueArtwork(
                                l1Venue.id,
                                l1Venue.level,
                              )}
                              className="career-venue-art career-venue-art--l1-preview"
                              sizes="(max-width: 48rem) 30vw, 132px"
                            />
                            <strong>{l1Venue.name}</strong>
                            <span>
                              {l1Venue.district} · {l1Venue.kind}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </Dialog>

      <section aria-labelledby="career-invitations-title">
        <div className="career-section-heading">
          <div>
            <p className="career-kicker">MONTHLY INVITATIONS</p>
            <h3 id="career-invitations-title">本月正式邀约</h3>
          </div>
          <StatusBadge tone={invitedPlans.length > 0 ? "info" : "neutral"}>
            {invitedPlans.length} 项
          </StatusBadge>
        </div>

        {invitedPlans.length === 0 ? (
          <div className="career-empty">
            <MicrophoneStageIcon size={24} weight="duotone" aria-hidden="true" />
            <div>
              <strong>本月没有收到正式演出邀请</strong>
              <p>可以查看下方已解锁的自主演出方案，或去排练室“混圈”撬动额外邀约。</p>
            </div>
          </div>
        ) : (
          <div className="career-card-grid">
            {invitedPlans.map(({ invitation, plan }) => {
              const disabledReason = performanceDisabledReason(game, plan);
              const expired = invitation.expiresAtMonth < currentMonth;
              const isDisabled = Boolean(disabledReason) || expired;

              return (
                <article className="career-offer-card" key={invitation.id}>
                  <div className="career-offer-card__topline">
                    <StatusBadge tone="accent">
                      {invitation.venueLevel} 级邀请
                    </StatusBadge>
                    <span>
                      <ClockCountdownIcon
                        size={14}
                        weight="bold"
                        aria-hidden="true"
                      />
                      第 {invitation.expiresAtMonth} 月截止
                    </span>
                  </div>
                  <ArtworkImage
                    artwork={resolvePerformanceVenueArtwork(
                      invitation.venueId,
                      invitation.venueLevel,
                      `${invitation.venueName} ${invitation.title}`,
                    )}
                    className="career-venue-art career-venue-art--offer"
                  />
                  <div className="career-offer-card__title">
                    <span className="career-offer-card__icon">
                      <MicrophoneStageIcon
                        size={25}
                        weight="duotone"
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <h4>{invitation.title}</h4>
                      <p>
                        <MapPinIcon
                          size={14}
                          weight="bold"
                          aria-hidden="true"
                        />
                        {invitation.venueName}
                      </p>
                    </div>
                  </div>
                  <dl className="career-metrics">
                    <div>
                      <dt>固定报酬</dt>
                      <dd>{formatCurrency(invitation.fee)}</dd>
                    </div>
                    <div>
                      <dt>行动点</dt>
                      <dd>{invitation.actionPointCost} AP</dd>
                    </div>
                    <div>
                      <dt>基础人气</dt>
                      <dd>+{invitation.basePopularity}</dd>
                    </div>
                    <div>
                      <dt>场地难度</dt>
                      <dd>{invitation.difficulty}</dd>
                    </div>
                  </dl>
                  <PlanRisk game={game} plan={plan} />
                  <div className="career-live-actions">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={
                        <LightningIcon
                          size={16}
                          weight="bold"
                          aria-hidden="true"
                        />
                      }
                      onClick={() => submitPlan(plan, false)}
                      disabled={isDisabled}
                      title={
                        expired ? "邀请已经过期" : (disabledReason ?? undefined)
                      }
                      aria-label={`亲自盯场：${invitation.title}`}
                    >
                      {expired ? "邀请已过期" : "亲自盯场 (Encore)"}
                    </Button>
                    {onQuickPerform && (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={
                          <FastForwardIcon
                            size={15}
                            weight="bold"
                            aria-hidden="true"
                          />
                        }
                        onClick={() => submitPlan(plan, true)}
                        disabled={isDisabled}
                        title={
                          expired
                            ? "邀请已经过期"
                            : (disabledReason ??
                              "跳过现场交互，按稳妥歌单即时结算并写入右栏动态")
                        }
                        aria-label={`一键速演：${invitation.title}`}
                      >
                        一键速演
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="career-self-hosted-title">
        <div className="career-section-heading">
          <div>
            <p className="career-kicker">SELF HOSTED</p>
            <h3 id="career-self-hosted-title">一至三级自主演出</h3>
          </div>
          <span className="career-section-note">
            难度略高，人气收益提高 20%
          </span>
        </div>
        <div className="career-card-grid">
          {selfHostedVenueCards.map((venue) => {
            const { plan } = venue;
            const disabledReason = performanceDisabledReason(game, plan);
            const unlocked = venue.level <= game.band.unlockedVenueLevel;
            const isDisabled = Boolean(disabledReason);

            return (
              <article
                className="career-self-card"
                data-locked={!unlocked}
                key={venue.id}
              >
                <ArtworkImage
                  artwork={resolveVenueArtwork(venue.id, venue.level)}
                  className="career-venue-art career-venue-art--self"
                />
                <div className="career-self-card__header">
                  <span>{venue.level}</span>
                  <div>
                    <h4>{venue.name}</h4>
                    <p>{unlocked ? venue.subtitle : venue.unlockDescription}</p>
                  </div>
                </div>
                {venue.description && (
                  <p className="career-self-card__desc">{venue.description}</p>
                )}
                <dl className="career-metrics">
                  <div>
                    <dt>前期投入</dt>
                    <dd>{formatCurrency(plan.upfrontCost ?? 0)}</dd>
                  </div>
                  <div>
                    <dt>稳定预计回款</dt>
                    <dd>{formatCurrency(plan.fee)}</dd>
                  </div>
                  <div>
                    <dt>行动点</dt>
                    <dd>{plan.actionPointCost} AP</dd>
                  </div>
                  <div>
                    <dt>人气基础</dt>
                    <dd>+{plan.basePopularity}</dd>
                  </div>
                </dl>
                <PlanRisk game={game} plan={plan} />
                <div className="career-live-actions">
                  <Button
                    variant={unlocked ? "primary" : "ghost"}
                    size="sm"
                    icon={
                      <ReceiptIcon
                        size={16}
                        weight="bold"
                        aria-hidden="true"
                      />
                    }
                    onClick={() => submitPlan(plan, false)}
                    disabled={isDisabled}
                    title={disabledReason ?? undefined}
                    aria-label={`亲自盯场：${venue.name}自主演出`}
                  >
                    {unlocked ? "亲自盯场 (Encore)" : "场地未解锁"}
                  </Button>
                  {onQuickPerform && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={
                        <FastForwardIcon
                          size={15}
                          weight="bold"
                          aria-hidden="true"
                        />
                      }
                      onClick={() => submitPlan(plan, true)}
                      disabled={isDisabled}
                      title={
                        disabledReason ??
                        "跳过现场交互，按稳妥歌单即时结算并写入右栏动态"
                      }
                      aria-label={`一键速演：${venue.name}自主演出`}
                    >
                      一键速演
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <Panel
        title="结构化演出履历"
        eyebrow="LIVE ARCHIVE"
        description="评价、收益、投入、人气变化与 Encore 标记均从结算记录读取。"
        bodyClassName="career-history-panel"
      >
        {records.length === 0 ? (
          <div className="career-empty career-empty--compact">
            <StarIcon size={22} weight="duotone" aria-hidden="true" />
            <div>
              <strong>还没有正式演出记录</strong>
              <p>完成第一次演出后，现场结果会保存在这里。</p>
            </div>
          </div>
        ) : (
          <div className="career-performance-history">
            {records.map((record) => (
              <article key={record.id}>
                <ArtworkImage
                  artwork={resolvePerformanceVenueArtwork(
                    undefined,
                    record.venueLevel,
                    record.title,
                  )}
                  className="career-venue-art career-venue-art--history"
                  decorative
                  sizes="(max-width: 48rem) calc(100vw - 3rem), 88px"
                />
                <div className="career-performance-history__date">
                  <span>第 {record.month} 月</span>
                  <strong>{record.venueLevel} 级</strong>
                </div>
                <div className="career-performance-history__main">
                  <div>
                    <h4>{record.title}</h4>
                    <StatusBadge tone={ratingTone(record.rating)}>
                      {RATING_LABELS[record.rating]}
                    </StatusBadge>
                    {record.excellent && (
                      <StatusBadge tone="accent">优秀演出</StatusBadge>
                    )}
                    {record.encoreAttempted && (
                      <StatusBadge
                        tone={record.encoreSucceeded ? "positive" : "warning"}
                        showIcon={false}
                      >
                        {record.encoreSucceeded ? "Encore 成功" : "Encore 回落"}
                      </StatusBadge>
                    )}
                  </div>
                  <p>
                    {record.kind === "invited" ? "受邀演出" : "自主演出"}
                    ，结算差值 {formatSigned(record.difference)}
                  </p>
                </div>
                <dl className="career-performance-history__numbers">
                  <div>
                    <dt>演出报酬</dt>
                    <dd>{formatCurrency(record.grossPayment)}</dd>
                  </div>
                  <div>
                    <dt>前期投入</dt>
                    <dd>{formatCurrency(record.upfrontCost)}</dd>
                  </div>
                  <div>
                    <dt>净收益</dt>
                    <dd>{formatCurrency(record.netPayment)}</dd>
                  </div>
                  <div>
                    <dt>人气</dt>
                    <dd>{formatSigned(record.popularityChange)}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function financialStatus(game: GameState): {
  label: string;
  tone: "positive" | "warning" | "danger";
} {
  if (game.financialCrisis.active) {
    return {
      label: `财务危机剩余 ${game.financialCrisis.monthsRemaining} 个月`,
      tone: "danger",
    };
  }
  if (game.band.funds < -10_000) {
    return { label: "债务压力", tone: "danger" };
  }
  if (game.band.funds < 0) {
    return { label: "资金紧张", tone: "warning" };
  }
  return { label: "账户正常", tone: "positive" };
}

function equipmentOption(slot: EquipmentSlot, tier: EquipmentTier) {
  return EQUIPMENT_CATALOG.find(
    (option) => option.slot === slot && option.tier === tier,
  );
}

export interface CareerManagementPanelProps {
  game: GameState;
  onMessage: (message: string) => void;
}

export function CareerManagementPanel({
  game,
  onMessage,
}: CareerManagementPanelProps) {
  const acceptCommercialOffer = useGameStore(
    (state) => state.acceptCommercialOffer,
  );
  const declineCommercialOffer = useGameStore(
    (state) => state.declineCommercialOffer,
  );
  const signContract = useGameStore((state) => state.signContract);
  const declineContractOffer = useGameStore(
    (state) => state.declineContractOffer,
  );
  const buyEquipment = useGameStore((state) => state.buyEquipment);
  const sellEquipment = useGameStore((state) => state.sellEquipment);
  const status = financialStatus(game);
  const currentMonth = selectAbsoluteMonth(game);
  const equipmentSlots = Object.keys(game.equipment) as EquipmentSlot[];
  const operatingTier = operatingCostForRankLevel(game.band.rankLevel);
  const bandRank = selectBandRank(game);
  const currentEra = selectCurrentEra(game);
  const genreSummary = getGenreAdvantageSummary(game.band.genre);

  function reportMutation(
    result:
      | ReturnType<typeof acceptCommercialOffer>
      | ReturnType<typeof buyEquipment>,
  ) {
    if (!result) {
      onMessage("当前没有可操作的游戏状态。");
      return;
    }
    onMessage(result.ok ? result.message : result.error);
  }

  return (
    <div className="career-stack" data-genre={game.band.genre}>
      <header className="career-page-heading">
        <div>
          <p className="career-kicker">MANAGEMENT DESK</p>
          <h2>经营、合约与设备</h2>
          <p>
            所有收入与支出统一走公共账户，商业合作与设备换装不消耗行动点；当前时代（{currentEra.title}）商单倍率 ×
            {currentEra.marketMultipliers.commercialOffer.toFixed(2)}。
          </p>
        </div>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </header>

      <div className="career-management-summary">
        <Panel
          title="公共账户"
          eyebrow="BAND FUNDS"
          accent
          footer={
            <div className="career-panel-footer">
              <span>
                {bandRank.level}/6 {bandRank.title} · {operatingTier.label}
              </span>
              <strong>{formatCurrency(operatingTier.cost)}/月</strong>
            </div>
          }
        >
          <div className="career-balance">
            <span>当前余额</span>
            <strong>{formatCurrency(game.band.funds)}</strong>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          </div>
          <dl className="career-account-details">
            <div>
              <dt>当前运营档位</dt>
              <dd>{operatingTier.label}</dd>
            </div>
            <div>
              <dt>月度运营成本</dt>
              <dd>{formatCurrency(operatingTier.cost)}</dd>
            </div>
            <div>
              <dt>连续负余额</dt>
              <dd>{game.financialCrisis.consecutiveNegativeMonths} 个月</dd>
            </div>
            <div>
              <dt>恢复目标</dt>
              <dd>余额回到 ¥0 以上</dd>
            </div>
          </dl>
          {game.financialCrisis.active && (
            <div className="career-crisis-note" role="alert">
              <WarningCircleIcon size={20} weight="fill" aria-hidden="true" />
              <p>
                到期仍未恢复将触发债务解散。付费行动和设备购买仍要求当前余额足够。
              </p>
            </div>
          )}
        </Panel>

        <Panel
          title="发行状态"
          eyebrow="RECORD CONTRACT"
          bodyClassName="career-contract-status"
        >
          {game.activeContract ? (
            <>
              <div className="career-contract-title">
                <span className="career-offer-card__icon">
                  <VinylRecordIcon
                    size={24}
                    weight="duotone"
                    aria-hidden="true"
                  />
                </span>
                <div>
                  <StatusBadge tone="accent">合约生效中</StatusBadge>
                  <h3>{game.activeContract.title}</h3>
                </div>
              </div>
              <dl className="career-account-details">
                <div>
                  <dt>发行义务</dt>
                  <dd>
                    {game.activeContract.albumsDelivered}/
                    {game.activeContract.albumsRequired} 张专辑
                  </dd>
                </div>
                <div>
                  <dt>截止月份</dt>
                  <dd>第 {game.activeContract.deadlineMonth} 月</dd>
                </div>
                <div>
                  <dt>制作成本</dt>
                  <dd>
                    {Math.round(
                      game.activeContract.productionCostMultiplier * 100,
                    )}
                    %
                  </dd>
                </div>
                <div>
                  <dt>乐队分成</dt>
                  <dd>
                    {Math.round(game.activeContract.revenueShare * 100)}%
                  </dd>
                </div>
              </dl>
              <p className="career-contract-deadline">
                <ClockCountdownIcon
                  size={16}
                  weight="bold"
                  aria-hidden="true"
                />
                距离截止还有{" "}
                {Math.max(0, game.activeContract.deadlineMonth - currentMonth)}{" "}
                个月。违约将返还签约金并损失人气与口碑。
              </p>
            </>
          ) : (
            <div className="career-independent">
              <StatusBadge tone="positive">独立发行</StatusBadge>
              <h3>乐队保留 100% 作品回款</h3>
              <p>当前没有生效中的唱片合约，也没有发行期限束缚。</p>
            </div>
          )}
        </Panel>
      </div>

      <section
        className="career-strategy-strip"
        aria-label="人脉与风格经营特性"
      >
        <article className="career-strategy-card">
          <div className="career-strategy-card__head">
            <span className="career-offer-card__icon" aria-hidden="true">
              <HandshakeIcon size={20} weight="duotone" />
            </span>
            <div>
              <p className="career-kicker">SOCIAL CONTACTS</p>
              <h3>行业人脉</h3>
            </div>
            <strong className="career-strategy-card__metric bb-mono-number">
              {Math.round(game.band.socialContacts)}
              <span>/100</span>
            </strong>
          </div>
          <p className="career-strategy-card__desc">
            在排练室执行“宣发 / 混圈”中的混圈行动可持续累积人脉（每月自然回落 2 点），人脉越高越容易拿到高报酬演出邀请与商业合作。
          </p>
        </article>

        <article className="career-strategy-card">
          <div className="career-strategy-card__head">
            <span className="career-offer-card__icon" aria-hidden="true">
              <SparkleIcon size={20} weight="duotone" />
            </span>
            <div>
              <p className="career-kicker">GENRE ADVANTAGE</p>
              <h3>{genreSummary.label}风格特性</h3>
            </div>
            <StatusBadge tone="accent" showIcon={false}>
              {bandRank.level}/6 {bandRank.title}
            </StatusBadge>
          </div>
          <div className="career-strategy-card__pills">
            {genreSummary.advantages.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <p className="career-strategy-card__desc">{genreSummary.riskNote}</p>
        </article>
      </section>

      <section aria-labelledby="career-commercial-title">
        <div className="career-section-heading">
          <div>
            <p className="career-kicker">COMMERCIAL OFFERS</p>
            <h3 id="career-commercial-title">商业合作</h3>
          </div>
          <span className="career-section-note">接受或拒绝均不消耗 AP</span>
        </div>
        {game.month.commercialOffers.length === 0 ? (
          <div className="career-empty career-empty--compact">
            <ReceiptIcon size={22} weight="duotone" aria-hidden="true" />
            <div>
              <strong>本月没有商业合作</strong>
              <p>商单会根据人气、已发作品、人脉与时代风口出现。</p>
            </div>
          </div>
        ) : (
          <div className="career-card-grid">
            {game.month.commercialOffers.map((offer) => (
              <article className="career-offer-card" key={offer.id}>
                <div className="career-offer-card__topline">
                  <StatusBadge tone="info">商业机会</StatusBadge>
                  <span>第 {offer.expiresAtMonth} 月截止</span>
                </div>
                <h4>{offer.title}</h4>
                <p className="career-offer-card__description">
                  {offer.description}
                </p>
                <dl className="career-metrics">
                  <div>
                    <dt>合作收入</dt>
                    <dd>{formatCurrency(offer.payout)}</dd>
                  </div>
                  <div>
                    <dt>乐队人气</dt>
                    <dd>{formatSigned(offer.popularityGain)}</dd>
                  </div>
                  <div>
                    <dt>全员羁绊</dt>
                    <dd>{formatSigned(offer.belongingChange)}</dd>
                  </div>
                </dl>
                <div className="career-button-row">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      reportMutation(acceptCommercialOffer(offer.id))
                    }
                    disabled={
                      game.status !== "active" ||
                      offer.expiresAtMonth < currentMonth
                    }
                    aria-label={`接受${offer.title}`}
                  >
                    接受合作
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      reportMutation(declineCommercialOffer(offer.id))
                    }
                    disabled={
                      game.status !== "active" ||
                      offer.expiresAtMonth < currentMonth
                    }
                    aria-label={`拒绝${offer.title}`}
                  >
                    婉拒
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="career-contract-offers-title">
        <div className="career-section-heading">
          <div>
            <p className="career-kicker">LABEL OFFERS</p>
            <h3 id="career-contract-offers-title">厂牌邀约</h3>
          </div>
          {game.activeContract && (
            <StatusBadge tone="warning">已有合约，不能重复签约</StatusBadge>
          )}
        </div>
        {game.month.contractOffers.length === 0 ? (
          <div className="career-empty career-empty--compact">
            <VinylRecordIcon size={22} weight="duotone" aria-hidden="true" />
            <div>
              <strong>本月没有新的厂牌邀约</strong>
              <p>已发行作品、口碑与人气会影响厂牌出现。</p>
            </div>
          </div>
        ) : (
          <div className="career-card-grid">
            {game.month.contractOffers.map((offer) => (
              <article className="career-contract-offer" key={offer.id}>
                <div>
                  <StatusBadge
                    tone={offer.kind === "majorLabel" ? "accent" : "info"}
                  >
                    {offer.kind === "majorLabel" ? "大型唱片公司" : "小型厂牌"}
                  </StatusBadge>
                  <h4>{offer.title}</h4>
                </div>
                <dl className="career-metrics">
                  <div>
                    <dt>签约金</dt>
                    <dd>{formatCurrency(offer.signingBonus)}</dd>
                  </div>
                  <div>
                    <dt>期限</dt>
                    <dd>{offer.durationMonths} 个月</dd>
                  </div>
                  <div>
                    <dt>发行义务</dt>
                    <dd>{offer.albumsRequired} 张专辑</dd>
                  </div>
                  <div>
                    <dt>邀约截止</dt>
                    <dd>第 {offer.expiresAtMonth} 月</dd>
                  </div>
                </dl>
                <p className="career-contract-warning">
                  未按时发行需要返还签约金，并降低乐队人气与口碑。
                </p>
                <div className="career-button-row">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => reportMutation(signContract(offer.id))}
                    disabled={
                      game.status !== "active" ||
                      Boolean(game.activeContract) ||
                      offer.expiresAtMonth < currentMonth
                    }
                    aria-label={`签署${offer.title}`}
                  >
                    签署合约
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      reportMutation(declineContractOffer(offer.id))
                    }
                    disabled={
                      game.status !== "active" ||
                      offer.expiresAtMonth < currentMonth
                    }
                    aria-label={`拒绝${offer.title}`}
                  >
                    继续观望
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Panel
        title="乐队核心设备链"
        eyebrow="EQUIPMENT"
        description="三个槽位独立升级，同时加成作品制作与现场演出判定；换装自动按旧设备原价 50% 折价。"
        bodyClassName="career-equipment-grid"
      >
        {equipmentSlots.map((slot) => {
          const currentTier = game.equipment[slot];
          const current = equipmentOption(slot, currentTier);
          if (!current) return null;
          const currentIndex = EQUIPMENT_TIER_ORDER.indexOf(currentTier);
          const nextTier = EQUIPMENT_TIER_ORDER[currentIndex + 1] as
            | Exclude<EquipmentTier, "starter">
            | undefined;
          const next = nextTier ? equipmentOption(slot, nextTier) : undefined;
          const tradeIn = Math.round(current.price * 0.5);
          const amountDue = next ? next.price - tradeIn : 0;
          const refund = Math.round(current.price * 0.5);
          const currentArtwork = resolveEquipmentArtwork(slot, currentTier);
          const nextArtwork = nextTier
            ? resolveEquipmentArtwork(slot, nextTier)
            : undefined;

          return (
            <article
              className="career-equipment-card"
              data-slot={slot}
              data-tier={currentTier}
              key={slot}
            >
              <div className="career-equipment-card__heading">
                <span>{EQUIPMENT_SLOT_ICONS[slot]}</span>
                <div>
                  <p>{current.slotLabel}</p>
                  <h4>{current.displayName}</h4>
                </div>
                <StatusBadge tone="accent">
                  {EQUIPMENT_TIER_LABELS[currentTier]}
                </StatusBadge>
              </div>
              <div className="career-equipment-showcase">
                <ArtworkImage
                  artwork={currentArtwork}
                  className="career-equipment-art career-equipment-art--current"
                  sizes="(max-width: 48rem) 42vw, 136px"
                />
                <dl className="career-equipment-bonuses career-equipment-bonuses--stacked">
                  <div>
                    <dt>作品判定</dt>
                    <dd>+{current.hiddenModifiers.albumCheckBonus}</dd>
                  </div>
                  <div>
                    <dt>演出判定</dt>
                    <dd>+{current.hiddenModifiers.performanceCheckBonus}</dd>
                  </div>
                  <div>
                    <dt>排练收益</dt>
                    <dd>+{current.hiddenModifiers.trainingCheckBonus}</dd>
                  </div>
                </dl>
              </div>
              {next && nextTier && nextArtwork ? (
                <div className="career-upgrade-preview">
                  <div className="career-upgrade-preview__head">
                    <ArtworkImage
                      artwork={nextArtwork}
                      className="career-equipment-art career-equipment-art--upgrade"
                      sizes="80px"
                    />
                    <div className="career-upgrade-preview__copy">
                      <span>下一档 · {next.tierLabel}</span>
                      <strong>{next.displayName}</strong>
                      <small>
                        标价 {formatCurrency(next.price)}，旧设备折价{" "}
                        {formatCurrency(tradeIn)}
                      </small>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => reportMutation(buyEquipment(slot, nextTier))}
                    disabled={
                      game.status !== "active" || game.band.funds < amountDue
                    }
                    title={
                      game.band.funds < amountDue ? "公共资金不足" : undefined
                    }
                    aria-label={`将${current.slotLabel}升级到${next.tierLabel}`}
                  >
                    换装，实付 {formatCurrency(amountDue)}
                  </Button>
                </div>
              ) : (
                <div className="career-top-tier">
                  <StarIcon size={18} weight="fill" aria-hidden="true" />
                  已达到顶级设备
                </div>
              )}
              <div className="career-equipment-rack-block">
                <p className="career-equipment-rack__label">
                  {current.slotLabel}四档藏品图鉴
                </p>
                <ol
                  className="career-equipment-rack"
                  aria-label={`${current.slotLabel}四档设备图鉴`}
                >
                  {EQUIPMENT_TIER_ORDER.map((tier, tierIndex) => {
                    const tierOption = equipmentOption(slot, tier);
                    if (!tierOption) return null;
                    const tierState =
                      tierIndex === currentIndex
                        ? "current"
                        : tierIndex < currentIndex
                          ? "owned"
                          : tierIndex === currentIndex + 1
                            ? "next"
                            : "locked";
                    return (
                      <li
                        key={tierOption.id}
                        className="career-equipment-rack__item"
                        data-tier-state={tierState}
                        title={`${tierOption.tierLabel} · ${tierOption.displayName}（${
                          tierOption.price > 0
                            ? formatCurrency(tierOption.price)
                            : "初始配置"
                        }）`}
                      >
                        <ArtworkImage
                          artwork={resolveEquipmentArtwork(slot, tier)}
                          className="career-equipment-art career-equipment-art--rack"
                          decorative
                          sizes="68px"
                        />
                        <span>{EQUIPMENT_TIER_LABELS[tier]}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <Button
                variant="ghost"
                size="sm"
                fullWidth
                onClick={() => reportMutation(sellEquipment(slot))}
                disabled={currentTier === "starter" || game.status !== "active"}
                aria-label={`出售当前${current.slotLabel}`}
              >
                {currentTier === "starter"
                  ? "入门设备不可出售"
                  : `出售并回款 ${formatCurrency(refund)}`}
              </Button>
            </article>
          );
        })}
      </Panel>
    </div>
  );
}
