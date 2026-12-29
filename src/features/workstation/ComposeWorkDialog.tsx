import {
  CheckIcon,
  DiscIcon,
  FireIcon,
  MusicNotesIcon,
  RocketLaunchIcon,
  SparkleIcon,
  StarIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { playSound, type SoundEffectId } from "../../audio/soundEngine";
import {
  Button,
  Dialog,
  PortraitPlaceholder,
  ProceduralAlbumCover,
  PROCEDURAL_ALBUM_COVER_TEMPLATES,
  StatusBadge,
  formatIllustratedAlbumCoverId,
  formatProceduralOnlyCoverId,
  resolveIllustratedCoverVariant,
} from "../../components";
import {
  ALBUM_COVER_VARIANTS,
  LEGACY_PORTRAITS,
  portraitArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import { getMusicEraById } from "../../data/eras";
import { NAME_SUGGESTIONS } from "../../data/nameSuggestions";
import {
  INSPIRATIONS_BY_ID,
  albumStepStudioCost,
  selectMemberTalent,
  selectPlayer,
  workReleaseFee,
  type AlbumDirection,
  type GameState,
  type InspirationRarity,
  type Member,
  type MemberRole,
  type WorkKind,
} from "../../domain";
import { useGameStore } from "../../store/gameStore";
import "./compose-work.css";

export interface ComposeWorkDialogProps {
  game: GameState;
  open: boolean;
  onClose: () => void;
  onPlaySound?: (cue: SoundEffectId) => void;
}

const DIRECTION_OPTIONS: ReadonlyArray<{
  id: AlbumDirection;
  label: string;
  tagline: string;
  effectNote: string;
}> = [
  {
    id: "commercial",
    label: "商业抓耳",
    tagline: "先让副歌响遍街角",
    effectNote: "上榜与变现倍率更高，适合流量档与扩粉。",
  },
  {
    id: "artistic",
    label: "艺术表达",
    tagline: "把这一年的情绪写透",
    effectNote: "创作力权重更高，更容易冲高乐评与年度金曲。",
  },
  {
    id: "technical",
    label: "技术标杆",
    tagline: "用编曲和演奏立住招牌",
    effectNote: "演奏力权重更高，适合硬核口碑与音乐节时代。",
  },
];

const DIRECTION_LABELS: Readonly<Record<AlbumDirection, string>> = {
  commercial: "商业抓耳",
  artistic: "艺术表达",
  technical: "技术标杆",
};

const RARITY_LABELS: Readonly<Record<InspirationRarity, string>> = {
  common: "普通",
  rare: "稀有",
  epic: "史诗",
};

const ROLE_LABELS: Readonly<Record<MemberRole, string>> = {
  leader: "队长兼主唱",
  leadGuitar: "主音吉他",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}¥${Math.abs(safe).toLocaleString("zh-CN")}`;
}

function resolveMemberArtwork(member: Member): ArtworkResource | undefined {
  const portrait = member.isPlayer
    ? PLAYER_AVATARS.find((avatar) => avatar.id === member.avatarId)?.portrait
    : CANDIDATES.find(
        (candidate) =>
          candidate.id === member.avatarId || candidate.id === member.id,
      )?.portrait;
  if (portrait?.available) {
    return portraitArtwork(portrait, "56px");
  }
  const legacyId = member.avatarId || member.id;
  return Object.hasOwn(LEGACY_PORTRAITS, legacyId)
    ? LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS]
    : undefined;
}

function formatLeadWriterBonuses(member: Member): string[] {
  const effects = selectMemberTalent(member).effects;
  const tags: string[] = [];
  if (effects.leadWriterScoreFloor && effects.leadWriterScoreFloor > 0) {
    tags.push(`主创保底 +${effects.leadWriterScoreFloor.toFixed(1)}分`);
  }
  if (effects.leadWriterViralBonus && effects.leadWriterViralBonus > 0) {
    // Decimal ratio (e.g. 0.25 -> +25%)
    tags.push(`主创传播 +${Math.round(effects.leadWriterViralBonus * 100)}%`);
  }
  if (
    effects.leadWriterReputationBonus &&
    effects.leadWriterReputationBonus > 0
  ) {
    tags.push(`主创口碑 +${effects.leadWriterReputationBonus}`);
  }
  return tags;
}

export function ComposeWorkDialog({
  game,
  open,
  onClose,
  onPlaySound,
}: ComposeWorkDialogProps) {
  const startWork = useGameStore((state) => state.startWork);
  const advanceWork = useGameStore((state) => state.advanceWork);
  const releaseWork = useGameStore((state) => state.releaseWork);

  const player = useMemo(() => {
    try {
      return selectPlayer(game);
    } catch {
      return game.members[0];
    }
  }, [game]);

  const activeWork = game.activeWork;
  const isReadyToRelease =
    activeWork !== null && activeWork.stepsCompleted >= activeWork.totalSteps;

  const [kind, setKind] = useState<WorkKind>("single");
  const [workingTitle, setWorkingTitle] = useState("");
  const [direction, setDirection] = useState<AlbumDirection>("artistic");
  const [leadWriterMemberId, setLeadWriterMemberId] = useState(
    player?.id ?? "",
  );
  const [selectedInspirationIds, setSelectedInspirationIds] = useState<
    string[]
  >([]);
  const [featuredSingleIds, setFeaturedSingleIds] = useState<string[]>([]);

  const [releaseTitle, setReleaseTitle] = useState("");
  const [coverTab, setCoverTab] = useState<"illustrated" | "procedural">(
    "illustrated",
  );
  const [coverId, setCoverId] = useState(() =>
    formatIllustratedAlbumCoverId(game.band.genre, ALBUM_COVER_VARIANTS[0].id),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const era = getMusicEraById(game.band.currentEraId);
  const suggestions = (
    NAME_SUGGESTIONS[game.band.genre] ?? NAME_SUGGESTIONS.indie
  ).albumNames;
  const releasedSingles = useMemo(
    () =>
      [...game.releasedWorks]
        .filter((work) => work.kind === "single")
        .reverse(),
    [game.releasedWorks],
  );

  // Sync dialog form fields when opened or switching active work state
  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);
    if (activeWork) {
      setReleaseTitle(activeWork.workingTitle);
      setCoverTab("illustrated");
      setCoverId(
        formatIllustratedAlbumCoverId(
          game.band.genre,
          ALBUM_COVER_VARIANTS[
            game.releasedWorks.length % ALBUM_COVER_VARIANTS.length
          ].id,
        ),
      );
    } else {
      setKind("single");
      setWorkingTitle("");
      setDirection(era.hotDirection);
      setLeadWriterMemberId(player?.id ?? game.members[0]?.id ?? "");
      setSelectedInspirationIds([]);
      setFeaturedSingleIds([]);
    }
  }, [
    open,
    activeWork?.id,
    activeWork?.stepsCompleted,
    game.band.genre,
    game.releasedWorks.length,
    era.hotDirection,
    player?.id,
    game.members,
  ]);

  if (!open) {
    return null;
  }

  function triggerSound(cue: SoundEffectId) {
    if (onPlaySound) {
      onPlaySound(cue);
    } else {
      playSound(cue);
    }
  }

  const maxInspirations = kind === "single" ? 2 : 3;
  const composeAlreadyUsed = game.month.usedActions.includes("composeWork");
  const notEnoughAp = game.month.actionPointsRemaining < 1;

  function handleKindChange(nextKind: WorkKind) {
    triggerSound("uiClick");
    setKind(nextKind);
    setErrorMessage(null);
    if (nextKind === "single") {
      setSelectedInspirationIds((prev) => prev.slice(0, 2));
      setFeaturedSingleIds([]);
    }
  }

  function toggleInspiration(instanceId: string) {
    triggerSound("uiClick");
    setErrorMessage(null);
    setSelectedInspirationIds((prev) => {
      if (prev.includes(instanceId)) {
        return prev.filter((id) => id !== instanceId);
      }
      if (prev.length >= maxInspirations) {
        return prev;
      }
      return [...prev, instanceId];
    });
  }

  function toggleFeaturedSingle(singleId: string) {
    triggerSound("uiClick");
    setErrorMessage(null);
    setFeaturedSingleIds((prev) => {
      if (prev.includes(singleId)) {
        return prev.filter((id) => id !== singleId);
      }
      if (prev.length >= 2) {
        return prev;
      }
      return [...prev, singleId];
    });
  }

  function handleStartWork() {
    const result = startWork({
      kind,
      workingTitle: workingTitle.trim() || undefined,
      direction,
      leadWriterMemberId,
      inspirationInstanceIds: selectedInspirationIds,
      featuredSingleIds: kind === "album" ? featuredSingleIds : [],
    });
    if (!result) {
      setErrorMessage("当前无法立项，请检查存档状态。");
      return;
    }
    if (!result.ok) {
      triggerSound("crisisWarning");
      setErrorMessage(result.error.message);
      return;
    }
    triggerSound("albumProgress");
    onClose();
  }

  function handleAdvanceWork() {
    const result = advanceWork();
    if (!result) {
      setErrorMessage("当前无法推进制作。");
      return;
    }
    if (!result.ok) {
      triggerSound("crisisWarning");
      setErrorMessage(result.error.message);
      return;
    }
    triggerSound("albumProgress");
    const updatedWork = result.state.activeWork;
    if (
      !updatedWork ||
      updatedWork.stepsCompleted < updatedWork.totalSteps
    ) {
      onClose();
    }
  }

  function handleReleaseWork() {
    const result = releaseWork({
      title: releaseTitle.trim(),
      coverId,
    });
    if (!result) {
      setErrorMessage("当前无法发行作品。");
      return;
    }
    if (!result.ok) {
      triggerSound("crisisWarning");
      setErrorMessage(result.error.message);
      return;
    }
    onClose();
  }

  // ── STATE C: 0 AP Immediate Release ────────────────────────────────────
  if (activeWork && isReadyToRelease) {
    const kindLabel = activeWork.kind === "single" ? "单曲" : "正式专辑";
    const fee = workReleaseFee(game, activeWork);
    const releaseLabel = `Y${String(game.calendar.year).padStart(2, "0")} · ${
      activeWork.kind === "single" ? "SINGLE" : "LP"
    }`;
    const canRelease =
      game.status === "active" &&
      releaseTitle.trim().length > 0 &&
      coverId.length > 0 &&
      game.band.funds >= fee;

    const selectedIllustratedVariant = resolveIllustratedCoverVariant(coverId);
    const selectedIllustratedMeta = selectedIllustratedVariant
      ? ALBUM_COVER_VARIANTS.find(
          (item) => item.id === selectedIllustratedVariant,
        )
      : undefined;
    const selectedProceduralMeta = PROCEDURAL_ALBUM_COVER_TEMPLATES.find(
      (template) =>
        formatProceduralOnlyCoverId(game.band.genre, template.id) === coverId,
    );
    const selectedCoverSummary = selectedIllustratedMeta
      ? `手绘 · ${selectedIllustratedMeta.label}`
      : selectedProceduralMeta
        ? `几何 · ${selectedProceduralMeta.label}`
        : coverId;

    return (
      <Dialog
        open={open}
        onClose={onClose}
        size="xl"
        className="cw-dialog"
        title={`发行${kindLabel} · 立即开盲盒（0 AP）`}
        description={`《${activeWork.workingTitle}》已完成 ${activeWork.totalSteps}/${activeWork.totalSteps} 步制作，定下正式标题与封面即可上线揭晓口碑与热评！`}
        footer={
          <div className="cw-footer">
            <div className="cw-footer__meta">
              <span>
                发行成本：
                <strong className="bb-mono-number">
                  {fee > 0 ? formatCurrency(fee) : "¥0（免费上线）"}
                </strong>
              </span>
              {fee > 0 && game.band.funds < fee && (
                <span className="cw-error-inline">资金不足</span>
              )}
            </div>
            <div className="cw-footer__actions">
              <Button variant="ghost" onClick={onClose}>
                稍后再发
              </Button>
              <Button
                variant="primary"
                size="lg"
                icon={
                  <RocketLaunchIcon size={18} weight="bold" aria-hidden="true" />
                }
                disabled={!canRelease}
                onClick={handleReleaseWork}
              >
                立即发行并开盲盒（0 AP）
              </Button>
            </div>
          </div>
        }
      >
        <div className="cw-release-body">
          {errorMessage && (
            <p className="cw-alert" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="cw-field">
            <label htmlFor="cw-release-title">正式{kindLabel}名</label>
            <input
              id="cw-release-title"
              value={releaseTitle}
              maxLength={24}
              placeholder={`输入${kindLabel}名称`}
              onChange={(event) => {
                setReleaseTitle(event.target.value);
                setErrorMessage(null);
              }}
            />
            <div className="cw-suggestion-chips">
              {suggestions.slice(0, 5).map((name) => (
                <button
                  key={name}
                  type="button"
                  className="cw-chip-btn"
                  data-selected={releaseTitle.trim() === name}
                  onClick={() => {
                    triggerSound("uiClick");
                    setReleaseTitle(name);
                    setErrorMessage(null);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <fieldset className="cw-fieldset">
            <div className="cw-cover-header">
              <legend>选择唱片封面（实时预览标题与队名）</legend>
              <div
                className="cw-cover-tabs"
                role="tablist"
                aria-label="封面风格分类"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={coverTab === "illustrated"}
                  className="cw-cover-tab"
                  onClick={() => {
                    triggerSound("uiClick");
                    setCoverTab("illustrated");
                  }}
                >
                  手绘唱片封面 ({ALBUM_COVER_VARIANTS.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={coverTab === "procedural"}
                  className="cw-cover-tab"
                  onClick={() => {
                    triggerSound("uiClick");
                    setCoverTab("procedural");
                  }}
                >
                  几何印刷模板 ({PROCEDURAL_ALBUM_COVER_TEMPLATES.length})
                </button>
              </div>
              <span className="cw-cover-selected-note">
                当前已选：{selectedCoverSummary}
              </span>
            </div>

            {coverTab === "illustrated" ? (
              <div className="cw-cover-grid cw-cover-grid--illustrated">
                {ALBUM_COVER_VARIANTS.map((variant) => {
                  const resolvedCoverId = formatIllustratedAlbumCoverId(
                    game.band.genre,
                    variant.id,
                  );
                  const selected = coverId === resolvedCoverId;
                  return (
                    <label
                      key={variant.id}
                      className="cw-cover-card cw-cover-card--illustrated"
                      data-selected={selected}
                    >
                      <input
                        type="radio"
                        name="cw-release-cover"
                        checked={selected}
                        onChange={() => {
                          triggerSound("uiClick");
                          setCoverId(resolvedCoverId);
                        }}
                      />
                      <span className="cw-cover-card__preview">
                        <ProceduralAlbumCover
                          title={releaseTitle.trim() || activeWork.workingTitle}
                          bandName={game.band.name}
                          genre={game.band.genre}
                          coverId={resolvedCoverId}
                          releaseLabel={releaseLabel}
                          size="fill"
                        />
                      </span>
                      <strong>{variant.label}</strong>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="cw-cover-grid">
                {PROCEDURAL_ALBUM_COVER_TEMPLATES.map((template) => {
                  const resolvedCoverId = formatProceduralOnlyCoverId(
                    game.band.genre,
                    template.id,
                  );
                  const selected = coverId === resolvedCoverId;
                  return (
                    <label
                      key={template.id}
                      className="cw-cover-card"
                      data-selected={selected}
                    >
                      <input
                        type="radio"
                        name="cw-release-cover"
                        checked={selected}
                        onChange={() => {
                          triggerSound("uiClick");
                          setCoverId(resolvedCoverId);
                        }}
                      />
                      <span className="cw-cover-card__preview">
                        <ProceduralAlbumCover
                          title={releaseTitle.trim() || activeWork.workingTitle}
                          bandName={game.band.name}
                          genre={game.band.genre}
                          coverId={resolvedCoverId}
                          releaseLabel={releaseLabel}
                          size="fill"
                        />
                      </span>
                      <strong>{template.label}</strong>
                      <small>{template.description}</small>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        </div>
      </Dialog>
    );
  }

  // ── STATE B: Advance Active Work ───────────────────────────────────────
  if (activeWork) {
    const kindLabel = activeWork.kind === "single" ? "单曲" : "正式专辑";
    const studioCost = albumStepStudioCost(game, activeWork);
    const leadWriter = game.members.find(
      (member) => member.id === activeWork.leadWriterMemberId,
    );
    const leadTalent = leadWriter ? selectMemberTalent(leadWriter) : null;
    const previewCoverId = formatIllustratedAlbumCoverId(
      game.band.genre,
      ALBUM_COVER_VARIANTS[
        game.releasedWorks.length % ALBUM_COVER_VARIANTS.length
      ].id,
    );
    const nextStepNumber = activeWork.stepsCompleted + 1;
    const willFinishNext = nextStepNumber >= activeWork.totalSteps;
    const canAdvance =
      game.status === "active" &&
      !composeAlreadyUsed &&
      !notEnoughAp &&
      game.band.funds >= studioCost;

    return (
      <Dialog
        open={open}
        onClose={onClose}
        size="md"
        className="cw-dialog"
        title={`推进${kindLabel}制作`}
        description={`当前进度：第 ${activeWork.stepsCompleted} / ${activeWork.totalSteps} 步。`}
        footer={
          <div className="cw-footer">
            <div className="cw-footer__meta">
              <span>消耗 1 AP · 精力 -10</span>
              {studioCost > 0 && (
                <span>
                  · 棚时费{" "}
                  <strong className="bb-mono-number">
                    {formatCurrency(studioCost)}
                  </strong>
                </span>
              )}
            </div>
            <div className="cw-footer__actions">
              <Button variant="ghost" onClick={onClose}>
                取消
              </Button>
              <Button
                variant="primary"
                icon={
                  <VinylRecordIcon size={17} weight="bold" aria-hidden="true" />
                }
                disabled={!canAdvance}
                onClick={handleAdvanceWork}
              >
                推进下一步（1 AP）
              </Button>
            </div>
          </div>
        }
      >
        <div className="cw-advance-body">
          {errorMessage && (
            <p className="cw-alert" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="cw-work-summary">
            <div className="cw-work-summary__cover">
              <ProceduralAlbumCover
                title={activeWork.workingTitle}
                bandName={game.band.name}
                genre={game.band.genre}
                coverId={previewCoverId}
                releaseLabel={`STEP ${activeWork.stepsCompleted}/${activeWork.totalSteps}`}
                size="fill"
              />
            </div>

            <div className="cw-work-summary__info">
              <div className="cw-work-summary__badges">
                <StatusBadge tone="accent" showIcon={false}>
                  {kindLabel}
                </StatusBadge>
                <StatusBadge tone="info" showIcon={false}>
                  {DIRECTION_LABELS[activeWork.direction]}
                </StatusBadge>
              </div>
              <h3>《{activeWork.workingTitle}》</h3>
              {leadWriter && leadTalent && (
                <p className="cw-work-summary__lead">
                  主创队友：{leadWriter.name}（{leadTalent.talentName}）
                </p>
              )}

              <div
                className="cw-step-bar"
                role="progressbar"
                aria-label="作品制作进度"
                aria-valuemin={0}
                aria-valuemax={activeWork.totalSteps}
                aria-valuenow={activeWork.stepsCompleted}
              >
                {Array.from({ length: activeWork.totalSteps }, (_, index) => {
                  const done = index < activeWork.stepsCompleted;
                  const next = index === activeWork.stepsCompleted;
                  return (
                    <span
                      key={index}
                      className="cw-step-bar__segment"
                      data-done={done}
                      data-next={next}
                    >
                      第 {index + 1} 步
                    </span>
                  );
                })}
              </div>

              {activeWork.inspirationNames.length > 0 && (
                <div className="cw-work-summary__tags">
                  {activeWork.inspirationNames.map((name, idx) => (
                    <span key={`${name}-${idx}`} className="cw-tag-pill">
                      <SparkleIcon size={11} weight="fill" aria-hidden="true" />
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="cw-advance-note">
            <p>
              {willFinishNext
                ? `完成第 ${nextStepNumber}/${activeWork.totalSteps} 步后即可立刻 0 AP 发行开盲盒！`
                : `推进至第 ${nextStepNumber}/${activeWork.totalSteps} 步，并提升全队创作与演奏实力。`}
            </p>
            {studioCost > 0 && (
              <p
                className="cw-advance-note__fee"
                data-insufficient={game.band.funds < studioCost}
              >
                录音棚制作费：{formatCurrency(studioCost)}
                {game.band.funds < studioCost ? "（当前资金不足）" : ""}
              </p>
            )}
            {composeAlreadyUsed && (
              <p className="cw-advance-note__warn">
                本月已经执行过写歌/制作行动，请下月继续推进。
              </p>
            )}
          </div>
        </div>
      </Dialog>
    );
  }

  // ── STATE A: Start New Work (Single / Album + Inspirations + Lead Writer) ─
  const canStart =
    game.status === "active" &&
    !composeAlreadyUsed &&
    !notEnoughAp &&
    Boolean(leadWriterMemberId);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      className="cw-dialog"
      title="写歌与作品立项工作台"
      description={`当前时代：${era.title}（热门方向：${DIRECTION_LABELS[era.hotDirection]}）。选好规格、灵感词条与主创队友，即可立项并完成第 1 步。`}
      footer={
        <div className="cw-footer">
          <div className="cw-footer__meta">
            <span>
              {kind === "single" ? "单曲（2步）" : "正式专辑（4步）"} · 已选{" "}
              {selectedInspirationIds.length}/{maxInspirations} 条灵感 · 精力 -8
            </span>
          </div>
          <div className="cw-footer__actions">
            <Button variant="ghost" onClick={onClose}>
              取消
            </Button>
            <Button
              variant="primary"
              size="lg"
              icon={<MusicNotesIcon size={18} weight="bold" aria-hidden="true" />}
              disabled={!canStart}
              onClick={handleStartWork}
            >
              立项并完成第 1 步（1 AP）
            </Button>
          </div>
        </div>
      }
    >
      <div className="cw-start-body">
        {errorMessage && (
          <p className="cw-alert" role="alert">
            {errorMessage}
          </p>
        )}

        {/* 1. Work Kind Toggle */}
        <section className="cw-section">
          <div className="cw-section__head">
            <h4>1. 选择作品规格</h4>
            <span>单曲快测出热评，专辑冲榜拿大赏</span>
          </div>
          <div className="cw-kind-grid" role="radiogroup" aria-label="作品规格">
            <button
              type="button"
              role="radio"
              aria-checked={kind === "single"}
              className="cw-kind-card"
              data-selected={kind === "single"}
              onClick={() => handleKindChange("single")}
            >
              <div className="cw-kind-card__top">
                <DiscIcon size={20} weight="duotone" aria-hidden="true" />
                <strong>单曲（2步 · 1-2月快测）</strong>
              </div>
              <p>零棚时与发行成本，可投入 1–2 条灵感快速测试时代风向与听众反响。</p>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={kind === "album"}
              className="cw-kind-card"
              data-selected={kind === "album"}
              onClick={() => handleKindChange("album")}
            >
              <div className="cw-kind-card__top">
                <VinylRecordIcon size={20} weight="duotone" aria-hidden="true" />
                <strong>正式专辑（4步 · 3-4月冲榜）</strong>
              </div>
              <p>可投入 1–3 条灵感并收录最多 2 首旧单曲，收益与长尾版税更高，冲刺年度专辑奖。</p>
            </button>
          </div>
        </section>

        {/* 2. Title + Name Suggestions */}
        <section className="cw-section">
          <div className="cw-field">
            <label htmlFor="cw-working-title">2. 暂定作品名（可发行前再改）</label>
            <input
              id="cw-working-title"
              value={workingTitle}
              maxLength={24}
              placeholder={
                kind === "single" ? "留空则自动命名为未命名单曲" : "留空则自动命名为未命名专辑"
              }
              onChange={(event) => {
                setWorkingTitle(event.target.value);
                setErrorMessage(null);
              }}
            />
            <div className="cw-suggestion-chips">
              {suggestions.slice(0, 6).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="cw-chip-btn"
                  data-selected={workingTitle.trim() === suggestion}
                  onClick={() => {
                    triggerSound("uiClick");
                    setWorkingTitle(suggestion);
                    setErrorMessage(null);
                  }}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Direction */}
        <section className="cw-section">
          <div className="cw-section__head">
            <h4>3. 选择制作方向</h4>
            <span>契合当前时代风向有额外评分加成</span>
          </div>
          <div className="cw-direction-grid">
            {DIRECTION_OPTIONS.map((option) => {
              const selected = direction === option.id;
              const isEraHot = era.hotDirection === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className="cw-direction-card"
                  data-selected={selected}
                  aria-pressed={selected}
                  onClick={() => {
                    triggerSound("uiClick");
                    setDirection(option.id);
                  }}
                >
                  <div className="cw-direction-card__head">
                    <strong>{option.label}</strong>
                    {isEraHot && (
                      <span className="cw-era-hot-pill">
                        <FireIcon size={11} weight="fill" aria-hidden="true" />
                        时代热门
                      </span>
                    )}
                  </div>
                  <span>{option.tagline}</span>
                  <small>{option.effectNote}</small>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Inspiration Chips */}
        <section className="cw-section">
          <div className="cw-section__head">
            <h4>
              4. 选择灵感词条（已选 {selectedInspirationIds.length} /{" "}
              {maxInspirations}）
            </h4>
            <span>
              {kind === "single"
                ? "单曲可选 1–2 条灵感词条"
                : "专辑可选 1–3 条灵感词条"}
            </span>
          </div>

          {game.band.inspirations.length === 0 ? (
            <p className="cw-empty-hint">
              灵感口袋目前为空——你依然可以直接立项，或先去排练、接活、聚餐和演出收集灵感词条！
            </p>
          ) : (
            <div className="cw-inspiration-grid">
              {game.band.inspirations.map((item) => {
                const template = INSPIRATIONS_BY_ID[item.templateId];
                const selected = selectedInspirationIds.includes(
                  item.instanceId,
                );
                const disabled =
                  !selected &&
                  selectedInspirationIds.length >= maxInspirations;
                const eraMatch =
                  era.hotMoodTags.includes(item.moodTag) ||
                  (template?.favoredEras.includes(game.band.currentEraId) ??
                    false);
                const directionMatch =
                  (
                    template as
                      | { favoredDirections?: readonly string[] }
                      | undefined
                  )?.favoredDirections?.includes(direction) ?? false;
                const hasSynergy = eraMatch || directionMatch;

                return (
                  <button
                    key={item.instanceId}
                    type="button"
                    className="cw-insp-card"
                    data-rarity={item.rarity}
                    data-selected={selected}
                    data-synergy={hasSynergy}
                    aria-pressed={selected}
                    disabled={disabled}
                    title={template?.flavor ?? item.name}
                    onClick={() => toggleInspiration(item.instanceId)}
                  >
                    <div className="cw-insp-card__top">
                      <span
                        className="cw-rarity-tag"
                        data-rarity={item.rarity}
                      >
                        {RARITY_LABELS[item.rarity]}
                      </span>
                      <span className="cw-insp-card__mood">{item.moodTag}</span>
                      {selected && (
                        <span className="cw-insp-card__check" aria-hidden="true">
                          <CheckIcon size={12} weight="bold" />
                        </span>
                      )}
                    </div>

                    <strong className="cw-insp-card__name">{item.name}</strong>

                    {hasSynergy && (
                      <span className="cw-synergy-badge">
                        <SparkleIcon size={11} weight="fill" aria-hidden="true" />
                        {eraMatch && directionMatch
                          ? "时代/方向双契合"
                          : eraMatch
                            ? "时代契合"
                            : "方向契合"}
                      </span>
                    )}

                    {template && (
                      <div className="cw-insp-card__bonuses">
                        {template.bonuses.creativity > 0 && (
                          <span>创作 +{template.bonuses.creativity}</span>
                        )}
                        {template.bonuses.viral > 0 && (
                          <span>传播 +{template.bonuses.viral}</span>
                        )}
                        {template.bonuses.reputation > 0 && (
                          <span>口碑 +{template.bonuses.reputation}</span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 4b. Featured Singles Picker (Album Only) */}
        {kind === "album" && releasedSingles.length > 0 && (
          <section className="cw-section">
            <div className="cw-section__head">
              <h4>
                主打单曲收录加成（可选 {featuredSingleIds.length} / 2）
              </h4>
              <span>收录过往已发单曲，提升专辑评分与首月播放量</span>
            </div>
            <div className="cw-singles-grid">
              {releasedSingles.map((single) => {
                const selected = featuredSingleIds.includes(single.id);
                const disabled = !selected && featuredSingleIds.length >= 2;
                return (
                  <button
                    key={single.id}
                    type="button"
                    className="cw-single-pick"
                    data-selected={selected}
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() => toggleFeaturedSingle(single.id)}
                  >
                    <div className="cw-single-pick__title">
                      <strong>《{single.title}》</strong>
                      <span className="bb-mono-number">
                        <StarIcon size={12} weight="fill" aria-hidden="true" />
                        {single.criticScore.toFixed(1)}
                      </span>
                    </div>
                    <small>{single.chartLabel}</small>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. Lead Writer Selector */}
        <section className="cw-section">
          <div className="cw-section__head">
            <h4>5. 指定主创队友（触发专属主创天赋）</h4>
            <span>不同主创影响评分保底、传播爆发或乐评口碑</span>
          </div>
          <div className="cw-writer-grid">
            {game.members.map((member) => {
              const talent = selectMemberTalent(member);
              const leadBonuses = formatLeadWriterBonuses(member);
              const artwork = resolveMemberArtwork(member);
              const selected = leadWriterMemberId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  className="cw-writer-card"
                  data-selected={selected}
                  data-has-lead={leadBonuses.length > 0}
                  aria-pressed={selected}
                  onClick={() => {
                    triggerSound("uiClick");
                    setLeadWriterMemberId(member.id);
                  }}
                >
                  <div className="cw-writer-card__head">
                    <PortraitPlaceholder
                      name={member.name}
                      size="sm"
                      src={artwork?.src}
                      srcSet={artwork?.srcSet}
                      sizes={artwork?.sizes}
                      objectPosition={artwork?.focalPoint}
                      alt={artwork?.alt ?? member.name}
                    />
                    <div className="cw-writer-card__meta">
                      <strong>{member.name}</strong>
                      <span>{ROLE_LABELS[member.role]}</span>
                    </div>
                  </div>
                  <div className="cw-writer-card__talent">
                    <span className="cw-writer-card__talent-name">
                      {talent.talentName}
                    </span>
                    <p>{talent.summary}</p>
                  </div>
                  {leadBonuses.length > 0 ? (
                    <div className="cw-writer-card__highlights">
                      {leadBonuses.map((bonus) => (
                        <span key={bonus}>{bonus}</span>
                      ))}
                    </div>
                  ) : (
                    <span className="cw-writer-card__neutral">
                      均衡主创（触发全队常规加成）
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </Dialog>
  );
}
