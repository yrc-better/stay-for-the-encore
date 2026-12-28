import {
  MicrophoneStageIcon,
  MusicNotesIcon,
  ReceiptIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  UsersThreeIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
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
  Feedback,
  Panel,
  Tabs,
  Toast,
  ToastRegion,
} from "../../components";
import type {
  ActionCommand,
  ActionFeedback,
  AnnualAwardSummary,
  GameState,
  PerformancePlan,
} from "../../domain";
import { useGameStore } from "../../store";
import { AlbumsPanel, type AlbumsPanelProps } from "./AlbumsPanel";
import { AnnualRecapModal } from "./AnnualRecapModal";
import { BandLeftRail } from "./BandLeftRail";
import { CareerManagementPanel, CareerPerformancePanel } from "./CareerPanels";
import { ComposeWorkDialog } from "./ComposeWorkDialog";
import { EndingExperience } from "./EndingExperience";
import { LiveShowModal } from "./LiveShowModal";
import { MembersPanel, type MembersPanelProps } from "./MembersPanel";
import { MonthRightRail } from "./MonthRightRail";
import { OverviewWorkspace } from "./OverviewWorkspace";
import { ReleaseBlindBoxModal } from "./ReleaseBlindBoxModal";
import {
  AbandonWorkDialog,
  ActionResultDialog,
  EndMonthConfirmDialog,
  HistoryDialog,
  INITIAL_GAME_FEEDBACK_STATUS,
  MonthDynamicsDialog,
  MonthSettlementDialog,
  RulesDialog,
  SettingsDialog,
  type GameFeedbackDraft,
  type GameFeedbackStatus,
} from "./WorkstationDialogs";
import { WorkstationTopbar } from "./WorkstationTopbar";
import {
  formatStoppedRoutineReason,
  soundCueForActionOutcome,
  type BandHubSubTab,
  type WorkstationPage,
  type WorkstationSoundCue,
} from "./workstationHelpers";
import "./workstation.css";

/** Shared v4 contract for AlbumsPanel (作品页). */
export type V4AlbumsPanelProps = AlbumsPanelProps;

/** Shared v4 contract for MembersPanel (成员页). */
export type V4MembersPanelProps = MembersPanelProps;

/** Shared v4 contract for EndingExperience. */
export interface V4EndingExperienceProps {
  game: GameState;
  onReturnHome: () => void;
  onRestart?: () => void;
}

type WorkstationDialog =
  | "rules"
  | "abandonWork"
  | "endMonth"
  | "settlement"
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
  "1": "rehearsal",
  "2": "albums",
  "3": "performances",
  "4": "band",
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
  /** Optional v4 modal/panel render overrides for isolated tests. */
  renderComposeWorkDialog?: (props: ComposeWorkModalSlotProps) => ReactNode;
  renderReleaseBlindBoxModal?: (
    props: ReleaseBlindBoxModalSlotProps,
  ) => ReactNode;
  renderAnnualRecapModal?: (props: AnnualRecapModalSlotProps) => ReactNode;
  renderMembersPanel?: (props: V4MembersPanelProps) => ReactNode;
  renderAlbumsPanel?: (props: V4AlbumsPanelProps) => ReactNode;
  renderEndingExperience?: (props: V4EndingExperienceProps) => ReactNode;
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
  const advanceWork = useGameStore((state) => state.advanceWork);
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

  const [page, setPage] = useState<WorkstationPage>("rehearsal");
  const [bandSubTab, setBandSubTab] = useState<BandHubSubTab>("members");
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
  const seenSettlementRef = useRef<{
    gameId: string | null;
    completedMonth: number | null;
  }>({
    gameId: game?.id ?? null,
    completedMonth: lastMonthSummary?.completedMonth ?? null,
  });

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

  const handlePageChange = useCallback(
    (nextPage: WorkstationPage, nextBandSubTab?: BandHubSubTab) => {
      setPage(nextPage);
      if (nextPage === "band" && nextBandSubTab) {
        setBandSubTab(nextBandSubTab);
        if (nextBandSubTab !== "members") {
          setHighlightedMemberId(null);
        }
      } else if (nextPage !== "band") {
        setHighlightedMemberId(null);
      }
      if (typeof document !== "undefined") {
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
      triggerSound("tabSwitch");
    },
    [triggerSound],
  );

  const handleBandSubTabChange = useCallback(
    (nextSubTab: BandHubSubTab) => {
      setBandSubTab(nextSubTab);
      if (nextSubTab !== "members") {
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
      setToast(null);
      endMonth();
      triggerSound("monthSettle");
      setDialog(null);
      return;
    }
    triggerSound("uiClick");
    setDialog("endMonth");
  }, [endMonth, game, triggerSound]);

  // Automatically pop lightweight end-month receipt modal once per completed month
  // (skipped when annual recap, release blind box, or ending is active)
  useEffect(() => {
    const currentGameId = game?.id ?? null;
    const completedMonth = lastMonthSummary?.completedMonth ?? null;

    if (seenSettlementRef.current.gameId !== currentGameId) {
      seenSettlementRef.current = {
        gameId: currentGameId,
        completedMonth,
      };
      return;
    }

    if (
      completedMonth === null ||
      completedMonth === seenSettlementRef.current.completedMonth
    ) {
      return;
    }

    seenSettlementRef.current.completedMonth = completedMonth;

    if (
      game &&
      game.status === "active" &&
      !game.pendingAnnualRecap &&
      !game.pendingReleaseWorkId
    ) {
      setDialog("settlement");
    }
  }, [
    game,
    game?.id,
    game?.pendingAnnualRecap,
    game?.pendingReleaseWorkId,
    game?.status,
    lastMonthSummary?.completedMonth,
  ]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const pendingReleaseWorkId = game?.pendingReleaseWorkId ?? null;
  useEffect(() => {
    if (pendingReleaseWorkId) {
      setToast(null);
    }
  }, [pendingReleaseWorkId]);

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
    setToast(null);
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
        title:
          result.feedback.messages[0] ?? "一键速演已完成，战报已写入右栏动态。",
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
    setBandSubTab("members");
    setPage("band");
    if (typeof document !== "undefined") {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    triggerSound("tabSwitch");
  }

  function handleNoticeJump(
    targetPage: WorkstationPage,
    targetBandSubTab?: BandHubSubTab,
  ) {
    if (!currentGame.month.opportunitiesAcknowledged) {
      acknowledgeOpportunities();
    }
    handlePageChange(targetPage, targetBandSubTab);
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
      id: "rehearsal",
      label: "排练室",
      icon: <MusicNotesIcon size={17} weight="bold" />,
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
            <AlbumsPanel {...albumsPanelProps} />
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
      id: "band",
      label: "乐队",
      icon: <UsersThreeIcon size={17} weight="bold" />,
      badge: managementOfferCount > 0 ? managementOfferCount : undefined,
      content: (
        <div className="ws-page-stack">
          <div
            className="ws-band-hub-switcher"
            role="tablist"
            aria-label="乐队中心切换"
          >
            <button
              type="button"
              role="tab"
              aria-selected={bandSubTab === "members"}
              className="ws-band-hub-switcher__btn"
              data-active={bandSubTab === "members"}
              onClick={() => handleBandSubTabChange("members")}
            >
              <UsersThreeIcon size={16} weight="bold" aria-hidden="true" />
              <span>成员与天赋</span>
              <span className="ws-band-hub-switcher__count bb-mono-number">
                {currentGame.members.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bandSubTab === "management"}
              className="ws-band-hub-switcher__btn"
              data-active={bandSubTab === "management"}
              onClick={() => handleBandSubTabChange("management")}
            >
              <ReceiptIcon size={16} weight="bold" aria-hidden="true" />
              <span>设备与厂牌</span>
              {managementOfferCount > 0 && (
                <span className="ws-band-hub-switcher__badge bb-mono-number">
                  {managementOfferCount}
                </span>
              )}
            </button>
          </div>

          {bandSubTab === "members" ? (
            renderMembersPanel ? (
              renderMembersPanel(membersPanelProps)
            ) : (
              <MembersPanel {...membersPanelProps} />
            )
          ) : (
            <div className="ws-page-stack">
              {(careerMessage || saveMessage) && (
                <Feedback
                  tone="info"
                  title="设备与厂牌消息"
                  description={careerMessage ?? saveMessage ?? ""}
                />
              )}
              <CareerManagementPanel
                game={currentGame}
                onMessage={setCareerMessage}
              />
            </div>
          )}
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
        iconOnly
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
      />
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
        gameId={currentGame.id}
        bandName={currentGame.band.name}
        year={currentGame.calendar.year}
        month={currentGame.calendar.month}
        funds={currentGame.band.funds}
        remainingAp={currentGame.month.actionPointsRemaining}
        canEndMonth={currentGame.status === "active"}
        settingsOpen={dialog === "settings"}
        onEndMonth={handleEndMonthRequest}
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
          onOpenWorks={() => handlePageChange("albums")}
          onOpenGear={() => handlePageChange("band", "management")}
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
          onOpenSettlementModal={() => {
            triggerSound("uiClick");
            setDialog("settlement");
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
      {dialog === "settlement" &&
        lastMonthSummary &&
        currentGame.status === "active" &&
        !currentGame.pendingEvent &&
        !currentGame.pendingAnnualRecap &&
        !currentGame.pendingReleaseWorkId && (
          <MonthSettlementDialog
            summary={lastMonthSummary}
            onClose={() => {
              triggerSound("uiClick");
              closeDialog();
            }}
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
            setToast(null);
            endMonth();
            triggerSound("monthSettle");
            closeDialog();
          }}
        />
      )}

      {composeOpen &&
        (renderComposeWorkDialog ? (
          renderComposeWorkDialog({
            game: currentGame,
            open: composeOpen,
            initialMode: composeInitialMode,
            onClose: () => setComposeOpen(false),
          })
        ) : (
          <ComposeWorkDialog
            game={currentGame}
            open={composeOpen}
            onClose={() => setComposeOpen(false)}
            onPlaySound={triggerSound}
          />
        ))}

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
          <ReleaseBlindBoxModal
            game={currentGame}
            open={Boolean(currentGame.pendingReleaseWorkId)}
            onClose={() => {
              triggerSound("uiClick");
              acknowledgeReleaseBlindBox();
            }}
            onPlaySound={triggerSound}
          />
        ))}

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
          <AnnualRecapModal
            game={currentGame}
            open={Boolean(
              currentGame.pendingAnnualRecap &&
                !currentGame.pendingReleaseWorkId,
            )}
            onClose={() => {
              triggerSound("uiClick");
              acknowledgeAnnualRecap();
            }}
            onPlaySound={triggerSound}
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
          <EndingExperience {...endingProps} />
        ))}
    </main>
  );
}

export default Workstation;
