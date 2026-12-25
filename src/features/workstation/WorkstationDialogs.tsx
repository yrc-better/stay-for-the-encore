import {
  ArrowRightIcon,
  CalendarBlankIcon,
  ChatsCircleIcon,
  ClockCountdownIcon,
  CurrencyCnyIcon,
  FloppyDiskIcon,
  LightningIcon,
  ListChecksIcon,
  PaperPlaneTiltIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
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
import {
  operatingCostForVenueLevel,
  selectTeammates,
  type ActionFeedback,
  type ActionId,
  type GameState,
  type MemberStatKey,
  type MonthSummary,
  type VenueLevel,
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
  actionButtonLabel,
  actionIsDisabled,
  BAND_TRAINING_STATS,
  feedbackTone,
  formatCurrency,
  MEMBER_STAT_LABELS,
  PERSONAL_TRAINING_STATS,
  presentFeedbackEffects,
  ROLE_LABELS,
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
      description="从成立、行动、专辑到现场，已经发生的经历都会保存在这里。"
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
                  {entry.type === "album"
                    ? "专辑"
                    : entry.type === "performance"
                      ? "演出"
                      : entry.type === "milestone"
                        ? "里程碑"
                        : entry.type === "month"
                          ? "月度"
                          : entry.type === "event"
                            ? "事件"
                            : entry.type === "contract"
                              ? "合约"
                              : entry.type === "commercial"
                                ? "商业"
                                : entry.type === "equipment"
                                  ? "设备"
                                  : "行动"}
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

        <section
          className="ws-action-result__changes"
          aria-labelledby={changesTitleId}
        >
          <div>
            <h3 id={changesTitleId}>状态变化</h3>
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
  return (
    <Dialog
      open
      onClose={onClose}
      title="本月动态"
      description={`第 ${game.calendar.year} 年 ${game.calendar.month} 月，回看已经发生的行动与状态变化。`}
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
              `扣除运营费（${lastMonthSummary.operatingTierLabel}）${formatCurrency(lastMonthSummary.operatingCost)}，月末余额 ${formatCurrency(lastMonthSummary.fundsAfterSettlement)}。`,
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

export function TrainingDialog({
  kind,
  game,
  selectedMemberId,
  selectedStat,
  onMemberChange,
  onStatChange,
  onClose,
  onConfirm,
  error,
}: {
  kind: "personal" | "band";
  game: GameState;
  selectedMemberId: string;
  selectedStat: MemberStatKey;
  onMemberChange: (memberId: string) => void;
  onStatChange: (stat: MemberStatKey) => void;
  onClose: () => void;
  onConfirm: () => void;
  error: string | null;
}) {
  const teammates = selectTeammates(game);
  const statOptions =
    kind === "personal" ? PERSONAL_TRAINING_STATS : BAND_TRAINING_STATS;
  const actionId: ActionId =
    kind === "personal" ? "personalTraining" : "bandTraining";
  const confirmDisabled =
    actionIsDisabled(actionId, game) ||
    (kind === "band" && !selectedMemberId);
  const confirmLabel = confirmDisabled
    ? actionButtonLabel(actionId, game)
    : "确认训练";

  return (
    <Dialog
      open
      onClose={onClose}
      title={kind === "personal" ? "安排个人训练" : "安排成员训练"}
      description={
        kind === "personal"
          ? "选择主角本月重点练习的一项能力。"
          : "选择一名队友和一项需要补强的能力。"
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="primary"
            onClick={onConfirm}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="ws-form">
        {error && (
          <Feedback
            tone="danger"
            role="alert"
            title="训练未完成"
            description={error}
          />
        )}
        {kind === "band" && (
          <label>
            <span>训练成员</span>
            <select
              value={selectedMemberId}
              onChange={(event) => onMemberChange(event.target.value)}
            >
              {teammates.map((member) => (
                <option value={member.id} key={member.id}>
                  {member.name}（{ROLE_LABELS[member.role]}）
                </option>
              ))}
            </select>
          </label>
        )}
        <fieldset>
          <legend>训练属性</legend>
          <div className="ws-choice-grid">
            {statOptions.map((stat) => (
              <label
                className="ws-choice"
                data-selected={selectedStat === stat}
                key={stat}
              >
                <input
                  type="radio"
                  name="training-stat"
                  value={stat}
                  checked={selectedStat === stat}
                  onChange={() => onStatChange(stat)}
                />
                <span>{MEMBER_STAT_LABELS[stat]}</span>
                <small>固定提升 +2</small>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Dialog>
  );
}

export function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog
      open
      onClose={onClose}
      title="工作站规则"
      description="这里列出每个月最常用的经营规则与快捷键。"
      size="lg"
      footer={<Button onClick={onClose}>知道了</Button>}
    >
      <div className="ws-rules-grid">
        <section>
          <LightningIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>每月三个行动点</h3>
          <p>所有个人行动和乐队行动共享行动点，同一种行动当月只能安排一次。</p>
        </section>
        <section>
          <CalendarBlankIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>月末自动结算</h3>
          <p>队友状态自然恢复一级，扣除运营费，并处理沉寂、人气与危机期限。</p>
        </section>
        <section>
          <VinylRecordIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>一张专辑一张专辑发行</h3>
          <p>同一时间只能制作一张专辑，达到100%后需要另用一次行动正式发行。</p>
        </section>
        <section>
          <UsersThreeIcon size={22} weight="duotone" aria-hidden="true" />
          <h3>阵容始终固定</h3>
          <p>
            五名成员不会被替换。按 1–5 切换页面，按 E 结束本月（余点为 0 时直接结算）。
          </p>
        </section>
      </div>
    </Dialog>
  );
}

export function EndMonthConfirmDialog({
  remainingActionPoints,
  unlockedVenueLevel = 1,
  onClose,
  onConfirm,
}: {
  remainingActionPoints: number;
  unlockedVenueLevel?: VenueLevel;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const operatingTier = operatingCostForVenueLevel(unlockedVenueLevel);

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
              {remainingActionPoints} 点，将在月末用于恢复主角状态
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
            <strong>队友自然恢复</strong>
            <small>四名队友状态自动恢复一级</small>
          </span>
        </div>
      </div>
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
      description="管理存档、乐队生涯和游戏反馈。"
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
            icon={
              <FloppyDiskIcon size={16} weight="bold" aria-hidden="true" />
            }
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
            <p>根据真实专辑、演出、成员和资金生成最终总结。</p>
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
