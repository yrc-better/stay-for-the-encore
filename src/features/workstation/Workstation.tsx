import {
  HouseIcon,
  MicrophoneStageIcon,
  ReceiptIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  TrophyIcon,
  UsersThreeIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { MonthOpportunityDialog } from "../../app/MonthOpportunityDialog";
import {
  getAudioSettings,
  playSound,
  toggleMute,
  updateAudioSettings,
  type AudioSettings,
} from "../../audio/soundEngine";
import {
  Button,
  Dialog,
  Feedback,
  Panel,
  PROCEDURAL_ALBUM_COVER_TEMPLATES,
  StatusBadge,
  Tabs,
  Toast,
  ToastRegion,
  formatAlbumCoverId,
} from "../../components";
import { GENRES } from "../../data/genres";
import { NAME_SUGGESTIONS } from "../../data/nameSuggestions";
import {
  workReleaseFee,
  type ActionCommand,
  type ActionFeedback,
  type AlbumDirection,
  type AnnualAwardSummary,
  type GameState,
  type PerformancePlan,
  type WorkKind,
} from "../../domain";
import { useGameStore } from "../../store";
import { AlbumsPanel } from "./AlbumsPanel";
import { BandLeftRail } from "./BandLeftRail";
import { CareerManagementPanel, CareerPerformancePanel } from "./CareerPanels";
import { EndingExperience } from "./EndingExperience";
import { LiveShowModal } from "./LiveShowModal";
import { MembersPanel } from "./MembersPanel";
import { MonthRightRail } from "./MonthRightRail";
import { OverviewWorkspace } from "./OverviewWorkspace";
import {
  AbandonWorkDialog,
  ActionResultDialog,
  EndMonthConfirmDialog,
  HistoryDialog,
  INITIAL_GAME_FEEDBACK_STATUS,
  MonthDynamicsDialog,
  RulesDialog,
  SettingsDialog,
  type GameFeedbackDraft,
  type GameFeedbackStatus,
} from "./WorkstationDialogs";
import { WorkstationTopbar } from "./WorkstationTopbar";
import {
  ALBUM_DIRECTION_LABELS,
  formatCurrency,
  formatStoppedRoutineReason,
  soundCueForActionOutcome,
  WORK_KIND_LABELS,
  type WorkstationPage,
  type WorkstationSoundCue,
} from "./workstationHelpers";
import "./workstation.css";

/** Shared v4 contract with `ui-modals-v4` for AlbumsPanel (作品页). */
export interface V4AlbumsPanelProps {
  game: GameState;
  onOpenCompose: () => void;
  onAbandonWork: () => void;
  onDiscardInspiration: (instanceId: string) => void;
  onOpenRelease?: () => void;
}

/** Shared v4 contract with `ui-modals-v4` for MembersPanel (成员页). */
export interface V4MembersPanelProps {
  game: GameState;
  highlightedMemberId?: string | null;
}

/** Shared v4 contract with `ui-modals-v4` for EndingExperience. */
export interface V4EndingExperienceProps {
  game: GameState;
  onReturnHome: () => void;
  onRestart?: () => void;
}

// @v4-modal-seam: Once `ui-modals-v4` merges, AlbumsPanel and MembersPanel natively match V4AlbumsPanelProps / V4MembersPanelProps.
const V4AlbumsPanel = AlbumsPanel as unknown as ComponentType<V4AlbumsPanelProps>;
const V4MembersPanel =
  MembersPanel as unknown as ComponentType<V4MembersPanelProps>;
const V4EndingExperience =
  EndingExperience as unknown as ComponentType<V4EndingExperienceProps>;

type WorkstationDialog =
  | "rules"
  | "abandonWork"
  | "endMonth"
  | "history"
  | "settings"
  | "opportunities"
  | "dynamics"
  | "actionResult"
  | null;

interface WorkstationToast {
  tone: "positive" | "info" | "danger";
  title: string;
}

const TAB_SHORTCUT_MAP: Readonly<Record<string, WorkstationPage>> = {
  "1": "overview",
  "2": "members",
  "3": "albums",
  "4": "performances",
  "5": "management",
};

export interface ComposeWorkModalSlotProps {
  game: GameState;
  open: boolean;
  initialMode: "compose" | "release";
  onClose: () => void;
}

export interface ReleaseBlindBoxModalSlotProps {
  game: GameState;
  workId: string;
  onClose: () => void;
}

export interface AnnualRecapModalSlotProps {
  game: GameState;
  summary: AnnualAwardSummary;
  onClose: () => void;
}

export interface WorkstationProps {
  onOpenRules?: () => void;
  onReturnHome?: () => void;
  audioSlot?: ReactNode;
  onPlaySound?: (cue: WorkstationSoundCue) => void;
  /** Optional v4 modal render slots (also used by `v3-intake` / tests). */
  renderComposeWorkDialog?: (props: ComposeWorkModalSlotProps) => ReactNode;
  renderReleaseBlindBoxModal?: (
    props: ReleaseBlindBoxModalSlotProps,
  ) => ReactNode;
  renderAnnualRecapModal?: (props: AnnualRecapModalSlotProps) => ReactNode;
  renderMembersPanel?: (props: V4MembersPanelProps) => ReactNode;
  renderAlbumsPanel?: (props: V4AlbumsPanelProps) => ReactNode;
  renderEndingExperience?: (props: V4EndingExperienceProps) => ReactNode;
}

/**
 * Minimal inline fallback until `v3-intake` mounts `<ComposeWorkDialog>` from `ui-modals-v4`.
 */
function FallbackComposeOrReleaseDialog({
  game,
  initialMode,
  onStartWork,
  onReleaseWork,
  onClose,
}: {
  game: GameState;
  initialMode: "compose" | "release";
  onStartWork: (input: {
    kind: WorkKind;
    workingTitle: string;
    direction: AlbumDirection;
    leadWriterMemberId: string;
    inspirationInstanceIds: string[];
  }) => void;
  onReleaseWork: (input: { title: string; coverId: string }) => void;
  onClose: () => void;
}) {
  const activeWork = game.activeWork;
  const readyToRelease =
    activeWork !== null && activeWork.stepsCompleted >= activeWork.totalSteps;
  const showReleaseMode = initialMode === "release" || readyToRelease;

  const defaultName =
    activeWork?.workingTitle ??
    NAME_SUGGESTIONS[game.band.genre].albumNames[0] ??
    "未命名作品";

  const [kind, setKind] = useState<WorkKind>("single");
  const [title, setTitle] = useState(defaultName);
  const [direction, setDirection] = useState<AlbumDirection>("artistic");
  const [leadWriterId, setLeadWriterId] = useState(
    game.members[0]?.id ?? "",
  );
  const [selectedInspIds, setSelectedInspIds] = useState<string[]>(() =>
    game.band.inspirations.slice(0, 1).map((item) => item.instanceId),
  );
  const [coverId, setCoverId] = useState(() =>
    formatAlbumCoverId(
      game.band.genre,
      PROCEDURAL_ALBUM_COVER_TEMPLATES[0].id,
    ),
  );

  if (showReleaseMode && activeWork) {
    const releaseCost = workReleaseFee(game, activeWork);
    const kindLabel = WORK_KIND_LABELS[activeWork.kind];
    return (
      <Dialog
        open
        onClose={onClose}
        title={`发行${kindLabel} · 开盲盒`}
        description={`《${activeWork.workingTitle}》已制作完工，0 AP 即可上线并揭晓乐评、榜单与热评墙。`}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              稍后发行
            </Button>
            <Button
              variant="primary"
              disabled={
                !title.trim() ||
                (releaseCost > 0 && game.band.funds < releaseCost)
              }
              onClick={() => onReleaseWork({ title: title.trim(), coverId })}
            >
              确认发行（0 AP{releaseCost > 0 ? ` · ${formatCurrency(releaseCost)}` : ""}）
            </Button>
          </>
        }
      >
        <div className="ws-release-form">
          <label>
            <span>正式作品名</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>
            <span>封面样式</span>
            <select
              value={coverId}
              onChange={(event) => setCoverId(event.target.value)}
            >
              {PROCEDURAL_ALBUM_COVER_TEMPLATES.map((tpl) => {
                const value = formatAlbumCoverId(game.band.genre, tpl.id);
                return (
                  <option key={value} value={value}>
                    {tpl.label}
                  </option>
                );
              })}
            </select>
          </label>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="写歌 / 立项工作台"
      description="选择单曲（2 步快测）或专辑（4 步冲榜），投入灵感词条并指定主创队友。"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="primary"
            disabled={game.month.actionPointsRemaining < 1}
            onClick={() =>
              onStartWork({
                kind,
                workingTitle: title.trim() || defaultName,
                direction,
                leadWriterMemberId: leadWriterId,
                inspirationInstanceIds: selectedInspIds,
              })
            }
          >
            确认立项（1 AP）
          </Button>
        </>
      }
    >
      <div className="ws-form">
        <div className="ws-dual-action-row">
          <Button
            size="sm"
            variant={kind === "single" ? "primary" : "secondary"}
            onClick={() => setKind("single")}
          >
            单曲（2 步 · 免费）
          </Button>
          <Button
            size="sm"
            variant={kind === "album" ? "primary" : "secondary"}
            onClick={() => setKind("album")}
          >
            专辑（4 步 · 冲榜）
          </Button>
        </div>
        <label>
          <span>暂定作品名</span>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          <span>制作方向</span>
          <select
            value={direction}
            onChange={(event) =>
              setDirection(event.target.value as AlbumDirection)
            }
          >
            {(["artistic", "commercial", "technical"] as const).map((dir) => (
              <option key={dir} value={dir}>
                {ALBUM_DIRECTION_LABELS[dir]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>主创队友</span>
          <select
            value={leadWriterId}
            onChange={(event) => setLeadWriterId(event.target.value)}
          >
            {game.members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        {game.band.inspirations.length > 0 && (
          <fieldset>
            <legend>投入灵感词条（最多 3 条）</legend>
            <div className="ws-choice-grid">
              {game.band.inspirations.map((item) => {
                const checked = selectedInspIds.includes(item.instanceId);
                return (
                  <label
                    key={item.instanceId}
                    className="ws-choice"
                    data-selected={checked}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedInspIds((current) =>
                          checked
                            ? current.filter((id) => id !== item.instanceId)
                            : current.length < 3
                              ? [...current, item.instanceId]
                              : current,
                        )
                      }
                    />
                    <span>{item.name}</span>
                    <small>{item.moodTag}</small>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>
    </Dialog>
  );
}

/**
 * Minimal inline fallback until `v3-intake` mounts `<ReleaseBlindBoxModal>` from `ui-modals-v4`.
 */
function FallbackReleaseBlindBoxDialog({
  game,
  workId,
  onClose,
}: {
  game: GameState;
  workId: string;
  onClose: () => void;
}) {
  const work = game.releasedWorks.find((item) => item.id === workId);
  if (!work) return null;

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${WORK_KIND_LABELS[work.kind]}《${work.title}》正式上线！`}
      description="发行开盲盒战报 · 乐评评分、榜单与听众热评"
      size="md"
      footer={
        <Button variant="primary" onClick={onClose}>
          收下战报
        </Button>
      }
    >
      <div className="ws-page-stack">
        <div className="ws-release-preview">
          <span>
            乐评评分 <strong>{work.criticScore.toFixed(1)}</strong> ·{" "}
            {work.chartLabel}
          </span>
          <StatusBadge tone="positive">
            首月净收益 {formatCurrency(work.netRevenue)}
          </StatusBadge>
        </div>
        {work.comments.slice(0, 3).map((comment, idx) => (
          <p key={`${comment.author}-${idx}`} className="ws-action-card__desc">
            <strong>@{comment.author}</strong>：{comment.text}（👍{" "}
            {comment.likes}）
          </p>
        ))}
      </div>
    </Dialog>
  );
}

/**
 * Minimal inline fallback until `v3-intake` mounts `<AnnualRecapModal>` from `ui-modals-v4`.
 */
function FallbackAnnualRecapDialog({
  summary,
  onClose,
}: {
  summary: AnnualAwardSummary;
  onClose: () => void;
}) {
  return (
    <Dialog
      open
      onClose={onClose}
      title={`第 ${summary.year} 年年度盘点 & 金曲大赏`}
      description="年度数据与金曲大赏揭晓"
      size="md"
      footer={
        <Button variant="primary" onClick={onClose}>
          开启新一年
        </Button>
      }
    >
      <div className="ws-page-stack">
        <div className="ws-release-preview">
          <span>
            <TrophyIcon size={16} weight="fill" aria-hidden="true" />
            年度作品 {summary.worksReleasedCount} 部 · 登台{" "}
            {summary.showsPlayedCount} 场
          </span>
          <StatusBadge tone={summary.awardWon ? "accent" : "info"}>
            {summary.awardWon
              ? `斩获「${summary.awardWon.title}」`
              : summary.nominations.length > 0
                ? `入围 ${summary.nominations.length} 项提名`
                : "稳步沉淀"}
          </StatusBadge>
        </div>
        <p className="ws-action-card__desc">
          <strong>{summary.teammateGroupQuote.memberName}：</strong>“
          {summary.teammateGroupQuote.text}”
        </p>
      </div>
    </Dialog>
  );
}

export function Workstation({
  onOpenRules,
  onReturnHome,
  audioSlot,
  onPlaySound,
  renderComposeWorkDialog,
  renderReleaseBlindBoxModal,
  renderAnnualRecapModal,
  renderMembersPanel,
  renderAlbumsPanel,
  renderEndingExperience,
}: WorkstationProps = {}) {
  const game = useGameStore((state) => state.game);
  const lastMonthSummary = useGameStore((state) => state.lastMonthSummary);
  const lastError = useGameStore((state) => state.lastError);
  const performAction = useGameStore((state) => state.performAction);
  const executeSurpriseAction = useGameStore(
    (state) => state.executeSurpriseAction,
  );
  const startWork = useGameStore((state) => state.startWork);
  const advanceWork = useGameStore((state) => state.advanceWork);
  const releaseWork = useGameStore((state) => state.releaseWork);
  const abandonWork = useGameStore((state) => state.abandonWork);
  const discardInspiration = useGameStore((state) => state.discardInspiration);
  const quickPerform = useGameStore((state) => state.quickPerform);
  const startPerformanceSession = useGameStore(
    (state) => state.startPerformanceSession,
  );
  const repeatLastRoutineMonth = useGameStore(
    (state) => state.repeatLastRoutineMonth,
  );
  const acknowledgeReleaseBlindBox = useGameStore(
    (state) => state.acknowledgeReleaseBlindBox,
  );
  const acknowledgeAnnualRecap = useGameStore(
    (state) => state.acknowledgeAnnualRecap,
  );
  const acknowledgeOpportunities = useGameStore(
    (state) => state.acknowledgeOpportunities,
  );
  const endMonth = useGameStore((state) => state.endMonth);
  const manualSave = useGameStore((state) => state.manualSave);
  const endCareer = useGameStore((state) => state.endCareer);
  const clearSavedGame = useGameStore((state) => state.clearSavedGame);
  const clearCurrentGame = useGameStore((state) => state.clearCurrentGame);

  const [page, setPage] = useState<WorkstationPage>("overview");
  const [highlightedMemberId, setHighlightedMemberId] = useState<string | null>(
    null,
  );
  const [dialog, setDialog] = useState<WorkstationDialog>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeInitialMode, setComposeInitialMode] = useState<
    "compose" | "release"
  >("compose");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<WorkstationToast | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState<GameFeedbackDraft>({
    category: "suggestion",
    message: "",
    submissionId: null,
    submittedAt: null,
    context: null,
  });
  const [feedbackStatus, setFeedbackStatus] =
    useState<GameFeedbackStatus>(INITIAL_GAME_FEEDBACK_STATUS);
  const [careerMessage, setCareerMessage] = useState<string | null>(null);
  const [actionResult, setActionResult] = useState<ActionFeedback | null>(null);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    getAudioSettings(),
  );
  const previousCrisisKeysRef = useRef<Set<string> | null>(null);

  const closeDialog = useCallback(() => setDialog(null), []);

  const triggerSound = useCallback(
    (cue: WorkstationSoundCue) => {
      (onPlaySound ?? playSound)(cue);
    },
    [onPlaySound],
  );

  const handleToggleMute = useCallback(() => {
    const next = toggleMute();
    setAudioSettings(next);
    if (!next.muted) {
      triggerSound("uiClick");
    }
  }, [triggerSound]);

  const handleVolumeChange = useCallback((volume: number) => {
    const next = updateAudioSettings({
      volume,
      muted: volume <= 0,
    });
    setAudioSettings(next);
  }, []);

  const genre = useMemo(
    () => GENRES.find((item) => item.id === game?.band.genre),
    [game?.band.genre],
  );

  const handlePageChange = useCallback(
    (nextPage: WorkstationPage) => {
      setPage(nextPage);
      if (nextPage !== "members") {
        setHighlightedMemberId(null);
      }
      triggerSound("tabSwitch");
    },
    [triggerSound],
  );

  const handleEndMonthRequest = useCallback(() => {
    if (!game || game.status !== "active") {
      return;
    }
    if (game.month.actionPointsRemaining === 0) {
      endMonth();
      triggerSound("monthSettle");
      setDialog(null);
      return;
    }
    triggerSound("uiClick");
    setDialog("endMonth");
  }, [endMonth, game, triggerSound]);

  useEffect(() => {
    if (!game) {
      previousCrisisKeysRef.current = null;
      return;
    }
    const activeCrisisKeys = new Set<string>([
      ...(game.financialCrisis.active ? ["financial"] : []),
      ...game.belongingCrises.map((crisis) => `belonging:${crisis.memberId}`),
    ]);
    if (previousCrisisKeysRef.current !== null) {
      let hasNewCrisis = false;
      for (const key of activeCrisisKeys) {
        if (!previousCrisisKeysRef.current.has(key)) {
          hasNewCrisis = true;
          break;
        }
      }
      if (hasNewCrisis) {
        triggerSound("crisisWarning");
      }
    }
    previousCrisisKeysRef.current = activeCrisisKeys;
  }, [game, triggerSound]);

  useEffect(() => {
    if (!game || game.status !== "active") {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (
        dialog !== null ||
        composeOpen ||
        game?.pendingEvent !== null ||
        game?.pendingReleaseWorkId !== null ||
        game?.pendingAnnualRecap !== null ||
        game?.month.activePerformance !== null ||
        document.querySelector('[role="dialog"]') !== null
      ) {
        return;
      }

      const mappedPage = TAB_SHORTCUT_MAP[event.key];
      if (mappedPage) {
        event.preventDefault();
        handlePageChange(mappedPage);
        return;
      }

      if (event.key === "e" || event.key === "E") {
        event.preventDefault();
        handleEndMonthRequest();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [composeOpen, dialog, game, handleEndMonthRequest, handlePageChange]);

  if (!game) {
    return (
      <main className="ws-empty-workstation">
        <Panel title="后台工作站尚未启用" accent>
          <p>完成乐队命名与组队后，这里会显示成员、行动、作品、演出与经营信息。</p>
        </Panel>
      </main>
    );
  }

  const currentGame = game;

  function runCoreAction(command: ActionCommand) {
    const previousGame = currentGame;
    const result = performAction(command);

    if (result?.ok) {
      setCareerMessage(null);
      triggerSound(
        soundCueForActionOutcome(result.feedback, previousGame, result.state),
      );
      return;
    }
    triggerSound("crisisWarning");
  }

  function handleExecuteSurprise(templateId: string) {
    const previousGame = currentGame;
    const result = executeSurpriseAction(templateId);
    if (result?.ok) {
      setCareerMessage(null);
      triggerSound(
        soundCueForActionOutcome(result.feedback, previousGame, result.state),
      );
      return;
    }
    triggerSound("crisisWarning");
  }

  function handleAdvanceWork() {
    const previousGame = currentGame;
    const result = advanceWork();
    if (result?.ok) {
      setCareerMessage(null);
      triggerSound(
        soundCueForActionOutcome(result.feedback, previousGame, result.state),
      );
      if (
        result.state.activeWork &&
        result.state.activeWork.stepsCompleted >=
          result.state.activeWork.totalSteps
      ) {
        setToast({
          tone: "positive",
          title: `《${result.state.activeWork.workingTitle}》已制作完工，0 AP 即可发行开盲盒！`,
        });
      }
      return;
    }
    triggerSound("crisisWarning");
  }

  function handleOpenCompose() {
    setComposeInitialMode("compose");
    setComposeOpen(true);
    triggerSound("uiClick");
  }

  function handleOpenRelease() {
    setComposeInitialMode("release");
    setComposeOpen(true);
    triggerSound("uiClick");
  }

  function handleRepeatRoutine() {
    const result = repeatLastRoutineMonth();
    if (!result) return;
    if (!result.ok) {
      triggerSound("crisisWarning");
      setToast({ tone: "danger", title: result.error.message });
      return;
    }
    if (result.advancedMonth) {
      triggerSound("monthSettle");
      setToast({
        tone: "positive",
        title: `已沿用上月常规安排（执行 ${result.executedSteps} 步）并完成本月结算。`,
      });
    } else {
      triggerSound("actionComplete");
      setToast({
        tone: "info",
        title: `已执行 ${result.executedSteps} 步常规安排：${formatStoppedRoutineReason(
          result.stoppedReason,
        )}`,
      });
    }
  }

  function handleSave() {
    const result = manualSave();
    const message = result.ok ? "当前进度已保存。" : result.error;
    setCareerMessage(null);
    setSaveMessage(message);
    setToast({ tone: result.ok ? "positive" : "danger", title: message });
    triggerSound("uiClick");
  }

  function handleCareerPerformance(plan: PerformancePlan) {
    const result = startPerformanceSession(plan);
    if (!result) {
      setCareerMessage("当前没有可操作的游戏状态。");
      return;
    }
    if (result.ok) {
      setCareerMessage(null);
      triggerSound("uiClick");
      return;
    }
    triggerSound("crisisWarning");
    setCareerMessage(result.error.message);
  }

  function handleQuickPerform(plan: PerformancePlan) {
    const previousGame = currentGame;
    const result = quickPerform(plan);
    if (!result) {
      setCareerMessage("当前没有可操作的游戏状态。");
      return;
    }
    if (result.ok) {
      setCareerMessage(null);
      triggerSound(
        soundCueForActionOutcome(result.feedback, previousGame, result.state),
      );
      setToast({
        tone: "positive",
        title: result.feedback.messages[0] ?? "一键速演已完成，战报已写入右栏动态。",
      });
      return;
    }
    triggerSound("crisisWarning");
    setCareerMessage(result.error.message);
  }

  function handleDiscardInspiration(instanceId: string) {
    const result = discardInspiration(instanceId);
    if (result?.ok) {
      setCareerMessage(result.message);
      triggerSound("uiClick");
    } else if (result) {
      setCareerMessage(result.error);
      triggerSound("crisisWarning");
    }
  }

  function handleOpenRules() {
    triggerSound("uiClick");
    if (onOpenRules) {
      onOpenRules();
      return;
    }
    setDialog("rules");
  }

  function handleSelectMember(memberId: string) {
    setHighlightedMemberId(memberId);
    setPage("members");
    triggerSound("tabSwitch");
  }

  function handleNoticeJump(targetPage: WorkstationPage) {
    if (!currentGame.month.opportunitiesAcknowledged) {
      acknowledgeOpportunities();
    }
    handlePageChange(targetPage);
  }

  const invitationCount = currentGame.month.performanceInvitations.length;
  const managementOfferCount =
    currentGame.month.commercialOffers.length +
    currentGame.month.contractOffers.length;

  const membersPanelProps: V4MembersPanelProps = {
    game: currentGame,
    highlightedMemberId,
  };

  const albumsPanelProps: V4AlbumsPanelProps = {
    game: currentGame,
    onOpenCompose: handleOpenCompose,
    onAbandonWork: () => setDialog("abandonWork"),
    onDiscardInspiration: handleDiscardInspiration,
    onOpenRelease: handleOpenRelease,
  };

  const pageItems = [
    {
      id: "overview",
      label: "总览",
      icon: <HouseIcon size={17} weight="bold" />,
      content: (
        <OverviewWorkspace
          game={currentGame}
          onOpenCompose={handleOpenCompose}
          onOpenRelease={handleOpenRelease}
          onAdvanceWork={handleAdvanceWork}
          onExecuteCoreAction={runCoreAction}
          onOpenPerformances={() => handlePageChange("performances")}
          onExecuteSurprise={handleExecuteSurprise}
          onRepeatRoutine={handleRepeatRoutine}
          onSelectMember={handleSelectMember}
        />
      ),
    },
    {
      id: "members",
      label: "成员",
      icon: <UsersThreeIcon size={17} weight="bold" />,
      badge: currentGame.members.length,
      content: renderMembersPanel ? (
        renderMembersPanel(membersPanelProps)
      ) : (
        <V4MembersPanel {...membersPanelProps} />
      ),
    },
    {
      id: "albums",
      label: "作品",
      icon: <VinylRecordIcon size={17} weight="bold" />,
      badge: currentGame.releasedWorks.length,
      content: (
        <div className="ws-page-stack">
          {careerMessage && (
            <Feedback
              tone="info"
              title="作品与灵感工作台"
              description={careerMessage}
            />
          )}
          {renderAlbumsPanel ? (
            renderAlbumsPanel(albumsPanelProps)
          ) : (
            <V4AlbumsPanel {...albumsPanelProps} />
          )}
        </div>
      ),
    },
    {
      id: "performances",
      label: "演出",
      icon: <MicrophoneStageIcon size={17} weight="bold" />,
      badge: invitationCount > 0 ? invitationCount : undefined,
      content: (
        <div className="ws-page-stack">
          {careerMessage && (
            <Feedback
              tone="info"
              title="现场调度"
              description={careerMessage}
            />
          )}
          <CareerPerformancePanel
            game={currentGame}
            onPerform={handleCareerPerformance}
            onQuickPerform={handleQuickPerform}
            onMessage={setCareerMessage}
          />
        </div>
      ),
    },
    {
      id: "management",
      label: "经营",
      icon: <ReceiptIcon size={17} weight="bold" />,
      badge: managementOfferCount > 0 ? managementOfferCount : undefined,
      content: (
        <div className="ws-page-stack">
          {(careerMessage || saveMessage) && (
            <Feedback
              tone="info"
              title="经营台消息"
              description={careerMessage ?? saveMessage ?? ""}
            />
          )}
          <CareerManagementPanel
            game={currentGame}
            onMessage={setCareerMessage}
          />
        </div>
      ),
    },
  ];

  const resolvedAudioSlot =
    audioSlot !== undefined ? (
      audioSlot
    ) : (
      <Button
        variant="ghost"
        size="sm"
        icon={
          audioSettings.muted ? (
            <SpeakerSlashIcon size={16} weight="bold" aria-hidden="true" />
          ) : (
            <SpeakerHighIcon size={16} weight="bold" aria-hidden="true" />
          )
        }
        aria-pressed={audioSettings.muted}
        aria-label={audioSettings.muted ? "取消静音" : "静音"}
        title={audioSettings.muted ? "已静音，点击开启音效" : "点击静音"}
        onClick={handleToggleMute}
      >
        {audioSettings.muted ? "静音" : "音效"}
      </Button>
    );

  const endingProps: V4EndingExperienceProps = {
    game: currentGame,
    onReturnHome: () => onReturnHome?.(),
    onRestart: () => {
      clearSavedGame();
      clearCurrentGame();
      onReturnHome?.();
    },
  };

  return (
    <main className="ws-root" data-genre={currentGame.band.genre}>
      <WorkstationTopbar
        bandName={currentGame.band.name}
        genreLabel={genre?.label ?? currentGame.band.genre}
        eraId={currentGame.band.currentEraId}
        rankLevel={currentGame.band.rankLevel}
        year={currentGame.calendar.year}
        month={currentGame.calendar.month}
        settingsOpen={dialog === "settings"}
        onQuickSave={handleSave}
        onOpenRules={handleOpenRules}
        onOpenSettings={() => {
          triggerSound("uiClick");
          setDialog("settings");
        }}
        onReturnHome={onReturnHome}
        audioSlot={resolvedAudioSlot}
      />

      {toast && (
        <ToastRegion label="存档状态">
          <Toast
            tone={toast.tone}
            title={toast.title}
            onDismiss={() => setToast(null)}
          />
        </ToastRegion>
      )}

      <div className="ws-shell">
        <BandLeftRail
          game={currentGame}
          genreEnglishLabel={genre?.englishLabel ?? currentGame.band.genre}
          onSelectMember={handleSelectMember}
          onOpenWorks={() => handlePageChange("albums")}
          onOpenGear={() => handlePageChange("management")}
          onOpenHistory={() => {
            triggerSound("uiClick");
            setDialog("history");
          }}
        />

        <section className="ws-main-column" aria-label="工作区">
          <Tabs
            ariaLabel="乐队工作区"
            value={page}
            onValueChange={(value) =>
              handlePageChange(value as WorkstationPage)
            }
            items={pageItems}
            className="ws-tabs"
            panelClassName="ws-tabs__panel"
          />
        </section>

        <MonthRightRail
          game={currentGame}
          lastError={dialog === null && !composeOpen ? lastError : null}
          lastMonthSummary={lastMonthSummary}
          onJumpToPage={handleNoticeJump}
          onOpenOpportunitiesModal={() => {
            triggerSound("uiClick");
            setDialog("opportunities");
          }}
          onOpenDynamicsModal={() => {
            triggerSound("uiClick");
            setDialog("dynamics");
          }}
          onEndMonth={handleEndMonthRequest}
        />
      </div>

      {dialog === "rules" && <RulesDialog onClose={closeDialog} />}
      {dialog === "history" && (
        <HistoryDialog game={currentGame} onClose={closeDialog} />
      )}
      {dialog === "opportunities" && (
        <MonthOpportunityDialog
          game={currentGame}
          open
          onClose={() => {
            if (!currentGame.month.opportunitiesAcknowledged) {
              acknowledgeOpportunities();
            }
            closeDialog();
          }}
        />
      )}
      {dialog === "dynamics" && (
        <MonthDynamicsDialog
          game={currentGame}
          lastError={lastError}
          lastMonthSummary={lastMonthSummary}
          onClose={closeDialog}
        />
      )}
      {dialog === "actionResult" && actionResult && (
        <ActionResultDialog
          feedback={actionResult}
          game={currentGame}
          onContinue={() => {
            triggerSound("uiClick");
            setActionResult(null);
            closeDialog();
          }}
        />
      )}
      {dialog === "settings" && (
        <SettingsDialog
          game={currentGame}
          audioSettings={audioSettings}
          feedbackDraft={feedbackDraft}
          feedbackStatus={feedbackStatus}
          saveMessage={saveMessage}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onPreviewSound={() => triggerSound("uiClick")}
          onFeedbackDraftChange={setFeedbackDraft}
          onFeedbackStatusChange={setFeedbackStatus}
          onSave={handleSave}
          onEndCareer={() => {
            endCareer();
          }}
          onClose={closeDialog}
        />
      )}

      {dialog === "abandonWork" && currentGame.activeWork && (
        <AbandonWorkDialog
          work={currentGame.activeWork}
          onClose={closeDialog}
          onConfirm={() => {
            const result = abandonWork();
            setCareerMessage(
              result?.ok
                ? result.message
                : (result?.error ?? "当前作品无法放弃。"),
            );
            closeDialog();
          }}
        />
      )}

      {dialog === "endMonth" && (
        <EndMonthConfirmDialog
          remainingActionPoints={currentGame.month.actionPointsRemaining}
          rankLevel={currentGame.band.rankLevel}
          onClose={closeDialog}
          onConfirm={() => {
            endMonth();
            triggerSound("monthSettle");
            closeDialog();
          }}
        />
      )}

      {/* @v4-modal-seam: `v3-intake` replaces fallback below with <ComposeWorkDialog> */}
      {composeOpen &&
        (renderComposeWorkDialog ? (
          renderComposeWorkDialog({
            game: currentGame,
            open: composeOpen,
            initialMode: composeInitialMode,
            onClose: () => setComposeOpen(false),
          })
        ) : (
          <FallbackComposeOrReleaseDialog
            game={currentGame}
            initialMode={composeInitialMode}
            onStartWork={(input) => {
              const res = startWork(input);
              if (res?.ok) {
                triggerSound("albumProgress");
                setComposeOpen(false);
              } else {
                triggerSound("crisisWarning");
              }
            }}
            onReleaseWork={(input) => {
              const res = releaseWork(input);
              if (res?.ok) {
                triggerSound("albumRelease");
                setComposeOpen(false);
              } else {
                triggerSound("crisisWarning");
              }
            }}
            onClose={() => setComposeOpen(false)}
          />
        ))}

      {/* @v4-modal-seam: `v3-intake` replaces fallback below with <ReleaseBlindBoxModal> */}
      {currentGame.pendingReleaseWorkId &&
        (renderReleaseBlindBoxModal ? (
          renderReleaseBlindBoxModal({
            game: currentGame,
            workId: currentGame.pendingReleaseWorkId,
            onClose: () => {
              triggerSound("uiClick");
              acknowledgeReleaseBlindBox();
            },
          })
        ) : (
          <FallbackReleaseBlindBoxDialog
            game={currentGame}
            workId={currentGame.pendingReleaseWorkId}
            onClose={() => {
              triggerSound("uiClick");
              acknowledgeReleaseBlindBox();
            }}
          />
        ))}

      {/* @v4-modal-seam: `v3-intake` replaces fallback below with <AnnualRecapModal> */}
      {currentGame.pendingAnnualRecap &&
        !currentGame.pendingReleaseWorkId &&
        (renderAnnualRecapModal ? (
          renderAnnualRecapModal({
            game: currentGame,
            summary: currentGame.pendingAnnualRecap,
            onClose: () => {
              triggerSound("uiClick");
              acknowledgeAnnualRecap();
            },
          })
        ) : (
          <FallbackAnnualRecapDialog
            summary={currentGame.pendingAnnualRecap}
            onClose={() => {
              triggerSound("uiClick");
              acknowledgeAnnualRecap();
            }}
          />
        ))}

      <LiveShowModal
        game={currentGame}
        onPlaySound={triggerSound}
        onError={setCareerMessage}
      />

      {currentGame.status === "ended" &&
        (renderEndingExperience ? (
          renderEndingExperience(endingProps)
        ) : (
          <V4EndingExperience {...endingProps} />
        ))}
    </main>
  );
}

export default Workstation;
