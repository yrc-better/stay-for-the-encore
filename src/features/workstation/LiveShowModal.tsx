import {
  ArrowRightIcon,
  CheckIcon,
  FireIcon,
  GuitarIcon,
  LightbulbIcon,
  LightningIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
  SparkleIcon,
  StarIcon,
  UsersThreeIcon,
  VinylRecordIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import {
  ArtworkImage,
  Button,
  Dialog,
  PortraitPlaceholder,
  StatusBadge,
} from "../../components";
import {
  resolveLiveMomentArtwork,
  resolveVenueArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { LEVEL_ONE_VENUES } from "../../data/venues";
import {
  STYLE_MODIFIERS,
  clamp,
  equipmentModifier,
  performanceRatingLabel,
  selectBandAttributes,
  summarizeBandChemistryBonuses,
  summarizeTeamTalents,
  type ActionFeedback,
  type ActivePerformanceSession,
  type GameState,
  type LiveMomentCheckStat,
  type PerformanceApproach,
  type PerformancePlan,
  type PerformanceRating,
  type PerformanceRecord,
} from "../../domain";
import { useGameStore } from "../../store";
import {
  formatCurrency,
  MOOD_LABELS,
  moodTone,
  presentFeedbackEffects,
  RARITY_LABELS,
  resolveMemberPortraitArtwork,
  resolveMemberPortraitResource,
  resolveMemberStagePortraitArtwork,
  ROLE_SHORT_LABELS,
  type WorkstationSoundCue,
} from "./workstationHelpers";
import "./live-show-modal.css";

interface SettledLiveShow {
  session: ActivePerformanceSession;
  feedback: ActionFeedback;
  record: PerformanceRecord | null;
  milestoneMessage: string | null;
  royaltyExtendedWork: string | null;
}

export interface LiveShowModalProps {
  game: GameState;
  onPlaySound: (cue: WorkstationSoundCue) => void;
  onError?: (message: string) => void;
}

const APPROACH_LABELS: Readonly<Record<PerformanceApproach, string>> = {
  steadySetlist: "稳妥经典歌单",
  promoteAlbum: "强推新作曲目",
  improvisedRisk: "高危即兴炸场",
};

const CHECK_STAT_LABELS: Readonly<Record<LiveMomentCheckStat, string>> = {
  musicianship: "演奏",
  stagecraft: "舞台力",
  teamSpirit: "团魂",
  equipment: "设备",
};

const STEP_ITEMS = [
  { key: "approach", index: 1, label: "1 登台策略" },
  { key: "moment", index: 2, label: "2 现场瞬间" },
  { key: "encore", index: 3, label: "3 Encore 返场" },
] as const;

function formatSigned(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${rounded > 0 ? "+" : ""}${text}`;
}

function ratingTone(rating: PerformanceRating) {
  if (rating === "legendary") return "accent" as const;
  if (rating === "crowdIgnited") return "positive" as const;
  if (rating === "accident") return "danger" as const;
  if (rating === "barelyCompleted") return "warning" as const;
  return "info" as const;
}

function stageStepIndex(stage: ActivePerformanceSession["stage"]): number {
  if (stage === "approach") return 1;
  if (stage === "moment") return 2;
  if (stage === "encore") return 3;
  return 4;
}

function estimateEncoreSuccessPercent(game: GameState): {
  percent: number;
  genreBonus: number;
  chemistryBonus: number;
  talentBonus: number;
} {
  const attributes = selectBandAttributes(game);
  const chemistry = summarizeBandChemistryBonuses(game.members);
  const teamTalents = summarizeTeamTalents(game.members);
  const genreBonus = STYLE_MODIFIERS[game.band.genre]?.encoreBonusPercent ?? 0;
  const chemistryBonus = chemistry.encoreBonus;
  const talentBonus = teamTalents.encoreBonusPercent;
  const baseChance =
    0.44 +
    (attributes.stagecraft - 50) * 0.005 +
    (attributes.teamSpirit - 50) * 0.004 +
    (game.band.energy - 60) * 0.003;
  const clamped = clamp(
    baseChance + (genreBonus + chemistryBonus + talentBonus) / 100,
    0.15,
    0.92,
  );
  return {
    percent: Math.round(clamped * 100),
    genreBonus,
    chemistryBonus,
    talentBonus,
  };
}

function statScorePreview(
  game: GameState,
  checkStat: LiveMomentCheckStat,
): number {
  const attributes = selectBandAttributes(game);
  switch (checkStat) {
    case "musicianship":
      return Math.round(
        clamp(
          game.band.musicianship +
            (STYLE_MODIFIERS[game.band.genre]?.albumMusicianship ?? 0),
        ),
      );
    case "stagecraft":
      return Math.round(attributes.stagecraft);
    case "teamSpirit":
      return Math.round(attributes.teamSpirit);
    case "equipment":
      return Math.round(
        42 + equipmentModifier(game, "performanceCheckBonus") * 8,
      );
  }
}

function soundForRating(
  rating: PerformanceRating | null | undefined,
): WorkstationSoundCue {
  if (rating === "accident") return "showAccident";
  if (rating === "legendary" || rating === "crowdIgnited") {
    return "showLegendary";
  }
  return "actionComplete";
}

function resolveSessionVenueArtwork(plan: PerformancePlan): ArtworkResource {
  if (plan.venueId) {
    return resolveVenueArtwork(plan.venueId, plan.venueLevel);
  }
  if (plan.venueLevel === 1 && plan.title) {
    const normalizedTitle = plan.title.toLowerCase();
    const matchedVenue = LEVEL_ONE_VENUES.find(
      (venue) =>
        plan.title?.includes(venue.name) || normalizedTitle.includes(venue.id),
    );
    if (matchedVenue) {
      return resolveVenueArtwork(matchedVenue.id, plan.venueLevel);
    }
  }
  return resolveVenueArtwork(plan.venueLevel, plan.venueLevel);
}

export function LiveShowModal({
  game,
  onPlaySound,
  onError,
}: LiveShowModalProps) {
  const choosePerformanceApproach = useGameStore(
    (state) => state.choosePerformanceApproach,
  );
  const resolvePerformanceMoment = useGameStore(
    (state) => state.resolvePerformanceMoment,
  );
  const finishPerformanceSession = useGameStore(
    (state) => state.finishPerformanceSession,
  );

  const [settled, setSettled] = useState<SettledLiveShow | null>(null);
  const previousGameIdRef = useRef(game.id);

  useEffect(() => {
    if (previousGameIdRef.current !== game.id) {
      previousGameIdRef.current = game.id;
      setSettled(null);
    }
  }, [game.id]);

  const activeSession = game.month.activePerformance;

  useEffect(() => {
    if (activeSession && settled) {
      setSettled(null);
    }
  }, [activeSession, settled]);

  const displaySession = activeSession ?? settled?.session ?? null;

  if (!displaySession) {
    return null;
  }

  const plan = displaySession.plan;
  const venueArtwork = resolveSessionVenueArtwork(plan);
  const bespokeMomentArtwork = resolveLiveMomentArtwork(
    displaySession.momentId,
  );
  const momentSceneArtwork = bespokeMomentArtwork ?? venueArtwork;
  const latestWork =
    game.releasedWorks.length > 0
      ? game.releasedWorks[game.releasedWorks.length - 1]
      : null;
  const currentStepIndex = stageStepIndex(displaySession.stage);
  const showTitle = plan.title ?? `${plan.venueLevel} 级场地演出`;

  function captureSettledResult(
    previousState: GameState,
    nextState: GameState,
    session: ActivePerformanceSession,
    feedback: ActionFeedback,
  ) {
    const latestRecord =
      nextState.performanceRecords[nextState.performanceRecords.length - 1] ??
      null;
    let milestoneMessage: string | null = null;
    if (
      !previousState.performanceMilestones.excellentLevel3 &&
      nextState.performanceMilestones.excellentLevel3
    ) {
      milestoneMessage = "达成 3 级优秀演出里程碑，满足 4 级大型场馆前置条件！";
    } else if (
      !previousState.performanceMilestones.excellentLevel4 &&
      nextState.performanceMilestones.excellentLevel4
    ) {
      milestoneMessage = "达成 4 级优秀演出里程碑，满足 5 级万人巡演前置条件！";
    }

    const promotedWork =
      session.approach === "promoteAlbum" &&
      latestRecord &&
      latestRecord.rating !== "accident" &&
      latestRecord.rating !== "barelyCompleted" &&
      nextState.releasedWorks.length > 0
        ? nextState.releasedWorks[nextState.releasedWorks.length - 1].title
        : null;

    onPlaySound(
      soundForRating(latestRecord?.rating ?? session.preliminaryRating),
    );
    setSettled({
      session,
      feedback,
      record: latestRecord,
      milestoneMessage,
      royaltyExtendedWork: promotedWork,
    });
  }

  function handleChooseApproach(approach: PerformanceApproach) {
    const result = choosePerformanceApproach(approach);
    if (!result) return;
    if (!result.ok) {
      onPlaySound("crisisWarning");
      onError?.(result.error.message);
      return;
    }
    onPlaySound("rehearsalBeat");
  }

  function handleResolveMoment(optionId: string) {
    const previousState = game;
    const result = resolvePerformanceMoment(optionId);
    if (!result) return;
    if (!result.ok) {
      onPlaySound("crisisWarning");
      onError?.(result.error.message);
      return;
    }
    if (result.session.stage === "settled" && result.feedback) {
      captureSettledResult(
        previousState,
        result.state,
        result.session,
        result.feedback,
      );
      return;
    }
    onPlaySound("tabSwitch");
  }

  function handleFinish(attemptEncore: boolean) {
    const previousState = game;
    const result = finishPerformanceSession(attemptEncore);
    if (!result) return;
    if (!result.ok) {
      onPlaySound("crisisWarning");
      onError?.(result.error.message);
      return;
    }
    if (result.feedback) {
      captureSettledResult(
        previousState,
        result.state,
        result.session,
        result.feedback,
      );
    }
  }

  const encorePreview =
    displaySession.stage === "encore"
      ? estimateEncoreSuccessPercent(game)
      : null;

  const presentedSettledEffects = settled
    ? presentFeedbackEffects(settled.feedback.effects, game)
    : [];

  return (
    <Dialog
      open
      onClose={() => undefined}
      closeOnBackdrop={false}
      showCloseButton={false}
      size="lg"
      className="live-show-modal"
      title={showTitle}
      description={
        displaySession.stage === "settled"
          ? "现场演出已收官，以下是今晚的完整舞台战报。"
          : `${plan.venueLevel} 级场地现场演出 · 舞台实时调度`
      }
      footer={
        displaySession.stage === "settled" ? (
          <Button
            variant="primary"
            size="lg"
            icon={<ArrowRightIcon size={18} weight="bold" aria-hidden="true" />}
            iconPosition="end"
            onClick={() => {
              onPlaySound("uiClick");
              setSettled(null);
            }}
          >
            回到后台
          </Button>
        ) : undefined
      }
    >
      <div className="live-show" data-stage={displaySession.stage}>
        <section className="live-show__hero" aria-label="场馆舞台信息">
          <ArtworkImage
            artwork={venueArtwork}
            className="live-show__hero-art"
            decorative
            eager
          />
          <div className="live-show__hero-overlay">
            <div className="live-show__hero-top">
              <div className="live-show__hero-badges">
                <StatusBadge tone="accent">{plan.venueLevel} 级场地</StatusBadge>
                <StatusBadge tone="neutral" showIcon={false}>
                  {plan.kind === "invited" ? "正式邀约" : "自主主办"}
                </StatusBadge>
                {displaySession.approach && (
                  <StatusBadge tone="info" showIcon={false}>
                    {APPROACH_LABELS[displaySession.approach]}
                  </StatusBadge>
                )}
              </div>
              <div className="live-show__hero-meta">
                <span>基准报酬 {formatCurrency(plan.fee)}</span>
                <span>人气基准 +{plan.basePopularity}</span>
                {(plan.upfrontCost ?? 0) > 0 && (
                  <span>
                    已投入场租 {formatCurrency(plan.upfrontCost ?? 0)}
                  </span>
                )}
              </div>
            </div>

            <div
              className="live-show__band-strip"
              role="list"
              aria-label="登台演出阵容"
            >
              {game.members.map((member) => {
                const portraitSizes = "(max-width: 720px) 18vw, 88px";
                const stageArtwork = resolveMemberStagePortraitArtwork(
                  member,
                  portraitSizes,
                );
                const artwork =
                  stageArtwork ??
                  resolveMemberPortraitArtwork(member, portraitSizes);
                const resource = resolveMemberPortraitResource(member);
                const roleLabel = ROLE_SHORT_LABELS[member.role];
                const moodLabel = MOOD_LABELS[member.mood];

                return (
                  <div
                    key={member.id}
                    role="listitem"
                    className="live-show__band-member"
                    data-mood={member.mood}
                    data-portrait-mode={stageArtwork ? "stage" : "rehearsal"}
                  >
                    <span className="live-show__band-portrait-ring">
                      <PortraitPlaceholder
                        name={member.name}
                        size="sm"
                        src={artwork?.src}
                        srcSet={artwork?.srcSet}
                        sizes={artwork?.sizes}
                        objectPosition={artwork?.focalPoint}
                        alt={artwork?.alt ?? resource?.alt ?? member.name}
                        fallback={resource?.placeholder}
                        statusTone={moodTone(member.mood)}
                        statusLabel={moodLabel}
                        className="live-show__band-portrait"
                      />
                    </span>
                    <span className="live-show__band-member-meta">
                      <strong>{member.name}</strong>
                      <span>{roleLabel}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <ol className="live-show__stepper" aria-label="演出流程步骤">
          {STEP_ITEMS.map((step) => {
            const isComplete = currentStepIndex > step.index;
            const isCurrent = currentStepIndex === step.index;
            return (
              <li
                key={step.key}
                data-state={
                  isComplete ? "complete" : isCurrent ? "current" : "upcoming"
                }
                aria-current={isCurrent ? "step" : undefined}
              >
                <span className="live-show__step-dot" aria-hidden="true">
                  {isComplete ? (
                    <CheckIcon size={12} weight="bold" />
                  ) : (
                    step.index
                  )}
                </span>
                <span>{step.label}</span>
              </li>
            );
          })}
        </ol>

        {displaySession.stage === "approach" && (
          <section className="live-show__stage" aria-label="选择登台策略">
            <header className="live-show__stage-head">
              <p className="live-show__kicker">STEP 1 · SETLIST STRATEGY</p>
              <h3>灯光渐暗，今晚打算怎样开场？</h3>
              <p>选择本场歌单策略，将直接影响整场演出的判定修正与回报机制。</p>
            </header>

            <div className="live-show__approach-grid">
              <button
                type="button"
                className="live-show__approach-card"
                onClick={() => handleChooseApproach("steadySetlist")}
              >
                <div className="live-show__approach-top">
                  <span className="live-show__approach-icon" aria-hidden="true">
                    <MusicNotesIcon size={22} weight="duotone" />
                  </span>
                  <StatusBadge tone="positive" showIcon={false}>
                    稳健
                  </StatusBadge>
                </div>
                <h4>稳妥经典歌单</h4>
                <p>用排练最熟、配合最稳的保留曲目压阵，优先守住演出下限。</p>
                <ul className="live-show__tradeoffs">
                  <li data-tone="positive">演出判定 +3</li>
                  <li data-tone="neutral">无额外风险惩罚</li>
                </ul>
              </button>

              <button
                type="button"
                className="live-show__approach-card"
                disabled={!latestWork}
                onClick={() => handleChooseApproach("promoteAlbum")}
              >
                <div className="live-show__approach-top">
                  <span className="live-show__approach-icon" aria-hidden="true">
                    <VinylRecordIcon size={22} weight="duotone" />
                  </span>
                  <StatusBadge
                    tone={latestWork ? "info" : "neutral"}
                    showIcon={false}
                  >
                    {latestWork ? "作品联动" : "需已发作品"}
                  </StatusBadge>
                </div>
                <h4>强推新作曲目</h4>
                <p>
                  {latestWork
                    ? `把《${latestWork.title}》排进主场段，现场带火长尾收听与版税。`
                    : "需至少发行 1 首单曲或专辑后才可启用此策略。"}
                </p>
                <ul className="live-show__tradeoffs">
                  <li data-tone="warning">演出判定 -2</li>
                  <li data-tone="positive">稳定以上版税周期 +3 个月</li>
                </ul>
              </button>

              <button
                type="button"
                className="live-show__approach-card"
                onClick={() => handleChooseApproach("improvisedRisk")}
              >
                <div className="live-show__approach-top">
                  <span className="live-show__approach-icon" aria-hidden="true">
                    <FireIcon size={22} weight="duotone" />
                  </span>
                  <StatusBadge tone="warning" showIcon={false}>
                    高危高报
                  </StatusBadge>
                </div>
                <h4>高危即兴炸场</h4>
                <p>临时拉高速度与即兴编排赌一把，一旦点燃全场便收获超额回响。</p>
                <ul className="live-show__tradeoffs">
                  <li data-tone="danger">演出判定 -6</li>
                  <li data-tone="positive">沸腾 / 传奇报酬与人气 +25%</li>
                </ul>
              </button>
            </div>
          </section>
        )}

        {displaySession.stage === "moment" && (
          <section className="live-show__stage" aria-label="处理现场突发瞬间">
            <div className="live-show__moment-spotlight">
              <figure
                className="live-show__moment-scene"
                data-artwork-source={bespokeMomentArtwork ? "moment" : "venue"}
                data-moment-id={displaySession.momentId ?? undefined}
              >
                <ArtworkImage
                  artwork={momentSceneArtwork}
                  className="live-show__moment-art"
                  sizes="(max-width: 720px) 92vw, 720px"
                  eager
                />
                <figcaption className="live-show__moment-scene-tag">
                  <SparkleIcon size={12} weight="fill" aria-hidden="true" />
                  <span>
                    {bespokeMomentArtwork ? "舞台名场面" : "现场直击"}
                  </span>
                </figcaption>
              </figure>
              <div className="live-show__moment-copy">
                <p className="live-show__kicker">STEP 2 · LIVE MOMENT</p>
                <h3>{displaySession.momentTitle}</h3>
                <p>{displaySession.momentText}</p>
              </div>
            </div>

            <div className="live-show__moment-options">
              {displaySession.momentOptions.map((option) => {
                const statLabel = CHECK_STAT_LABELS[option.checkStat];
                const statScore = statScorePreview(game, option.checkStat);
                return (
                  <button
                    key={option.id}
                    type="button"
                    className="live-show__moment-option"
                    onClick={() => handleResolveMoment(option.id)}
                  >
                    <div className="live-show__moment-option-head">
                      <strong>{option.label}</strong>
                      <StatusBadge tone="accent" showIcon={false}>
                        {statLabel}检定 · 当前 {statScore}
                      </StatusBadge>
                    </div>
                    <p>{option.hint}</p>
                    <div className="live-show__moment-tags">
                      <span
                        data-tone={
                          option.difficultyDelta >= 4
                            ? "warning"
                            : option.difficultyDelta < 0
                              ? "positive"
                              : "neutral"
                        }
                      >
                        {option.difficultyDelta >= 4
                          ? `难度 +${option.difficultyDelta}`
                          : option.difficultyDelta < 0
                            ? `难度 ${option.difficultyDelta}`
                            : "常规难度"}
                      </span>
                      {option.popularityBonus > 0 && (
                        <span data-tone="positive">
                          成功人气 +{option.popularityBonus}
                        </span>
                      )}
                      {option.belongingDelta > 0 && (
                        <span data-tone="positive">
                          全员羁绊 +{option.belongingDelta}
                        </span>
                      )}
                      {option.statusDelta < 0 && (
                        <span data-tone="danger">
                          额外精力 -{Math.abs(option.statusDelta) * 6}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {displaySession.stage === "encore" &&
          displaySession.preliminaryRating && (
            <section className="live-show__stage" aria-label="Encore 返场抉择">
              {displaySession.momentOutcomeText && (
                <div className="live-show__recap">
                  <SparkleIcon size={18} weight="duotone" aria-hidden="true" />
                  <p>{displaySession.momentOutcomeText}</p>
                </div>
              )}

              <div
                className="live-show__preliminary"
                data-rating={displaySession.preliminaryRating}
              >
                <div>
                  <p className="live-show__kicker">常规曲目完成 · 初步评价</p>
                  <div className="live-show__rating-row">
                    <strong>
                      {performanceRatingLabel(displaySession.preliminaryRating)}
                    </strong>
                    <StatusBadge
                      tone={ratingTone(displaySession.preliminaryRating)}
                    >
                      差值{" "}
                      {formatSigned(displaySession.preliminaryDifference ?? 0)}
                    </StatusBadge>
                  </div>
                </div>
                <MicrophoneStageIcon
                  size={34}
                  weight="duotone"
                  aria-hidden="true"
                />
              </div>

              <div className="live-show__encore-dilemma">
                <header>
                  <p className="live-show__kicker">
                    STEP 3 · STAY FOR THE ENCORE?
                  </p>
                  <h3>台下灯海未散，全场齐喊“Encore!”</h3>
                  <p>
                    现在精力已经消耗了一整晚。是见好就收保住当下评价，还是再多留一首歌赌一个传奇之夜？
                  </p>
                </header>

                {encorePreview && (
                  <div className="live-show__encore-odds">
                    <span>
                      <LightningIcon
                        size={15}
                        weight="fill"
                        aria-hidden="true"
                      />
                      预计返场成功率{" "}
                      <strong className="bb-mono-number">
                        {encorePreview.percent}%
                      </strong>
                    </span>
                    {encorePreview.genreBonus > 0 && (
                      <StatusBadge tone="accent" showIcon={false}>
                        风格加成 +{encorePreview.genreBonus}%
                      </StatusBadge>
                    )}
                    {encorePreview.talentBonus > 0 && (
                      <StatusBadge tone="info" showIcon={false}>
                        队友天赋 +{encorePreview.talentBonus}%
                      </StatusBadge>
                    )}
                    {encorePreview.chemistryBonus > 0 && (
                      <StatusBadge tone="positive" showIcon={false}>
                        化学反应 +{encorePreview.chemistryBonus}%
                      </StatusBadge>
                    )}
                  </div>
                )}

                <div className="live-show__encore-actions">
                  <button
                    type="button"
                    className="live-show__encore-btn live-show__encore-btn--safe"
                    onClick={() => handleFinish(false)}
                  >
                    <div className="live-show__encore-btn-head">
                      <strong>准时谢幕</strong>
                      <StatusBadge tone="neutral" showIcon={false}>
                        稳妥结算
                      </StatusBadge>
                    </div>
                    <p>
                      按当前「
                      {performanceRatingLabel(displaySession.preliminaryRating)}
                      」直接结算报酬、口碑与人气，不额外消耗精力。
                    </p>
                  </button>

                  <button
                    type="button"
                    className="live-show__encore-btn live-show__encore-btn--encore"
                    onClick={() => handleFinish(true)}
                  >
                    <div className="live-show__encore-btn-head">
                      <strong>留下来加演一首（Encore!）</strong>
                      <StatusBadge tone="accent" showIcon={false}>
                        高燃赌局
                      </StatusBadge>
                    </div>
                    <p>
                      全队额外消耗 10 精力。成功可让演出评价跃升一档并获全员羁绊 +3 与额外人气；失手则评价回落一档。
                    </p>
                  </button>
                </div>
              </div>
            </section>
          )}

        {displaySession.stage === "settled" && settled && (
          <section
            className="live-show__stage live-show__settled"
            aria-label="演出结算战报"
          >
            <div
              className="live-show__final-banner"
              data-rating={
                settled.record?.rating ??
                displaySession.preliminaryRating ??
                "steady"
              }
            >
              <div>
                <p className="live-show__kicker">FINAL RATING · 演出定格</p>
                <div className="live-show__rating-row">
                  <h3>
                    {performanceRatingLabel(
                      settled.record?.rating ??
                        displaySession.preliminaryRating ??
                        "steady",
                    )}
                  </h3>
                  {displaySession.encoreAttempted && (
                    <StatusBadge
                      tone={
                        displaySession.encoreSucceeded ? "positive" : "warning"
                      }
                    >
                      {displaySession.encoreSucceeded
                        ? "Encore 返场成功"
                        : "Encore 体力回落"}
                    </StatusBadge>
                  )}
                </div>
                {displaySession.momentOutcomeText && (
                  <p className="live-show__final-subcopy">
                    {displaySession.momentOutcomeText}
                  </p>
                )}
              </div>
              <span className="live-show__final-emblem" aria-hidden="true">
                {(settled.record?.rating ?? displaySession.preliminaryRating) ===
                "accident" ? (
                  <WarningCircleIcon size={36} weight="duotone" />
                ) : (
                  <StarIcon size={36} weight="fill" />
                )}
              </span>
            </div>

            {settled.record && (
              <dl className="live-show__settled-metrics">
                <div>
                  <dt>净收益</dt>
                  <dd
                    className="bb-mono-number"
                    data-tone={
                      settled.record.netPayment >= 0 ? "positive" : "danger"
                    }
                  >
                    {settled.record.netPayment >= 0 ? "+" : ""}
                    {formatCurrency(settled.record.netPayment)}
                  </dd>
                </div>
                <div>
                  <dt>人气变化</dt>
                  <dd
                    className="bb-mono-number"
                    data-tone={
                      settled.record.popularityChange >= 0
                        ? "positive"
                        : "danger"
                    }
                  >
                    {formatSigned(settled.record.popularityChange)}
                  </dd>
                </div>
                <div>
                  <dt>总报酬</dt>
                  <dd className="bb-mono-number">
                    {formatCurrency(settled.record.grossPayment)}
                  </dd>
                </div>
                <div>
                  <dt>结算差值</dt>
                  <dd className="bb-mono-number">
                    {formatSigned(settled.record.difference)}
                  </dd>
                </div>
              </dl>
            )}

            {(settled.milestoneMessage ||
              settled.royaltyExtendedWork ||
              settled.feedback.droppedInspiration) && (
              <div className="live-show__callouts">
                {settled.feedback.droppedInspiration && (
                  <div className="live-show__callout" data-tone="accent">
                    <LightbulbIcon size={16} weight="fill" aria-hidden="true" />
                    <span>
                      现场炸出
                      {RARITY_LABELS[settled.feedback.droppedInspiration.rarity]}
                      灵感：「{settled.feedback.droppedInspiration.name}」（
                      {settled.feedback.droppedInspiration.moodTag}）
                    </span>
                  </div>
                )}
                {settled.milestoneMessage && (
                  <div className="live-show__callout" data-tone="accent">
                    <SparkleIcon size={16} weight="fill" aria-hidden="true" />
                    <span>{settled.milestoneMessage}</span>
                  </div>
                )}
                {settled.royaltyExtendedWork && (
                  <div className="live-show__callout" data-tone="positive">
                    <VinylRecordIcon
                      size={16}
                      weight="fill"
                      aria-hidden="true"
                    />
                    <span>
                      现场力推生效：《{settled.royaltyExtendedWork}》长尾版税周期延长 3 个月
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="live-show__messages">
              {settled.feedback.messages.map((message, index) => (
                <p key={`settled-msg-${index}`}>{message}</p>
              ))}
            </div>

            {presentedSettledEffects.length > 0 && (
              <section
                className="live-show__effects"
                aria-label="本场数值变化"
              >
                <header>
                  <span>
                    <GuitarIcon size={14} weight="duotone" aria-hidden="true" />
                    本场数值与精力变化
                  </span>
                  <span className="bb-mono-number">
                    <UsersThreeIcon size={13} aria-hidden="true" />
                    {presentedSettledEffects.length} 项
                  </span>
                </header>
                <ul>
                  {presentedSettledEffects.map((effect) => (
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
                      <strong className="bb-mono-number">{effect.value}</strong>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </section>
        )}
      </div>
    </Dialog>
  );
}
