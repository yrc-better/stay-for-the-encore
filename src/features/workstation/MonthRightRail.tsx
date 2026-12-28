import {
  ArrowRightIcon,
  CalendarBlankIcon,
  ChatsCircleIcon,
  EnvelopeOpenIcon,
  LightbulbIcon,
  ListChecksIcon,
  MicrophoneStageIcon,
  ReceiptIcon,
  VinylRecordIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { countMonthOpportunities } from "../../app/MonthOpportunityDialog";
import { Button, Feedback, StatusBadge } from "../../components";
import {
  operatingCostForRankLevel,
  type GameState,
  type MonthSummary,
} from "../../domain";
import {
  ACTION_ICONS,
  feedbackTone,
  formatCurrency,
  presentFeedbackEffects,
  RARITY_LABELS,
  type BandHubSubTab,
  type WorkstationPage,
} from "./workstationHelpers";

export interface MonthRightRailProps {
  game: GameState;
  lastError: string | null;
  lastMonthSummary: MonthSummary | null;
  onJumpToPage: (page: WorkstationPage, bandSubTab?: BandHubSubTab) => void;
  onOpenOpportunitiesModal: () => void;
  onOpenDynamicsModal: () => void;
  onOpenSettlementModal: () => void;
  onEndMonth: () => void;
}

const MAX_INLINE_FEED_ITEMS = 3;

export function MonthRightRail({
  game,
  lastError,
  lastMonthSummary,
  onJumpToPage,
  onOpenOpportunitiesModal,
  onOpenDynamicsModal,
  onOpenSettlementModal,
  onEndMonth,
}: MonthRightRailProps) {
  const opportunityCount = countMonthOpportunities(game);
  const recentFeedback = [...game.month.feedback].reverse();
  const visibleFeedback = recentFeedback.slice(0, MAX_INLINE_FEED_ITEMS);
  const hasMoreFeedback = recentFeedback.length > MAX_INLINE_FEED_ITEMS;
  const operatingTier = operatingCostForRankLevel(game.band.rankLevel);

  const crises = [
    ...(game.band.energy < 25
      ? [
          {
            id: "low-energy",
            title: "全队精力告急",
            detail: `当前精力 ${Math.round(game.band.energy)}/100，建议聚餐休整回血`,
          },
        ]
      : []),
    ...(game.activeContract
      ? [
          {
            id: "contract",
            title: "合约交付",
            detail: `第 ${game.activeContract.deadlineMonth} 月截止，已交付 ${game.activeContract.albumsDelivered}/${game.activeContract.albumsRequired} 张`,
          },
        ]
      : []),
    ...(game.financialCrisis.active
      ? [
          {
            id: "financial",
            title: "财务危机",
            detail: `剩余 ${game.financialCrisis.monthsRemaining} 个月`,
          },
        ]
      : []),
    ...game.belongingCrises.map((crisis) => ({
      id: crisis.memberId,
      title: `${game.members.find((member) => member.id === crisis.memberId)?.name ?? "成员"}决裂危机`,
      detail: `剩余 ${crisis.monthsRemaining} 个月`,
    })),
  ];

  return (
    <aside className="ws-month-rail" aria-label="本月动态">
      <div className="ws-month-rail__stream">
        {crises.length > 0 && (
          <section
            className="ws-rail-card ws-rail-card--crisis"
            aria-label="限期处理"
          >
            <header className="ws-rail-card__header">
              <span>风险提醒</span>
              <StatusBadge tone="danger" showIcon={false}>
                {crises.length} 项
              </StatusBadge>
            </header>
            <div className="ws-crisis-list">
              {crises.map((crisis) => (
                <div key={crisis.id}>
                  <WarningCircleIcon size={16} weight="fill" aria-hidden="true" />
                  <span>
                    <strong>{crisis.title}</strong>
                    <small>{crisis.detail}</small>
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section
          className="ws-rail-card ws-notice-board"
          aria-label="本月通告"
        >
          <header className="ws-rail-card__header">
            <div className="ws-rail-card__title">
              <EnvelopeOpenIcon size={15} weight="duotone" aria-hidden="true" />
              <strong>本月通告</strong>
            </div>
            <div className="ws-rail-card__tools">
              <StatusBadge
                tone={opportunityCount > 0 ? "accent" : "neutral"}
                showIcon={false}
              >
                {opportunityCount} 条
              </StatusBadge>
              <button
                type="button"
                className="ws-rail-link-btn"
                onClick={onOpenOpportunitiesModal}
              >
                详情
              </button>
            </div>
          </header>

          {opportunityCount === 0 ? (
            <p className="ws-notice-board__empty">
              本月暂无新邀约，可专心排练、写歌制作、把握机缘或自主办场。
            </p>
          ) : (
            <ul className="ws-notice-list">
              {game.month.performanceInvitations.map((invitation) => (
                <li key={invitation.id} className="ws-notice-item">
                  <span className="ws-notice-item__icon" aria-hidden="true">
                    <MicrophoneStageIcon size={15} weight="duotone" />
                  </span>
                  <div className="ws-notice-item__copy">
                    <strong>{invitation.title}</strong>
                    <small>
                      {invitation.venueName} · {formatCurrency(invitation.fee)}{" "}
                      · {invitation.actionPointCost} AP
                    </small>
                  </div>
                  <button
                    type="button"
                    className="ws-notice-item__jump"
                    onClick={() => onJumpToPage("performances")}
                    aria-label={`前往演出处理${invitation.title}`}
                  >
                    去演出
                    <ArrowRightIcon size={11} weight="bold" aria-hidden="true" />
                  </button>
                </li>
              ))}

              {game.month.commercialOffers.map((offer) => (
                <li key={offer.id} className="ws-notice-item">
                  <span className="ws-notice-item__icon" aria-hidden="true">
                    <ReceiptIcon size={15} weight="duotone" />
                  </span>
                  <div className="ws-notice-item__copy">
                    <strong>{offer.title}</strong>
                    <small>
                      商业合作 · 报酬 {formatCurrency(offer.payout)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="ws-notice-item__jump"
                    onClick={() => onJumpToPage("band", "management")}
                    aria-label={`前往设备与厂牌处理${offer.title}`}
                  >
                    去处理
                    <ArrowRightIcon size={11} weight="bold" aria-hidden="true" />
                  </button>
                </li>
              ))}

              {game.month.contractOffers.map((offer) => (
                <li key={offer.id} className="ws-notice-item">
                  <span className="ws-notice-item__icon" aria-hidden="true">
                    <VinylRecordIcon size={15} weight="duotone" />
                  </span>
                  <div className="ws-notice-item__copy">
                    <strong>{offer.title}</strong>
                    <small>
                      签约金 {formatCurrency(offer.signingBonus)} ·{" "}
                      {offer.albumsRequired} 张 / {offer.durationMonths} 月
                    </small>
                  </div>
                  <button
                    type="button"
                    className="ws-notice-item__jump"
                    onClick={() => onJumpToPage("band", "management")}
                    aria-label={`前往设备与厂牌签约${offer.title}`}
                  >
                    去签约
                    <ArrowRightIcon size={11} weight="bold" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="ws-rail-card ws-live-feed"
          aria-label="本月实时动态"
          aria-live="polite"
        >
          <header className="ws-rail-card__header">
            <div className="ws-rail-card__title">
              <ListChecksIcon size={15} weight="duotone" aria-hidden="true" />
              <strong>本月动态</strong>
            </div>
            <div className="ws-rail-card__tools">
              <StatusBadge
                tone={recentFeedback.length > 0 ? "info" : "neutral"}
                showIcon={false}
              >
                {recentFeedback.length} 条
              </StatusBadge>
            </div>
          </header>

          {lastError && (
            <Feedback
              tone="danger"
              role="alert"
              title="行动未完成"
              description={lastError}
              className="ws-live-feed__error"
            />
          )}

          {visibleFeedback.length === 0 ? (
            <p className="ws-live-feed__empty">
              本月还没有执行行动。点击排练室中的限定机缘或核心行动，实时结果与掉落灵感会出现在这里。
            </p>
          ) : (
            <>
              <div className="ws-live-feed__list">
                {visibleFeedback.map((feedback, index) => {
                  const presentedEffects = presentFeedbackEffects(
                    feedback.effects,
                    game,
                  );
                  const tone = feedbackTone(feedback);
                  const sequenceNumber = recentFeedback.length - index;

                  return (
                    <article
                      key={`${feedback.actionId}-${feedback.surpriseTemplateId ?? ""}-${sequenceNumber}`}
                      className="ws-feed-item"
                      data-tone={tone}
                    >
                      <header className="ws-feed-item__head">
                        <span className="ws-feed-item__icon" aria-hidden="true">
                          {ACTION_ICONS[feedback.actionId]}
                        </span>
                        <strong>{feedback.title}</strong>
                        <span className="ws-feed-item__ap bb-mono-number">
                          {feedback.actionPointsSpent > 0
                            ? `-${feedback.actionPointsSpent} AP`
                            : "0 AP"}
                        </span>
                      </header>
                      <p className="ws-feed-item__story">
                        {feedback.messages.join(" ")}
                      </p>

                      {feedback.droppedInspiration && (
                        <div
                          className="ws-feed-item__drop"
                          data-rarity={feedback.droppedInspiration.rarity}
                        >
                          <LightbulbIcon
                            size={13}
                            weight="fill"
                            aria-hidden="true"
                          />
                          <span>
                            掉落
                            {RARITY_LABELS[feedback.droppedInspiration.rarity]}
                            灵感：「{feedback.droppedInspiration.name}」·{" "}
                            {feedback.droppedInspiration.moodTag}
                          </span>
                        </div>
                      )}

                      {feedback.groupChat && (
                        <div className="ws-feed-item__chat">
                          <ChatsCircleIcon
                            size={13}
                            weight="fill"
                            aria-hidden="true"
                          />
                          <span>
                            <strong>{feedback.groupChat.memberName}：</strong>“
                            {feedback.groupChat.text}”
                          </span>
                        </div>
                      )}

                      {presentedEffects.length > 0 && (
                        <ul className="ws-feed-item__chips">
                          {presentedEffects.map((effect) => (
                            <li
                              key={effect.key}
                              data-direction={
                                effect.amount > 0
                                  ? "up"
                                  : effect.amount < 0
                                    ? "down"
                                    : "neutral"
                              }
                            >
                              <span>{effect.label}</span>
                              <strong className="bb-mono-number">
                                {effect.value}
                              </strong>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>

              {hasMoreFeedback && (
                <button
                  type="button"
                  className="ws-live-feed__more-btn"
                  onClick={onOpenDynamicsModal}
                >
                  查看全部 ({recentFeedback.length})
                </button>
              )}
            </>
          )}
        </section>
      </div>

      <div className="ws-month-rail__footer">
        <div className="ws-month-rail__settlement-meta">
          <span
            className="ws-month-rail__tier-cost"
            title={`当前月度运营档位：${operatingTier.label}`}
          >
            <span className="ws-month-rail__tier-name">
              {operatingTier.label}
            </span>
            <strong className="bb-mono-number">
              {formatCurrency(operatingTier.cost)}/月
            </strong>
          </span>
          {lastMonthSummary && (
            <button
              type="button"
              className="ws-rail-receipt-btn"
              onClick={onOpenSettlementModal}
            >
              <ReceiptIcon size={13} weight="duotone" aria-hidden="true" />
              上月账单
            </button>
          )}
        </div>
        <Button
          variant="primary"
          size="lg"
          fullWidth
          icon={<CalendarBlankIcon size={17} weight="bold" aria-hidden="true" />}
          onClick={onEndMonth}
          disabled={game.status !== "active"}
        >
          结束本月 (E)
        </Button>
      </div>
    </aside>
  );
}
