import {
  HouseIcon,
  MicrophoneStageIcon,
  ReceiptIcon,
  UsersThreeIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { MonthOpportunityDialog } from "../../app/MonthOpportunityDialog";
import {
  Button,
  Dialog,
  Feedback,
  Panel,
  Tabs,
  Toast,
  ToastRegion,
} from "../../components";
import { ALBUM_COVER_VARIANTS } from "../../data/artwork";
import { GENRES } from "../../data/genres";
import { NAME_SUGGESTIONS } from "../../data/nameSuggestions";
import {
  selectPlayer,
  selectTeammates,
  type ActionCommand,
  type ActionFeedback,
  type ActionId,
  type MemberStatKey,
  type PerformancePlan,
} from "../../domain";
import { useGameStore } from "../../store";
import {
  AlbumDialog,
  AlbumsPanel,
  type AlbumCoverRenderer,
} from "./AlbumsPanel";
import { BandLeftRail } from "./BandLeftRail";
import {
  CareerManagementPanel,
  CareerPerformancePanel,
} from "./CareerPanels";
import { EndingExperience } from "./EndingExperience";
import { MembersPanel } from "./MembersPanel";
import { MonthRightRail } from "./MonthRightRail";
import { OverviewWorkspace } from "./OverviewWorkspace";
import {
  ActionResultDialog,
  EndMonthConfirmDialog,
  HistoryDialog,
  INITIAL_GAME_FEEDBACK_STATUS,
  MonthDynamicsDialog,
  RulesDialog,
  SettingsDialog,
  TrainingDialog,
  type GameFeedbackDraft,
  type GameFeedbackStatus,
} from "./WorkstationDialogs";
import { WorkstationTopbar } from "./WorkstationTopbar";
import {
  isHighImpactActionOutcome,
  soundCueForActionOutcome,
  type WorkstationPage,
  type WorkstationSoundCue,
} from "./workstationHelpers";
import "./workstation.css";

type WorkstationDialog =
  | "rules"
  | "personalTraining"
  | "bandTraining"
  | "album"
  | "abandonAlbum"
  | "endMonth"
  | "history"
  | "settings"
  | "opportunities"
  | "dynamics"
  | "actionResult"
  | null;

const TAB_SHORTCUT_MAP: Readonly<Record<string, WorkstationPage>> = {
  "1": "overview",
  "2": "members",
  "3": "albums",
  "4": "performances",
  "5": "management",
};

export interface WorkstationProps {
  onOpenRules?: () => void;
  onReturnHome?: () => void;
  /** Optional slot in topbar for audio mute toggle after Phase 1 merge. */
  audioSlot?: ReactNode;
  /** Optional callback for tactile SFX cues after Phase 1 merge. */
  onPlaySound?: (cue: WorkstationSoundCue) => void;
  /** Optional renderer for ProceduralAlbumCover after Phase 1 merge. */
  renderAlbumCover?: AlbumCoverRenderer;
}

export function Workstation({
  onOpenRules,
  onReturnHome,
  audioSlot,
  onPlaySound,
  renderAlbumCover,
}: WorkstationProps = {}) {
  const game = useGameStore((state) => state.game);
  const lastMonthSummary = useGameStore((state) => state.lastMonthSummary);
  const lastError = useGameStore((state) => state.lastError);
  const performAction = useGameStore((state) => state.performAction);
  const acknowledgeOpportunities = useGameStore(
    (state) => state.acknowledgeOpportunities,
  );
  const endMonth = useGameStore((state) => state.endMonth);
  const manualSave = useGameStore((state) => state.manualSave);
  const abandonAlbum = useGameStore((state) => state.abandonAlbum);
  const endCareer = useGameStore((state) => state.endCareer);
  const clearSavedGame = useGameStore((state) => state.clearSavedGame);
  const clearCurrentGame = useGameStore((state) => state.clearCurrentGame);

  const [page, setPage] = useState<WorkstationPage>("overview");
  const [highlightedMemberId, setHighlightedMemberId] = useState<string | null>(
    null,
  );
  const [dialog, setDialog] = useState<WorkstationDialog>(null);
  const [trainingMemberId, setTrainingMemberId] = useState("");
  const [trainingStat, setTrainingStat] =
    useState<MemberStatKey>("professional");
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumCoverId, setAlbumCoverId] = useState("");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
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
  const [inlineTrainingError, setInlineTrainingError] = useState<string | null>(
    null,
  );

  const closeDialog = useCallback(() => setDialog(null), []);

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
      onPlaySound?.("tabSwitch");
    },
    [onPlaySound],
  );

  const handleEndMonthRequest = useCallback(() => {
    if (!game || game.status !== "active") {
      return;
    }
    if (game.month.actionPointsRemaining === 0) {
      endMonth();
      onPlaySound?.("monthSettle");
      setDialog(null);
      return;
    }
    setDialog("endMonth");
  }, [endMonth, game, onPlaySound]);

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
        game?.pendingEvent !== null ||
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
  }, [dialog, game, handleEndMonthRequest, handlePageChange]);

  if (!game) {
    return (
      <main className="ws-empty-workstation">
        <Panel title="后台工作站尚未启用" accent>
          <p>完成乐队命名后，这里会显示成员、行动、专辑、演出和经营信息。</p>
        </Panel>
      </main>
    );
  }

  const currentGame = game;
  const player = selectPlayer(currentGame);
  const teammates = selectTeammates(currentGame);

  function runAction(command: ActionCommand, showTrainingError = false) {
    const previousGame = currentGame;
    const result = performAction(command);

    if (result?.ok) {
      setInlineTrainingError(null);
      setCareerMessage(null);
      onPlaySound?.(
        soundCueForActionOutcome(result.feedback, previousGame, result.state),
      );

      if (
        isHighImpactActionOutcome(result.feedback, previousGame, result.state)
      ) {
        setActionResult(result.feedback);
        setDialog("actionResult");
      } else {
        setActionResult(null);
        setDialog(null);
      }
      return;
    }

    onPlaySound?.("crisisWarning");
    if (showTrainingError) {
      setInlineTrainingError(
        result?.error.message ?? "训练未能完成，请稍后重试。",
      );
    } else {
      setDialog(null);
    }
  }

  function openAlbumDialog() {
    const defaultTitle =
      currentGame.activeAlbum?.workingTitle ??
      NAME_SUGGESTIONS[currentGame.band.genre].albumNames[0] ??
      "未命名专辑";
    setAlbumTitle(defaultTitle);
    setAlbumCoverId(
      `${currentGame.band.genre}-${ALBUM_COVER_VARIANTS[0].id}`,
    );
    setDialog("album");
  }

  function openPersonalTraining() {
    setInlineTrainingError(null);
    setTrainingStat("professional");
    setDialog("personalTraining");
  }

  function openBandTraining(memberId?: string) {
    setInlineTrainingError(null);
    setTrainingMemberId(memberId ?? teammates[0]?.id ?? "");
    setTrainingStat("professional");
    setDialog("bandTraining");
  }

  function activateAction(actionId: ActionId) {
    switch (actionId) {
      case "personalTraining":
        openPersonalTraining();
        break;
      case "bandTraining":
        openBandTraining();
        break;
      case "albumProduction":
        openAlbumDialog();
        break;
      case "performance":
        handlePageChange("performances");
        break;
      case "social":
      case "partTime":
      case "rest":
      case "rehearsal":
      case "promotion":
      case "teamBuilding":
        runAction({ type: actionId });
        break;
    }
  }

  function handleSave() {
    const result = manualSave();
    setCareerMessage(null);
    setSaveMessage(result.ok ? "当前进度已保存。" : result.error);
    onPlaySound?.("uiClick");
  }

  function handleCareerPerformance(plan: PerformancePlan) {
    const previousGame = currentGame;
    const result = performAction({ type: "performance", plan });
    if (!result) {
      setCareerMessage("当前没有可操作的游戏状态。");
      return;
    }
    if (result.ok) {
      setCareerMessage(null);
      onPlaySound?.(
        soundCueForActionOutcome(result.feedback, previousGame, result.state),
      );
      setActionResult(result.feedback);
      setDialog("actionResult");
      return;
    }
    onPlaySound?.("crisisWarning");
    setCareerMessage(result.error.message);
  }

  function handleOpenRules() {
    if (onOpenRules) {
      onOpenRules();
      return;
    }
    setDialog("rules");
  }

  function handleSelectMember(memberId: string) {
    setHighlightedMemberId(memberId);
    setPage("members");
    onPlaySound?.("tabSwitch");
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

  const pageItems = [
    {
      id: "overview",
      label: "总览",
      icon: <HouseIcon size={17} weight="bold" />,
      content: (
        <OverviewWorkspace
          game={currentGame}
          onActivateAction={activateAction}
        />
      ),
    },
    {
      id: "members",
      label: "成员",
      icon: <UsersThreeIcon size={17} weight="bold" />,
      badge: currentGame.members.length,
      content: (
        <MembersPanel
          game={currentGame}
          highlightedMemberId={highlightedMemberId}
          onTrainPlayer={openPersonalTraining}
          onTrainTeammate={openBandTraining}
        />
      ),
    },
    {
      id: "albums",
      label: "专辑",
      icon: <VinylRecordIcon size={17} weight="bold" />,
      badge: currentGame.releasedAlbums.length,
      content: (
        <div className="ws-page-stack">
          {careerMessage && (
            <Feedback
              tone="info"
              title="专辑制作台"
              description={careerMessage}
            />
          )}
          <AlbumsPanel
            game={currentGame}
            onProduce={openAlbumDialog}
            onAbandon={() => setDialog("abandonAlbum")}
            renderAlbumCover={renderAlbumCover}
          />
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

  return (
    <main className="ws-root" data-genre={currentGame.band.genre}>
      <WorkstationTopbar
        bandName={currentGame.band.name}
        genreLabel={genre?.label ?? currentGame.band.genre}
        year={currentGame.calendar.year}
        month={currentGame.calendar.month}
        settingsOpen={dialog === "settings"}
        onQuickSave={handleSave}
        onOpenRules={handleOpenRules}
        onOpenSettings={() => setDialog("settings")}
        onReturnHome={onReturnHome}
        audioSlot={audioSlot}
      />

      {saveMessage && (
        <ToastRegion label="存档状态">
          <Toast
            tone={saveMessage === "当前进度已保存。" ? "positive" : "danger"}
            title={saveMessage}
            onDismiss={() => setSaveMessage(null)}
          />
        </ToastRegion>
      )}

      <div className="ws-shell">
        <BandLeftRail
          game={currentGame}
          genreEnglishLabel={genre?.englishLabel ?? currentGame.band.genre}
          onSelectMember={handleSelectMember}
          onOpenGear={() => handlePageChange("management")}
          onOpenHistory={() => setDialog("history")}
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
          lastError={dialog === null ? lastError : null}
          lastMonthSummary={lastMonthSummary}
          onJumpToPage={handleNoticeJump}
          onOpenOpportunitiesModal={() => setDialog("opportunities")}
          onOpenDynamicsModal={() => setDialog("dynamics")}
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
            setActionResult(null);
            closeDialog();
          }}
        />
      )}
      {dialog === "settings" && (
        <SettingsDialog
          game={currentGame}
          feedbackDraft={feedbackDraft}
          feedbackStatus={feedbackStatus}
          saveMessage={saveMessage}
          onFeedbackDraftChange={setFeedbackDraft}
          onFeedbackStatusChange={setFeedbackStatus}
          onSave={handleSave}
          onEndCareer={() => {
            endCareer();
          }}
          onClose={closeDialog}
        />
      )}

      {dialog === "personalTraining" && (
        <TrainingDialog
          kind="personal"
          game={currentGame}
          selectedMemberId={player.id}
          selectedStat={trainingStat}
          onMemberChange={() => undefined}
          onStatChange={setTrainingStat}
          onClose={() => {
            setInlineTrainingError(null);
            closeDialog();
          }}
          onConfirm={() =>
            runAction(
              { type: "personalTraining", stat: trainingStat },
              true,
            )
          }
          error={inlineTrainingError}
        />
      )}

      {dialog === "bandTraining" && (
        <TrainingDialog
          kind="band"
          game={currentGame}
          selectedMemberId={trainingMemberId}
          selectedStat={trainingStat}
          onMemberChange={setTrainingMemberId}
          onStatChange={setTrainingStat}
          onClose={() => {
            setInlineTrainingError(null);
            closeDialog();
          }}
          onConfirm={() =>
            runAction(
              {
                type: "bandTraining",
                memberId: trainingMemberId,
                stat: trainingStat,
              },
              true,
            )
          }
          error={inlineTrainingError}
        />
      )}

      {dialog === "album" && (
        <AlbumDialog
          game={currentGame}
          title={albumTitle}
          coverId={albumCoverId}
          onTitleChange={setAlbumTitle}
          onCoverChange={setAlbumCoverId}
          onClose={closeDialog}
          onProduce={(mode) =>
            runAction({
              type: "albumProduction",
              mode,
              title: albumTitle,
              coverId: mode === "release" ? albumCoverId : undefined,
            })
          }
          renderAlbumCover={renderAlbumCover}
        />
      )}

      {dialog === "abandonAlbum" && currentGame.activeAlbum && (
        <Dialog
          open
          onClose={closeDialog}
          title="放弃当前专辑"
          description={`确认停止制作《${currentGame.activeAlbum.workingTitle}》吗？已经投入的进度不会保留。`}
          footer={
            <>
              <Button variant="ghost" onClick={closeDialog}>
                继续制作
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  const result = abandonAlbum();
                  setCareerMessage(
                    result?.ok
                      ? result.message
                      : result?.error ?? "当前专辑无法放弃。",
                  );
                  closeDialog();
                }}
              >
                确认放弃
              </Button>
            </>
          }
        >
          <p className="ws-dialog-warning">
            放弃后可以立即开始一张新专辑，但当前进度与已支付的录音成本无法恢复。
          </p>
        </Dialog>
      )}

      {dialog === "endMonth" && (
        <EndMonthConfirmDialog
          remainingActionPoints={currentGame.month.actionPointsRemaining}
          onClose={closeDialog}
          onConfirm={() => {
            endMonth();
            onPlaySound?.("monthSettle");
            closeDialog();
          }}
        />
      )}

      {currentGame.status === "ended" && (
        <EndingExperience
          game={currentGame}
          onReturnHome={() => onReturnHome?.()}
          onRestart={() => {
            clearSavedGame();
            clearCurrentGame();
            onReturnHome?.();
          }}
        />
      )}
    </main>
  );
}

export default Workstation;
