import {
  ArrowClockwiseIcon,
  ChatsCircleIcon,
  LightbulbIcon,
  SparkleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { Button, StatusBadge } from "../../components";
import { ACTIONS } from "../../data/actions";
import {
  albumStepStudioCost,
  MAX_INSPIRATIONS,
  selectBandRank,
  selectCurrentEra,
  selectTeamTalentSummary,
  STYLE_MODIFIERS,
  summarizeBandChemistryBonuses,
  type ActionCommand,
  type CoreActionId,
  type GameState,
  type SurpriseActionInstance,
} from "../../domain";
import { BandStageBanner } from "./BandStageBanner";
import {
  ACTION_ICONS,
  actionButtonLabel,
  actionCostLabel,
  actionCostPips,
  actionIsDisabled,
  describeRoutinePlan,
  formatCurrency,
  GROUP_CHAT_CATEGORY_LABELS,
  RARITY_LABELS,
  ROLE_SHORT_LABELS,
  WORK_KIND_LABELS,
  WorkstationPortrait,
} from "./workstationHelpers";

export interface OverviewWorkspaceProps {
  game: GameState;
  onOpenCompose: () => void;
  onOpenRelease: () => void;
  onAdvanceWork: () => void;
  onExecuteCoreAction: (command: ActionCommand) => void;
  onOpenPerformances: () => void;
  onExecuteSurprise: (templateId: string) => void;
  onRepeatRoutine: () => void;
  onSelectMember?: (memberId: string) => void;
}

function ActionCostBadge({
  actionId,
  game,
}: {
  actionId: CoreActionId;
  game: GameState;
}) {
  const isWorkReady =
    actionId === "composeWork" &&
    game.activeWork !== null &&
    game.activeWork.stepsCompleted >= game.activeWork.totalSteps;
  const { min, max } = isWorkReady
    ? { min: 0, max: 0 }
    : actionCostPips(actionId);
  const label = actionCostLabel(actionId, game);

  return (
    <span
      className="ws-action-cost"
      data-ready={isWorkReady}
      aria-label={`消耗 ${label}`}
    >
      {!isWorkReady && (
        <span className="ws-action-cost__pips" aria-hidden="true">
          {[1, 2, 3].map((pip) => (
            <i
              key={pip}
              data-state={
                pip <= min ? "required" : pip <= max ? "optional" : "empty"
              }
            />
          ))}
        </span>
      )}
      <span className="ws-action-cost__text">{label}</span>
    </span>
  );
}

function surpriseEffectChips(card: SurpriseActionInstance): Array<{
  label: string;
  tone?: "positive" | "warning" | "accent";
}> {
  const chips: Array<{ label: string; tone?: "positive" | "warning" | "accent" }> =
    [];
  if (card.effects.funds && card.effects.funds > 0) {
    chips.push({
      label: `收入 +${formatCurrency(card.effects.funds)}`,
      tone: "positive",
    });
  }
  if (card.effects.creativity) {
    chips.push({
      label: `创作 ${card.effects.creativity > 0 ? "+" : ""}${card.effects.creativity}`,
      tone: card.effects.creativity > 0 ? "positive" : "warning",
    });
  }
  if (card.effects.musicianship) {
    chips.push({
      label: `演奏 ${card.effects.musicianship > 0 ? "+" : ""}${card.effects.musicianship}`,
      tone: card.effects.musicianship > 0 ? "positive" : "warning",
    });
  }
  if (card.effects.popularity) {
    chips.push({
      label: `人气 ${card.effects.popularity > 0 ? "+" : ""}${card.effects.popularity}`,
      tone: card.effects.popularity > 0 ? "positive" : "warning",
    });
  }
  if (card.effects.reputation) {
    chips.push({
      label: `口碑 ${card.effects.reputation > 0 ? "+" : ""}${card.effects.reputation}`,
      tone: card.effects.reputation > 0 ? "positive" : "warning",
    });
  }
  if (card.effects.socialContacts) {
    chips.push({
      label: `人脉 +${card.effects.socialContacts}`,
      tone: "positive",
    });
  }
  if (card.effects.bondAll) {
    chips.push({
      label: `全员羁绊 ${card.effects.bondAll > 0 ? "+" : ""}${card.effects.bondAll}`,
      tone: card.effects.bondAll > 0 ? "positive" : "warning",
    });
  }
  if (card.effects.dropInspirationRarity) {
    chips.push({
      label: `必掉${RARITY_LABELS[card.effects.dropInspirationRarity]}灵感`,
      tone: "accent",
    });
  }
  if (card.energyDelta !== 0) {
    chips.push({
      label: `精力 ${card.energyDelta > 0 ? "+" : ""}${card.energyDelta}`,
      tone: card.energyDelta > 0 ? "positive" : "warning",
    });
  }
  return chips;
}

function SurpriseActionCard({
  card,
  game,
  onExecute,
}: {
  card: SurpriseActionInstance;
  game: GameState;
  onExecute: (templateId: string) => void;
}) {
  const used = game.month.usedSurpriseActionIds.includes(card.templateId);
  const notEnoughAp = game.month.actionPointsRemaining < card.apCost;
  const notEnoughFunds = card.fundsCost > 0 && game.band.funds < card.fundsCost;
  const blockedByShow = game.month.activePerformance !== null;
  const disabled =
    game.status !== "active" ||
    used ||
    notEnoughAp ||
    notEnoughFunds ||
    blockedByShow;

  let buttonLabel = `把握机缘 (-${card.apCost} AP)`;
  if (used) buttonLabel = "本月已体验";
  else if (blockedByShow) buttonLabel = "演出进行中";
  else if (notEnoughAp) buttonLabel = `需要 ${card.apCost} AP`;
  else if (notEnoughFunds) buttonLabel = "预付资金不足";

  const chips = surpriseEffectChips(card);

  return (
    <article
      className="ws-surprise-card"
      data-used={used}
      aria-label={`限定机缘：${card.title}`}
    >
      <div className="ws-surprise-card__head">
        <div className="ws-surprise-card__badges">
          <StatusBadge
            tone="accent"
            icon={<SparkleIcon size={12} weight="fill" aria-hidden="true" />}
          >
            {card.badge}
          </StatusBadge>
          {card.fundsCost > 0 && (
            <StatusBadge
              tone={notEnoughFunds ? "danger" : "warning"}
              icon={
                notEnoughFunds ? (
                  <WarningCircleIcon size={12} weight="fill" aria-hidden="true" />
                ) : undefined
              }
            >
              预付 {formatCurrency(card.fundsCost)}
            </StatusBadge>
          )}
        </div>
        <span className="ws-action-cost" aria-label={`消耗 ${card.apCost} AP`}>
          <span className="ws-action-cost__pips" aria-hidden="true">
            {[1, 2, 3].map((pip) => (
              <i
                key={pip}
                data-state={pip <= card.apCost ? "required" : "empty"}
              />
            ))}
          </span>
          <span className="ws-action-cost__text">{card.apCost} AP</span>
        </span>
      </div>

      <h4 className="ws-surprise-card__title">{card.title}</h4>
      <p className="ws-surprise-card__desc">{card.description}</p>

      <div className="ws-surprise-card__effects">
        {chips.map((chip) => (
          <span key={chip.label} data-tone={chip.tone ?? "neutral"}>
            {chip.label}
          </span>
        ))}
      </div>

      <div className="ws-surprise-card__footer">
        <Button
          size="sm"
          variant={used ? "ghost" : "primary"}
          fullWidth
          disabled={disabled}
          onClick={() => onExecute(card.templateId)}
        >
          {buttonLabel}
        </Button>
      </div>
    </article>
  );
}

export function OverviewWorkspace({
  game,
  onOpenCompose,
  onOpenRelease,
  onAdvanceWork,
  onExecuteCoreAction,
  onOpenPerformances,
  onExecuteSurprise,
  onRepeatRoutine,
  onSelectMember,
}: OverviewWorkspaceProps) {
  const rank = selectBandRank(game);
  const era = selectCurrentEra(game);
  const teamTalents = selectTeamTalentSummary(game);
  const chemistry = summarizeBandChemistryBonuses(game.members);
  const styleMod = STYLE_MODIFIERS[game.band.genre];

  // Exact rank-scaled sideGig payout preview matching executeSideGig
  const [minBase, maxBase] = rank.sideGigPayoutRange;
  const talentSideGigMult = 1 + teamTalents.sideGigPayoutBonusPercent / 100;
  const eraSideGigMult = 0.55 + 0.45 * era.marketMultipliers.commercialOffer;
  const sideGigMin = Math.max(
    minBase,
    Math.round((minBase * talentSideGigMult * eraSideGigMult) / 100) * 100,
  );
  const sideGigMax = Math.max(
    sideGigMin,
    Math.round((maxBase * talentSideGigMult * eraSideGigMult) / 100) * 100,
  );

  const promotePopGain =
    6 +
    styleMod.promotionPopularity +
    chemistry.promotionPopularity +
    (game.activeContract?.promotionBonus ?? 0);
  const networkContactsGain = Math.round(
    12 * (1 + chemistry.socialContactsBonus),
  );
  const rehearsalMusGain = 5 + teamTalents.rehearsalMusicianshipBonus;
  const hangoutEnergyGain = 35 + teamTalents.hangoutEnergyBonus;
  const hangoutBondGain =
    5 + teamTalents.hangoutBondBonus + chemistry.teamBuildingBelonging;

  const activeWork = game.activeWork;
  const isWorkReady =
    activeWork !== null && activeWork.stepsCompleted >= activeWork.totalSteps;
  const workStudioCost = activeWork ? albumStepStudioCost(game, activeWork) : 0;

  const canRepeatRoutine =
    game.status === "active" &&
    game.band.lastRoutinePlan.length > 0 &&
    game.month.actionPointsRemaining === 3 &&
    game.month.activePerformance === null &&
    !game.financialCrisis.active;

  const routineSummary =
    game.band.lastRoutinePlan.length > 0
      ? describeRoutinePlan(game.band.lastRoutinePlan)
      : "上月执行固定行动后可一键沿用";

  const groupChat = game.month.groupChatMessage;
  const groupChatSpeaker = groupChat
    ? game.members.find((member) => member.id === groupChat.memberId) ?? null
    : null;

  const surpriseCards = game.month.monthlySurpriseActions;
  const remainingSurprises = surpriseCards.filter(
    (card) => !game.month.usedSurpriseActionIds.includes(card.templateId),
  ).length;

  const promoteUsed = game.month.usedActions.includes("promoteNetwork");
  const promoteBlocked =
    game.status !== "active" ||
    game.month.activePerformance !== null ||
    promoteUsed ||
    game.month.actionPointsRemaining < 1;

  const actionById = Object.fromEntries(
    ACTIONS.map((action) => [action.id, action]),
  ) as Record<CoreActionId, (typeof ACTIONS)[number]>;

  return (
    <div className="ws-page-stack">
      <BandStageBanner game={game} onSelectMember={onSelectMember} />

      {groupChat && groupChatSpeaker && (
        <aside className="ws-group-chat-bar" aria-label="乐队群聊气泡">
          <WorkstationPortrait member={groupChatSpeaker} size="sm" />
          <div className="ws-group-chat-bar__body">
            <div className="ws-group-chat-bar__meta">
              <ChatsCircleIcon size={14} weight="fill" aria-hidden="true" />
              <strong>{groupChatSpeaker.name}</strong>
              <span>{ROLE_SHORT_LABELS[groupChatSpeaker.role]}</span>
              <StatusBadge tone="accent" showIcon={false}>
                乐队群聊 · {GROUP_CHAT_CATEGORY_LABELS[groupChat.category]}
              </StatusBadge>
            </div>
            <p>“{groupChat.text}”</p>
          </div>
        </aside>
      )}

      {surpriseCards.length > 0 && (
        <section
          className="ws-surprise-section"
          aria-labelledby="ws-surprise-heading"
        >
          <header className="ws-action-section__header">
            <div>
              <h3 id="ws-surprise-heading">本月限定机缘卡</h3>
              <p>贴合当前音乐时代与乐队咖位的限时奇遇，错过本月即刷新。</p>
            </div>
            <StatusBadge
              tone={remainingSurprises > 0 ? "accent" : "neutral"}
              showIcon={false}
            >
              {remainingSurprises}/{surpriseCards.length} 可把握
            </StatusBadge>
          </header>

          <div className="ws-surprise-grid">
            {surpriseCards.map((card) => (
              <SurpriseActionCard
                key={card.templateId}
                card={card}
                game={game}
                onExecute={onExecuteSurprise}
              />
            ))}
          </div>
        </section>
      )}

      <section
        className="ws-action-section"
        aria-labelledby="ws-core-actions-heading"
      >
        <header className="ws-action-section__header ws-action-section__header--with-tool">
          <div>
            <h3 id="ws-core-actions-heading">6 大核心行动</h3>
            <p>高杠杆月度排程，单次点击直出体感成长与灵感掉落。</p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            icon={
              <ArrowClockwiseIcon size={15} weight="bold" aria-hidden="true" />
            }
            disabled={!canRepeatRoutine}
            title={
              game.band.lastRoutinePlan.length > 0
                ? `沿用上月安排：${routineSummary}（遇事件、作品完工或精力低于 25 自动停下）`
                : routineSummary
            }
            onClick={onRepeatRoutine}
          >
            沿用上月常规安排
          </Button>
        </header>

        <div className="ws-core-action-grid">
          {/* 1. 写歌 / 制作 */}
          <article
            className="ws-action-card"
            data-used={
              !isWorkReady && game.month.usedActions.includes("composeWork")
            }
            data-ready={isWorkReady}
            data-category="creation"
          >
            <div className="ws-action-card__head">
              <div className="ws-action-card__identity">
                <span className="ws-action-card__icon" aria-hidden="true">
                  {ACTION_ICONS.composeWork}
                </span>
                <h4>{actionById.composeWork.label}</h4>
              </div>
              <ActionCostBadge actionId="composeWork" game={game} />
            </div>

            {activeWork ? (
              <div className="ws-work-mini-progress">
                <div className="ws-work-mini-progress__head">
                  <strong>
                    {WORK_KIND_LABELS[activeWork.kind]}《{activeWork.workingTitle}》
                  </strong>
                  <span className="bb-mono-number">
                    {activeWork.stepsCompleted}/{activeWork.totalSteps} 步
                  </span>
                </div>
                <div className="ws-work-mini-progress__bar" aria-hidden="true">
                  <span
                    style={{
                      width: `${Math.round(
                        (activeWork.stepsCompleted / activeWork.totalSteps) *
                          100,
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <p className="ws-action-card__desc">
                投入灵感词条与主创队友，单曲 2 步快测、专辑 4 步冲榜。
              </p>
            )}

            <div className="ws-action-card__effects">
              {isWorkReady ? (
                <>
                  <span data-tone="accent">已完工 · 0 AP 立刻开盲盒</span>
                  <span>解锁评分、榜单与热评墙</span>
                </>
              ) : activeWork ? (
                <>
                  <span>进度 +1 步 · 创作/演奏成长</span>
                  {workStudioCost > 0 && (
                    <span data-tone="warning">
                      棚时费 {formatCurrency(workStudioCost)}
                    </span>
                  )}
                  <span>精力 -10</span>
                </>
              ) : (
                <>
                  <span data-tone="accent">
                    <LightbulbIcon size={11} weight="fill" aria-hidden="true" />{" "}
                    灵感 {game.band.inspirations.length}/{MAX_INSPIRATIONS}
                  </span>
                  <span>单曲免费 2 步</span>
                  <span>精力 -8</span>
                </>
              )}
            </div>

            <div className="ws-action-card__footer">
              <Button
                size="sm"
                variant={isWorkReady ? "primary" : "secondary"}
                fullWidth
                disabled={actionIsDisabled("composeWork", game)}
                onClick={() => {
                  if (isWorkReady) {
                    onOpenRelease();
                  } else if (activeWork) {
                    onAdvanceWork();
                  } else {
                    onOpenCompose();
                  }
                }}
              >
                {actionButtonLabel("composeWork", game)}
              </Button>
            </div>
          </article>

          {/* 2. 乐队排练 */}
          <article
            className="ws-action-card"
            data-used={game.month.usedActions.includes("rehearsal")}
            data-category="creation"
          >
            <div className="ws-action-card__head">
              <div className="ws-action-card__identity">
                <span className="ws-action-card__icon" aria-hidden="true">
                  {ACTION_ICONS.rehearsal}
                </span>
                <h4>{actionById.rehearsal.label}</h4>
              </div>
              <ActionCostBadge actionId="rehearsal" game={game} />
            </div>

            <p className="ws-action-card__desc">
              反锁排练室门死磕律动与合奏，顺手把冒出的好动机记进灵感库。
            </p>

            <div className="ws-action-card__effects">
              <span data-tone="positive">演奏 +{rehearsalMusGain}</span>
              <span data-tone="positive">创作 +1</span>
              <span data-tone="accent">概率掉灵感</span>
              <span>精力 -14</span>
            </div>

            <div className="ws-action-card__footer">
              <Button
                size="sm"
                variant="secondary"
                fullWidth
                disabled={actionIsDisabled("rehearsal", game)}
                onClick={() => onExecuteCoreAction({ type: "rehearsal" })}
              >
                {actionButtonLabel("rehearsal", game)}
              </Button>
            </div>
          </article>

          {/* 3. 登台演出 */}
          <article
            className="ws-action-card"
            data-used={game.month.usedActions.includes("liveShow")}
            data-category="stage"
          >
            <div className="ws-action-card__head">
              <div className="ws-action-card__identity">
                <span className="ws-action-card__icon" aria-hidden="true">
                  {ACTION_ICONS.liveShow}
                </span>
                <h4>{actionById.liveShow.label}</h4>
              </div>
              <ActionCostBadge actionId="liveShow" game={game} />
            </div>

            <p className="ws-action-card__desc">
              接下本月场馆邀约或自主办场，支持「亲自盯场 (Encore)」与「一键速演」。
            </p>

            <div className="ws-action-card__effects">
              <span data-tone="accent">
                {game.month.performanceInvitations.length > 0
                  ? `本月 ${game.month.performanceInvitations.length} 份邀约`
                  : "可自主办场"}
              </span>
              <span>亲自盯场 / 速演</span>
              <span>精力 -18~28</span>
            </div>

            <div className="ws-action-card__footer">
              <Button
                size="sm"
                variant="primary"
                fullWidth
                disabled={actionIsDisabled("liveShow", game)}
                onClick={onOpenPerformances}
              >
                {actionButtonLabel("liveShow", game)}
              </Button>
            </div>
          </article>

          {/* 4. 宣发 / 混圈（内联双按钮） */}
          <article
            className="ws-action-card"
            data-used={promoteUsed}
            data-category="management"
          >
            <div className="ws-action-card__head">
              <div className="ws-action-card__identity">
                <span className="ws-action-card__icon" aria-hidden="true">
                  {ACTION_ICONS.promoteNetwork}
                </span>
                <h4>{actionById.promoteNetwork.label}</h4>
              </div>
              <ActionCostBadge actionId="promoteNetwork" game={game} />
            </div>

            <p className="ws-action-card__desc">
              花钱买推广猛冲人气，或零成本混演出圈攒人脉、撬动额外商演邀约。
            </p>

            <div className="ws-action-card__effects">
              <span data-tone="positive">推广：人气 +{promotePopGain}</span>
              <span data-tone="positive">
                混圈：人脉 +{networkContactsGain} / 口碑 +2
              </span>
              <span>精力 -6</span>
            </div>

            <div className="ws-action-card__footer">
              {promoteUsed ? (
                <Button size="sm" variant="secondary" fullWidth disabled>
                  本月已执行
                </Button>
              ) : (
                <div className="ws-dual-action-row">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={promoteBlocked || game.band.funds < 1_000}
                    title={
                      game.band.funds < 1_000
                        ? "买推广需要 ¥1,000，当前资金不足"
                        : `消耗 ¥1,000，人气 +${promotePopGain}`
                    }
                    onClick={() =>
                      onExecuteCoreAction({
                        type: "promoteNetwork",
                        mode: "promote",
                      })
                    }
                  >
                    买推广 ¥1,000
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={promoteBlocked}
                    title={`免费混圈：人脉 +${networkContactsGain}、口碑 +2，有概率当场拿到新邀约`}
                    onClick={() =>
                      onExecuteCoreAction({
                        type: "promoteNetwork",
                        mode: "network",
                      })
                    }
                  >
                    混圈 ¥0
                  </Button>
                </div>
              )}
            </div>
          </article>

          {/* 5. 接活赚钱 */}
          <article
            className="ws-action-card"
            data-used={game.month.usedActions.includes("sideGig")}
            data-category="management"
          >
            <div className="ws-action-card__head">
              <div className="ws-action-card__identity">
                <span className="ws-action-card__icon" aria-hidden="true">
                  {ACTION_ICONS.sideGig}
                </span>
                <h4>{actionById.sideGig.label}</h4>
              </div>
              <ActionCostBadge actionId="sideGig" game={game} />
            </div>

            <p className="ws-action-card__desc">
              按「{rank.title}」身价接暖场、代录或商配外快，稳稳把现金打进公共账户。
            </p>

            <div className="ws-action-card__effects">
              <span data-tone="positive">
                预计 {formatCurrency(sideGigMin)}–{formatCurrency(sideGigMax)}
              </span>
              <span data-tone="accent">概率掉灵感</span>
              <span>精力 -16</span>
            </div>

            <div className="ws-action-card__footer">
              <Button
                size="sm"
                variant="secondary"
                fullWidth
                disabled={actionIsDisabled("sideGig", game)}
                onClick={() => onExecuteCoreAction({ type: "sideGig" })}
              >
                {actionButtonLabel("sideGig", game)}
              </Button>
            </div>
          </article>

          {/* 6. 聚餐休整 */}
          <article
            className="ws-action-card"
            data-used={game.month.usedActions.includes("hangoutRest")}
            data-category="management"
          >
            <div className="ws-action-card__head">
              <div className="ws-action-card__identity">
                <span className="ws-action-card__icon" aria-hidden="true">
                  {ACTION_ICONS.hangoutRest}
                </span>
                <h4>{actionById.hangoutRest.label}</h4>
              </div>
              <ActionCostBadge actionId="hangoutRest" game={game} />
            </div>

            <p className="ws-action-card__desc">
              去老地方吃顿宵夜回血、修复焦躁心态、清空队内摩擦并触发群聊段子。
            </p>

            <div className="ws-action-card__effects">
              <span data-tone="positive">精力 +{hangoutEnergyGain}</span>
              <span data-tone="positive">全员羁绊 +{hangoutBondGain}</span>
              <span data-tone="accent">乐队群聊</span>
            </div>

            <div className="ws-action-card__footer">
              <Button
                size="sm"
                variant="secondary"
                fullWidth
                disabled={actionIsDisabled("hangoutRest", game)}
                onClick={() => onExecuteCoreAction({ type: "hangoutRest" })}
              >
                {actionButtonLabel("hangoutRest", game)}
              </Button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
