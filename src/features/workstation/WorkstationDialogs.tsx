import {
  ArrowRightIcon,
  CalendarBlankIcon,
  ChatsCircleIcon,
  ClockCountdownIcon,
  CrownSimpleIcon,
  CurrencyCnyIcon,
  FloppyDiskIcon,
  LightbulbIcon,
  LightningIcon,
  ListChecksIcon,
  PaperPlaneTiltIcon,
  ReceiptIcon,
  SparkleIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  TrophyIcon,
  UsersThreeIcon,
  VinylRecordIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import {
  useId,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import type { AudioSettings } from "../../audio/soundEngine";
import { Button, Dialog, Feedback, StatusBadge } from "../../components";
import { getBandRankByLevel } from "../../data/eras";
import {
  operatingCostForRankLevel,
  type ActionFeedback,
  type ActiveWork,
  type BandRankLevel,
  type GameState,
  type MonthSummary,
  type TimelineEntry,
} from "../../domain";
import {
  createFeedbackSubmissionId,
  GAME_FEEDBACK_CATEGORIES,
  GAME_FEEDBACK_MESSAGE_MAX_LENGTH,
  GAME_FEEDBACK_MESSAGE_MIN_LENGTH,
  submitGameFeedback,
  type GameFeedbackCategory,
  type GameFeedbackContext,
} from "./feedback";
import {
  ACTION_ICONS,
  feedbackTone,
  formatCurrency,
  presentFeedbackEffects,
  RARITY_LABELS,
  WORK_KIND_LABELS,
} from "./workstationHelpers";

export interface GameFeedbackDraft {
  category: GameFeedbackCategory;
  message: string;
  submissionId: string | null;
  submittedAt: string | null;
  context: GameFeedbackContext | null;
}

export interface GameFeedbackStatus {
  phase: "idle" | "submitting" | "success";
  activeSubmissionId: string | null;
  fieldError: string | null;
  formError: string | null;
}

export const INITIAL_GAME_FEEDBACK_STATUS: GameFeedbackStatus = {
  phase: "idle",
  activeSubmissionId: null,
  fieldError: null,
  formError: null,
};

const TIMELINE_TYPE_LABELS: Readonly<Record<TimelineEntry["type"], string>> = {
  work: "作品",
  performance: "演出",
  milestone: "里程碑",
  month: "月度",
  event: "事件",
  contract: "合约",
  commercial: "商业",
  equipment: "设备",
  award: "大赏",
  surprise: "机缘",
  action: "行动",
};

export function HistoryDialog({
  game,
  onClose,
}: {
  game: GameState;
  onClose: () => void;
}) {
  const history = [...game.history].reverse();

  return (
    <Dialog
      open
      onClose={onClose}
      title="乐队生涯履历"
      description="从成立、作品、限定机缘、演出现场到年度大赏，走过的每一步都记录在这里。"
      size="lg"
      footer={<Button onClick={onClose}>关闭履历</Button>}
    >
      {history.length === 0 ? (
        <div className="ws-empty-line">乐队还没有留下可记录的经历。</div>
      ) : (
        <div className="ws-career-history">
          {history.map((entry) => (
            <article key={entry.id}>
              <div>
                <span>第 {entry.month} 月</span>
                <StatusBadge tone="neutral" showIcon={false}>
                  {TIMELINE_TYPE_LABELS[entry.type] ?? "行动"}
                </StatusBadge>
              </div>
              <section>
                <h3>{entry.title}</h3>
                <p>{entry.description}</p>
              </section>
            </article>
          ))}
        </div>
      )}
    </Dialog>
  );
}

function FeedbackCard({
  feedback,
  game,
}: {
  feedback: ActionFeedback;
  game: GameState;
}) {
  const presentedEffects = presentFeedbackEffects(feedback.effects, game);

  return (
    <Feedback
      tone={feedbackTone(feedback)}
      title={feedback.title}
      description={feedback.messages.join(" ")}
      changes={presentedEffects.map((effect) => ({
        label: effect.label,
        value: effect.value,
        direction:
          effect.amount > 0 ? "up" : effect.amount < 0 ? "down" : "neutral",
      }))}
    />
  );
}

export function ActionResultDialog({
  feedback,
  game,
  onContinue,
}: {
  feedback: ActionFeedback;
  game: GameState;
  onContinue: () => void;
}) {
  const changesTitleId = useId();
  const presentedEffects = presentFeedbackEffects(feedback.effects, game);

  return (
    <Dialog
      open
      onClose={() => undefined}
      closeOnBackdrop={false}
      showCloseButton={false}
      title={feedback.title}
      description={`行动结果，消耗 ${feedback.actionPointsSpent} 个行动点。`}
      size="md"
      footer={
        <Button
          variant="primary"
          icon={<ArrowRightIcon size={18} weight="bold" aria-hidden="true" />}
          iconPosition="end"
          onClick={onContinue}
        >
          继续本月
        </Button>
      }
    >
      <div className="ws-action-result" data-tone={feedbackTone(feedback)}>
        <div className="ws-action-result__story">
          <span aria-hidden="true">{ACTION_ICONS[feedback.actionId]}</span>
          <div>
            {feedback.messages.map((message, index) => (
              <p key={`${feedback.actionId}-story-${index}`}>{message}</p>
            ))}
          </div>
        </div>

        {feedback.droppedInspiration && (
          <div className="ws-feed-item__drop" data-rarity={feedback.droppedInspiration.rarity}>
            <LightbulbIcon size={15} weight="fill" aria-hidden="true" />
            <span>
              收获{RARITY_LABELS[feedback.droppedInspiration.rarity]}灵感：「
              {feedback.droppedInspiration.name}」·{" "}
              {feedback.droppedInspiration.moodTag}
            </span>
          </div>
        )}

        <section
          className="ws-action-result__changes"
          aria-labelledby={changesTitleId}
        >
          <div>
            <h3 id={changesTitleId}>数值变化</h3>
            <span>{presentedEffects.length} 项</span>
          </div>
          {presentedEffects.length > 0 ? (
            <ul>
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
                  <strong>{effect.value}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ws-action-result__unchanged">没有额外数值变化。</p>
          )}
        </section>
      </div>
    </Dialog>
  );
}

export function MonthDynamicsDialog({
  game,
  lastError,
  lastMonthSummary,
  onClose,
}: {
  game: GameState;
  lastError: string | null;
  lastMonthSummary: MonthSummary | null;
  onClose: () => void;
}) {
  const promotedRank = lastMonthSummary?.newRankLevel
    ? getBandRankByLevel(lastMonthSummary.newRankLevel)
    : null;

  return (
    <Dialog
      open
      onClose={onClose}
      title="本月动态"
      description={`第 ${game.calendar.year} 年 ${game.calendar.month} 月，回看已经发生的行动、限定机缘与灵感掉落。`}
      size="lg"
      footer={
        <Button variant="primary" onClick={onClose}>
          返回工作台
        </Button>
      }
    >
      <div className="ws-dynamics-dialog">
        {lastError && (
          <Feedback
            tone="danger"
            role="alert"
            title="最近一次行动未完成"
            description={lastError}
          />
        )}

        {lastMonthSummary && game.month.feedback.length === 0 && (
          <Feedback
            tone="info"
            title={`第 ${lastMonthSummary.completedMonth} 个月已结算`}
            description={[
              lastMonthSummary.royaltyIncome > 0
                ? `流媒体长尾版税 +${formatCurrency(lastMonthSummary.royaltyIncome)}，`
                : null,
              `扣除运营费（${lastMonthSummary.operatingTierLabel}）${formatCurrency(lastMonthSummary.operatingCost)}，月末余额 ${formatCurrency(lastMonthSummary.fundsAfterSettlement)}，精力恢复 +${lastMonthSummary.energyRecoveredBy}。`,
              promotedRank ? `咖位晋升至 ${promotedRank.level}/6 ${promotedRank.title}！` : null,
              lastMonthSummary.eraTransitionTitle,
              lastMonthSummary.contractMessage,
              lastMonthSummary.newVenueLevel
                ? `永久解锁 ${lastMonthSummary.newVenueLevel} 级场地。`
                : null,
            ]
              .filter(Boolean)
              .join(" ")}
          />
        )}

        {game.month.feedback.length > 0 ? (
          <div className="ws-dynamics-dialog__list">
            {[...game.month.feedback].reverse().map((feedback, index) => (
              <FeedbackCard
                key={`${feedback.actionId}-${index}`}
                feedback={feedback}
                game={game}
              />
            ))}
          </div>
        ) : (
          <div className="ws-dynamics__empty">
            <ListChecksIcon size={30} weight="duotone" aria-hidden="true" />
            <p>这个月还没有执行行动。</p>
          </div>
        )}
      </div>
    </Dialog>
  );
}

export function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog
      open
      onClose={onClose}
      title="工作站规则（v3.0）"
      description="快速查阅核心经营节奏与键盘快捷键。"
      size="lg"
      footer={<Button onClick={onClose}>知道了</Button>}
    >
      <div className="ws-rules-grid">
        <section>
          <LightningIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>每月 3 AP · 6 核心 + 机缘卡</h3>
          <p>
            6 大固定行动每月各限一次，另有 0–2 张贴合时代的限定机缘卡；支持一键沿用上月常规安排。
          </p>
        </section>
        <section>
          <VinylRecordIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>灵感拼歌 · 0 AP 开盲盒</h3>
          <p>
            单曲 2 步快测、专辑 4 步冲榜；指定主创队友触发天赋，完工后 0 AP 立刻发片看评分与热评墙。
          </p>
        </section>
        <section>
          <CalendarBlankIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>6 档咖位与四大音乐时代</h3>
          <p>
            每 5 年切换时代风口，每年 12 月结算年度金曲大赏；月末自动恢复精力并结算阶梯运营费与版税。
          </p>
        </section>
        <section>
          <UsersThreeIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>快捷键与双模式演出</h3>
          <p>
            演出支持「亲自盯场 (Encore)」与「一键速演」。按 1–4 切页，按 E 结束本月（AP 为 0 时直接结算）。
          </p>
        </section>
      </div>
    </Dialog>
  );
}

export function MonthSettlementDialog({
  summary,
  onClose,
}: {
  summary: MonthSummary;
  onClose: () => void;
}) {
  const nextMonthBtnRef = useRef<HTMLButtonElement>(null);
  const promotedRank = summary.newRankLevel
    ? getBandRankByLevel(summary.newRankLevel)
    : null;

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      initialFocusRef={nextMonthBtnRef}
      title="月末结算小票"
      description={`第 ${summary.completedMonth} 月已收官，核对账目与成长变化后即可开启新一个月。`}
      footer={
        <Button
          ref={nextMonthBtnRef}
          variant="primary"
          size="md"
          fullWidth
          icon={<ArrowRightIcon size={17} weight="bold" aria-hidden="true" />}
          iconPosition="end"
          onClick={onClose}
        >
          进入下个月
        </Button>
      }
    >
      <section className="ws-month-receipt ws-settlement-receipt" aria-label="月末结算小票">
        <header className="ws-month-receipt__header">
          <div>
            <ReceiptIcon size={15} weight="duotone" aria-hidden="true" />
            <strong>乐队月度账单</strong>
          </div>
          <span className="bb-mono-number">第 {summary.completedMonth} 月</span>
        </header>

        <dl className="ws-month-receipt__rows">
          {summary.royaltyIncome > 0 && (
            <div>
              <dt>流媒体版税</dt>
              <dd className="ws-month-receipt__income">
                +{formatCurrency(summary.royaltyIncome)}
              </dd>
            </div>
          )}
          <div>
            <dt>运营费（{summary.operatingTierLabel}）</dt>
            <dd className="ws-month-receipt__expense">
              -{formatCurrency(summary.operatingCost)}
            </dd>
          </div>
          <div>
            <dt>月末余额</dt>
            <dd data-negative={summary.fundsAfterSettlement < 0}>
              {formatCurrency(summary.fundsAfterSettlement)}
            </dd>
          </div>
          <div>
            <dt>人气变化</dt>
            <dd data-negative={summary.popularityDecay > 0}>
              {summary.popularityDecay > 0
                ? `沉寂衰减 -${summary.popularityDecay}`
                : "无衰减"}
            </dd>
          </div>
          <div>
            <dt>精力恢复</dt>
            <dd className="ws-month-receipt__income">
              +{summary.energyRecoveredBy}
            </dd>
          </div>
        </dl>

        {summary.eraTransitionTitle && (
          <div className="ws-month-receipt__era" role="status">
            <SparkleIcon size={14} weight="fill" aria-hidden="true" />
            <span>{summary.eraTransitionTitle}</span>
          </div>
        )}

        {promotedRank && (
          <div className="ws-month-receipt__rank" role="status">
            <CrownSimpleIcon size={14} weight="fill" aria-hidden="true" />
            <span>
              咖位晋升：{promotedRank.level}/6 {promotedRank.title}！
            </span>
          </div>
        )}

        {summary.annualAwardSummary?.awardWon && (
          <div className="ws-month-receipt__award" role="status">
            <TrophyIcon size={14} weight="fill" aria-hidden="true" />
            <span>
              年度金曲大赏：{summary.annualAwardSummary.awardWon.title}
            </span>
          </div>
        )}

        {summary.newVenueLevel && (
          <div className="ws-month-receipt__unlock">
            <SparkleIcon size={14} weight="fill" aria-hidden="true" />
            <span>永久解锁 {summary.newVenueLevel} 级场地</span>
          </div>
        )}

        {summary.contractMessage && (
          <p className="ws-month-receipt__note">{summary.contractMessage}</p>
        )}
      </section>
    </Dialog>
  );
}

export function EndMonthConfirmDialog({
  remainingActionPoints,
  rankLevel = 1,
  onClose,
  onConfirm,
}: {
  remainingActionPoints: number;
  rankLevel?: BandRankLevel;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const operatingTier = operatingCostForRankLevel(rankLevel);
  const expectedEnergyRecovery = 12 + remainingActionPoints * 8;

  return (
    <Dialog
      open
      onClose={onClose}
      title="结束本月"
      description="还有未使用的行动点。确认后会立即进行月末结算，无法撤回。"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            继续安排
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            确认结算
          </Button>
        </>
      }
    >
      <div className="ws-month-confirm">
        <div>
          <LightningIcon size={20} weight="duotone" aria-hidden="true" />
          <span>
            <strong>剩余行动点</strong>
            <small>
              {remainingActionPoints} 点，月末预计恢复全队精力 +
              {expectedEnergyRecovery}
            </small>
          </span>
        </div>
        <div>
          <CurrencyCnyIcon size={20} weight="duotone" aria-hidden="true" />
          <span>
            <strong>月度运营费（{operatingTier.label}）</strong>
            <small>{formatCurrency(operatingTier.cost)}</small>
          </span>
        </div>
        <div>
          <ClockCountdownIcon size={20} weight="duotone" aria-hidden="true" />
          <span>
            <strong>版税与心态结算</strong>
            <small>自动入账在收作品版税，并在精力充足时修复疲惫心态</small>
          </span>
        </div>
      </div>
    </Dialog>
  );
}

export function AbandonWorkDialog({
  work,
  onClose,
  onConfirm,
}: {
  work: ActiveWork;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const kindLabel = WORK_KIND_LABELS[work.kind];

  return (
    <Dialog
      open
      onClose={onClose}
      title={`放弃当前${kindLabel}`}
      description={`确认停止制作${kindLabel}《${work.workingTitle}》吗？已经投入的步数与灵感词条不会退还。`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            继续制作
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            确认放弃
          </Button>
        </>
      }
    >
      <p className="ws-dialog-warning">
        放弃后可以立即重新立项新的单曲或专辑，但当前进度（{work.stepsCompleted}/
        {work.totalSteps} 步）与已支付的棚时成本无法恢复。
      </p>
    </Dialog>
  );
}

export function SettingsDialog({
  game,
  audioSettings,
  feedbackDraft,
  feedbackStatus,
  saveMessage,
  onToggleMute,
  onVolumeChange,
  onPreviewSound,
  onFeedbackDraftChange,
  onFeedbackStatusChange,
  onSave,
  onEndCareer,
  onClose,
}: {
  game: GameState;
  audioSettings?: AudioSettings;
  feedbackDraft: GameFeedbackDraft;
  feedbackStatus: GameFeedbackStatus;
  saveMessage: string | null;
  onToggleMute?: () => void;
  onVolumeChange?: (volume: number) => void;
  onPreviewSound?: () => void;
  onFeedbackDraftChange: Dispatch<SetStateAction<GameFeedbackDraft>>;
  onFeedbackStatusChange: Dispatch<SetStateAction<GameFeedbackStatus>>;
  onSave: () => void;
  onEndCareer: () => void;
  onClose: () => void;
}) {
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [feedbackWebsite, setFeedbackWebsite] = useState("");
  const audioVolumeId = useId();
  const feedbackCategoryId = useId();
  const feedbackMessageId = useId();
  const feedbackHelperId = useId();
  const feedbackFieldErrorId = useId();
  const feedbackMessageRef = useRef<HTMLTextAreaElement>(null);

  function finishCareer() {
    onEndCareer();
    onClose();
  }

  function resetFeedbackStatus() {
    onFeedbackStatusChange((currentStatus) =>
      currentStatus.phase === "submitting"
        ? currentStatus
        : INITIAL_GAME_FEEDBACK_STATUS,
    );
  }

  async function handleFeedbackSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (feedbackStatus.phase === "submitting") {
      return;
    }

    const message = feedbackDraft.message.trim();

    if (
      message.length < GAME_FEEDBACK_MESSAGE_MIN_LENGTH ||
      message.length > GAME_FEEDBACK_MESSAGE_MAX_LENGTH
    ) {
      onFeedbackStatusChange({
        phase: "idle",
        activeSubmissionId: null,
        formError: null,
        fieldError: `请填写 ${GAME_FEEDBACK_MESSAGE_MIN_LENGTH} 到 ${GAME_FEEDBACK_MESSAGE_MAX_LENGTH} 个字符的反馈。`,
      });
      feedbackMessageRef.current?.focus();
      return;
    }

    const submissionIdentity =
      feedbackDraft.submissionId &&
      feedbackDraft.submittedAt &&
      feedbackDraft.context
        ? {
            submissionId: feedbackDraft.submissionId,
            submittedAt: feedbackDraft.submittedAt,
            context: feedbackDraft.context,
          }
        : {
            submissionId: createFeedbackSubmissionId(),
            submittedAt: new Date().toISOString(),
            context: {
              bandName: game.band.name,
              genre: game.band.genre,
              year: game.calendar.year,
              month: game.calendar.month,
            },
          };

    if (
      !feedbackDraft.submissionId ||
      !feedbackDraft.submittedAt ||
      !feedbackDraft.context
    ) {
      onFeedbackDraftChange({
        ...feedbackDraft,
        ...submissionIdentity,
      });
    }

    onFeedbackStatusChange({
      phase: "submitting",
      activeSubmissionId: submissionIdentity.submissionId,
      fieldError: null,
      formError: null,
    });

    try {
      await submitGameFeedback({
        ...submissionIdentity,
        category: feedbackDraft.category,
        message,
        website: feedbackWebsite,
      });
      onFeedbackDraftChange((currentDraft) =>
        currentDraft.submissionId === submissionIdentity.submissionId
          ? {
              category: currentDraft.category,
              message: "",
              submissionId: null,
              submittedAt: null,
              context: null,
            }
          : currentDraft,
      );
      setFeedbackWebsite("");
      onFeedbackStatusChange((currentStatus) =>
        currentStatus.activeSubmissionId === submissionIdentity.submissionId
          ? {
              phase: "success",
              activeSubmissionId: null,
              fieldError: null,
              formError: null,
            }
          : currentStatus,
      );
    } catch (error) {
      onFeedbackStatusChange((currentStatus) =>
        currentStatus.activeSubmissionId === submissionIdentity.submissionId
          ? {
              phase: "idle",
              activeSubmissionId: null,
              fieldError: null,
              formError:
                error instanceof Error
                  ? error.message
                  : "反馈暂时未能送达，请稍后再试。",
            }
          : currentStatus,
      );
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="设置"
      description="管理音效、存档、乐队生涯和游戏反馈。"
      size="md"
      closeLabel="关闭设置"
    >
      <div className="ws-settings-list" data-genre={game.band.genre}>
        {audioSettings && onToggleMute && (
          <section className="ws-settings-item ws-settings-item--audio">
            <span className="ws-settings-item__icon" aria-hidden="true">
              {audioSettings.muted ? (
                <SpeakerSlashIcon size={22} weight="duotone" />
              ) : (
                <SpeakerHighIcon size={22} weight="duotone" />
              )}
            </span>
            <div className="ws-settings-item__copy">
              <h3>音效设置</h3>
              <p>控制排练、演出结算与界面操作的内置合成器音效。</p>
              {onVolumeChange && (
                <div className="ws-settings-audio-control">
                  <label htmlFor={audioVolumeId}>音量</label>
                  <input
                    id={audioVolumeId}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={
                      audioSettings.muted
                        ? 0
                        : Math.round(audioSettings.volume * 100)
                    }
                    aria-label="音效音量"
                    onChange={(event) => {
                      onVolumeChange(Number(event.target.value) / 100);
                    }}
                    onPointerUp={() => onPreviewSound?.()}
                    onKeyUp={() => onPreviewSound?.()}
                  />
                  <span className="bb-mono-number">
                    {audioSettings.muted
                      ? "已静音"
                      : `${Math.round(audioSettings.volume * 100)}%`}
                  </span>
                </div>
              )}
            </div>
            <Button
              className="ws-settings-item__action"
              variant={audioSettings.muted ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={audioSettings.muted}
              icon={
                audioSettings.muted ? (
                  <SpeakerSlashIcon size={16} weight="bold" aria-hidden="true" />
                ) : (
                  <SpeakerHighIcon size={16} weight="bold" aria-hidden="true" />
                )
              }
              onClick={onToggleMute}
            >
              {audioSettings.muted ? "取消静音" : "静音"}
            </Button>
          </section>
        )}

        <section className="ws-settings-item ws-settings-item--feedback">
          <span className="ws-settings-item__icon" aria-hidden="true">
            <ChatsCircleIcon size={22} weight="duotone" />
          </span>
          <div className="ws-settings-item__copy">
            <h3>游戏反馈</h3>
            <p>遇到问题或有玩法建议，写下来后直接提交给开发者。</p>
          </div>

          <form
            className="ws-feedback-form"
            onSubmit={handleFeedbackSubmit}
            noValidate
          >
            <label htmlFor={feedbackCategoryId}>
              <span>反馈类型</span>
              <select
                id={feedbackCategoryId}
                value={feedbackDraft.category}
                disabled={feedbackStatus.phase === "submitting"}
                onChange={(event) => {
                  onFeedbackDraftChange({
                    ...feedbackDraft,
                    category: event.target.value as GameFeedbackCategory,
                    submissionId: null,
                    submittedAt: null,
                    context: null,
                  });
                  resetFeedbackStatus();
                }}
              >
                {GAME_FEEDBACK_CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor={feedbackMessageId}>
              <span>反馈内容</span>
              <textarea
                ref={feedbackMessageRef}
                id={feedbackMessageId}
                value={feedbackDraft.message}
                rows={5}
                maxLength={GAME_FEEDBACK_MESSAGE_MAX_LENGTH}
                disabled={feedbackStatus.phase === "submitting"}
                aria-describedby={`${feedbackHelperId}${
                  feedbackStatus.fieldError ? ` ${feedbackFieldErrorId}` : ""
                }`}
                aria-invalid={
                  feedbackStatus.fieldError ? "true" : undefined
                }
                placeholder="例如：演出收益偏低，希望场地解锁节奏更顺畅。"
                onChange={(event) => {
                  onFeedbackDraftChange({
                    ...feedbackDraft,
                    message: event.target.value,
                    submissionId: null,
                    submittedAt: null,
                    context: null,
                  });
                  resetFeedbackStatus();
                }}
              />
            </label>

            <input
              className="ws-feedback-honeypot"
              type="text"
              name="website"
              value={feedbackWebsite}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              onChange={(event) => setFeedbackWebsite(event.target.value)}
            />

            <div className="ws-feedback-form__meta" id={feedbackHelperId}>
              <span>
                内容和当前乐队进度会通过 Resend 邮件服务发送，不会公开展示，请勿填写个人敏感信息。
              </span>
              <span
                aria-label={`反馈字符数：${feedbackDraft.message.length} / ${GAME_FEEDBACK_MESSAGE_MAX_LENGTH}`}
              >
                {feedbackDraft.message.length} /{" "}
                {GAME_FEEDBACK_MESSAGE_MAX_LENGTH}
              </span>
            </div>

            {feedbackStatus.fieldError && (
              <p
                className="ws-feedback-form__message"
                id={feedbackFieldErrorId}
                role="alert"
                data-tone="danger"
              >
                {feedbackStatus.fieldError}
              </p>
            )}

            {feedbackStatus.formError && (
              <p
                className="ws-feedback-form__message"
                role="alert"
                data-tone="danger"
              >
                {feedbackStatus.formError}
              </p>
            )}

            {feedbackStatus.phase === "success" && (
              <p
                className="ws-feedback-form__message"
                role="status"
                data-tone="positive"
              >
                反馈已送达，谢谢你帮我们把游戏做得更好。
              </p>
            )}

            <div className="ws-feedback-form__actions">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={feedbackStatus.phase === "submitting"}
                loadingLabel="正在提交"
                icon={
                  <PaperPlaneTiltIcon
                    size={16}
                    weight="bold"
                    aria-hidden="true"
                  />
                }
              >
                提交反馈
              </Button>
            </div>
          </form>
        </section>

        <section className="ws-settings-item">
          <span className="ws-settings-item__icon" aria-hidden="true">
            <FloppyDiskIcon size={22} weight="duotone" />
          </span>
          <div className="ws-settings-item__copy">
            <h3>本地存档</h3>
            <p>每满 12 个月自动保存一次，也可以随时覆盖当前唯一存档。</p>
            <small role={saveMessage ? "status" : undefined}>
              {saveMessage ?? "存档保存在当前浏览器中，刷新后可以继续。"}
            </small>
          </div>
          <Button
            className="ws-settings-item__action"
            size="sm"
            icon={<FloppyDiskIcon size={16} weight="bold" aria-hidden="true" />}
            onClick={onSave}
          >
            手动保存
          </Button>
        </section>

        <section className="ws-settings-item" data-tone="danger">
          <span className="ws-settings-item__icon" aria-hidden="true">
            <WarningCircleIcon size={22} weight="duotone" />
          </span>
          <div className="ws-settings-item__copy">
            <h3>主动结束生涯</h3>
            <p>根据真实作品、演出、成员羁绊与奖项生成最终生涯档案。</p>
          </div>
          {!confirmingEnd && (
            <Button
              className="ws-settings-item__action"
              variant="danger"
              size="sm"
              onClick={() => setConfirmingEnd(true)}
              disabled={game.status !== "active"}
            >
              主动结束
            </Button>
          )}
          {confirmingEnd && (
            <div className="ws-settings-confirmation" role="alert">
              <div>
                <strong>确认立即结束当前乐队生涯吗？</strong>
                <p>进入正式结局后，当前月份不能继续操作。</p>
              </div>
              <div className="ws-settings-confirmation__actions">
                <Button
                  variant="ghost"
                  size="sm"
                  autoFocus
                  onClick={() => setConfirmingEnd(false)}
                >
                  继续经营
                </Button>
                <Button variant="danger" size="sm" onClick={finishCareer}>
                  确认结束
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Dialog>
  );
}
