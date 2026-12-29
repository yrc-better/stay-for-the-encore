import {
  DiscIcon,
  RocketLaunchIcon,
  SparkleIcon,
  TrashIcon,
  TrophyIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import {
  Button,
  Panel,
  ProceduralAlbumCover,
  StatusBadge,
  formatIllustratedAlbumCoverId,
} from "../../components";
import { ALBUM_COVER_VARIANTS } from "../../data/artwork";
import { getMusicEraById } from "../../data/eras";
import {
  INSPIRATIONS_BY_ID,
  MAX_INSPIRATIONS,
  albumStepStudioCost,
  selectMemberTalent,
  type AlbumDirection,
  type GameState,
  type InspirationRarity,
  type ReleaseCommentStance,
} from "../../domain";
import "./compose-work.css";

export interface AlbumsPanelProps {
  game: GameState;
  onOpenCompose: () => void;
  onAbandonWork: () => void;
  onDiscardInspiration: (instanceId: string) => void;
  onOpenRelease?: () => void;
}

type DiscographyFilter = "all" | "single" | "album";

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

const STANCE_LABELS: Readonly<Record<ReleaseCommentStance, string>> = {
  fan: "死忠粉",
  casual: "路人",
  critic: "乐评人",
  hater: "黑粉",
};

function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}¥${Math.abs(safe).toLocaleString("zh-CN")}`;
}

function formatCareerMonth(month: number): string {
  const safe = Math.max(1, Math.round(month));
  const year = Math.floor((safe - 1) / 12) + 1;
  const monthInYear = ((safe - 1) % 12) + 1;
  return `第 ${year} 年 ${monthInYear} 月`;
}

function scoreTier(score: number): "masterpiece" | "solid" | "mixed" | "flop" {
  if (score >= 8.8) return "masterpiece";
  if (score >= 7.5) return "solid";
  if (score >= 5.5) return "mixed";
  return "flop";
}

function ActiveWorkSection({
  game,
  onOpenCompose,
  onAbandonWork,
  onOpenRelease,
}: Pick<
  AlbumsPanelProps,
  "game" | "onOpenCompose" | "onAbandonWork" | "onOpenRelease"
>) {
  const work = game.activeWork;
  const composeBlocked =
    game.status !== "active" ||
    game.month.actionPointsRemaining < 1 ||
    game.month.usedActions.includes("composeWork");

  if (!work) {
    return (
      <Panel
        title="当前在制作品"
        eyebrow="制作台"
        action={
          <Button
            size="sm"
            variant="primary"
            icon={<VinylRecordIcon size={16} weight="bold" aria-hidden="true" />}
            onClick={onOpenCompose}
            disabled={composeBlocked}
          >
            立项新作品
          </Button>
        }
      >
        <div className="ws-empty-state">
          <VinylRecordIcon size={38} weight="duotone" aria-hidden="true" />
          <h3>还没有正在制作的作品</h3>
          <p>
            可以随时投入灵感词条，选择【单曲（2步 · 1-2月快测）】或【正式专辑（4步 · 3-4月冲榜）】立项开写。
          </p>
        </div>
      </Panel>
    );
  }

  const readyToRelease = work.stepsCompleted >= work.totalSteps;
  const kindLabel = work.kind === "single" ? "单曲" : "正式专辑";
  const leadWriter = game.members.find(
    (member) => member.id === work.leadWriterMemberId,
  );
  const leadTalent = leadWriter ? selectMemberTalent(leadWriter) : null;
  const studioFee = albumStepStudioCost(game, work);
  const previewCoverId = formatIllustratedAlbumCoverId(
    game.band.genre,
    ALBUM_COVER_VARIANTS[
      game.releasedWorks.length % ALBUM_COVER_VARIANTS.length
    ].id,
  );

  return (
    <Panel
      title={`当前在制${kindLabel}`}
      eyebrow="制作台"
      action={
        <div className="ws-panel-action-row">
          <Button
            size="sm"
            variant="danger"
            onClick={onAbandonWork}
            disabled={game.status !== "active"}
          >
            放弃作品
          </Button>
          {readyToRelease ? (
            <Button
              size="sm"
              variant="primary"
              icon={
                <RocketLaunchIcon size={16} weight="bold" aria-hidden="true" />
              }
              onClick={onOpenRelease ?? onOpenCompose}
              disabled={game.status !== "active"}
            >
              立即发行（0 AP）
            </Button>
          ) : (
            <Button
              size="sm"
              variant="primary"
              icon={
                <VinylRecordIcon size={16} weight="bold" aria-hidden="true" />
              }
              onClick={onOpenCompose}
              disabled={composeBlocked}
            >
              推进制作
            </Button>
          )}
        </div>
      }
    >
      <div className="ws-album-progress">
        <div className="ws-album-working-preview">
          <ProceduralAlbumCover
            title={work.workingTitle}
            bandName={game.band.name}
            genre={game.band.genre}
            coverId={previewCoverId}
            releaseLabel={
              readyToRelease
                ? "READY · 0 AP"
                : `STEP ${work.stepsCompleted}/${work.totalSteps}`
            }
            showVinylSleeve={readyToRelease}
            size="fill"
            className="ws-album-vinyl ws-album-vinyl--working"
          />
          <span
            className="ws-album-working-badge"
            data-ready={readyToRelease}
          >
            {readyToRelease
              ? "制作完成 · 待发行"
              : `第 ${work.stepsCompleted} / ${work.totalSteps} 步`}
          </span>
        </div>

        <div className="ws-album-progress__body">
          <div className="ws-album-progress__title">
            <div>
              <p className="ws-section-kicker">
                {work.kind === "single" ? "SINGLE TRACK" : "FULL ALBUM"}
              </p>
              <h3>《{work.workingTitle}》</h3>
            </div>
            <StatusBadge tone="accent" showIcon={false}>
              {kindLabel}
            </StatusBadge>
          </div>

          <div className="ws-album-meta-pills">
            <StatusBadge tone="info" showIcon={false}>
              方向：{DIRECTION_LABELS[work.direction]}
            </StatusBadge>
            {leadWriter && leadTalent && (
              <StatusBadge tone="positive" showIcon={false}>
                主创：{leadWriter.name}（{leadTalent.talentName}）
              </StatusBadge>
            )}
            {work.eventQualityDelta !== 0 && (
              <StatusBadge
                tone={work.eventQualityDelta > 0 ? "positive" : "danger"}
                showIcon={false}
              >
                事件修正 {work.eventQualityDelta > 0 ? "+" : ""}
                {work.eventQualityDelta.toFixed(1)}
              </StatusBadge>
            )}
          </div>

          <div
            className="cw-step-bar"
            style={{ marginTop: "0.9rem" }}
            role="progressbar"
            aria-label="作品制作进度"
            aria-valuemin={0}
            aria-valuemax={work.totalSteps}
            aria-valuenow={work.stepsCompleted}
          >
            {Array.from({ length: work.totalSteps }, (_, index) => {
              const done = index < work.stepsCompleted;
              const next = index === work.stepsCompleted;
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

          {work.inspirationNames.length > 0 && (
            <div
              className="cw-work-summary__tags"
              style={{ marginTop: "0.75rem" }}
            >
              {work.inspirationNames.map((name, idx) => (
                <span key={`${name}-${idx}`} className="cw-tag-pill">
                  <SparkleIcon size={11} weight="fill" aria-hidden="true" />
                  {name}
                </span>
              ))}
            </div>
          )}

          <p>
            {readyToRelease
              ? "母带已准备就绪，随时点击「立即发行（0 AP）」揭晓乐评、热评墙与首月收益！"
              : studioFee > 0
                ? `下一步推进需消耗 1 AP 及录音棚费用 ${formatCurrency(studioFee)}。`
                : "下一步推进仅需消耗 1 AP，无需额外棚时费。"}
          </p>
        </div>
      </div>
    </Panel>
  );
}

export function AlbumsPanel({
  game,
  onOpenCompose,
  onAbandonWork,
  onDiscardInspiration,
  onOpenRelease,
}: AlbumsPanelProps) {
  const [filter, setFilter] = useState<DiscographyFilter>("all");
  const era = getMusicEraById(game.band.currentEraId);

  const singlesCount = game.releasedWorks.filter(
    (work) => work.kind === "single",
  ).length;
  const albumsCount = game.releasedWorks.filter(
    (work) => work.kind === "album",
  ).length;

  const filteredWorks = [...game.releasedWorks]
    .reverse()
    .filter((work) => (filter === "all" ? true : work.kind === filter));

  return (
    <div className="ws-page-stack">
      <ActiveWorkSection
        game={game}
        onOpenCompose={onOpenCompose}
        onAbandonWork={onAbandonWork}
        onOpenRelease={onOpenRelease}
      />

      {/* Section 2: Inspiration Pocket */}
      <Panel
        title="灵感口袋"
        eyebrow={`INSPIRATION POCKET · ${era.title}`}
        action={
          <StatusBadge
            tone={
              game.band.inspirations.length >= MAX_INSPIRATIONS
                ? "warning"
                : "accent"
            }
            icon={<SparkleIcon size={13} weight="fill" aria-hidden="true" />}
          >
            {game.band.inspirations.length} / {MAX_INSPIRATIONS}
          </StatusBadge>
        }
      >
        {game.band.inspirations.length === 0 ? (
          <div className="ws-empty-line">
            目前还没有攒下灵感词条。通过排练、演出、接活、聚餐和随机事件都会掉落具体灵感！
          </div>
        ) : (
          <div className="ap-pocket-grid" aria-label="已收集灵感词条">
            {game.band.inspirations.map((item) => {
              const template = INSPIRATIONS_BY_ID[item.templateId];
              const eraMatch =
                era.hotMoodTags.includes(item.moodTag) ||
                (template?.favoredEras.includes(game.band.currentEraId) ??
                  false);
              const directionMatch =
                (
                  template as
                    | { favoredDirections?: readonly string[] }
                    | undefined
                )?.favoredDirections?.includes(era.hotDirection) ?? false;

              return (
                <article
                  key={item.instanceId}
                  className="ap-insp-card"
                  data-rarity={item.rarity}
                >
                  <div className="ap-insp-card__top">
                    <span className="cw-rarity-tag" data-rarity={item.rarity}>
                      {RARITY_LABELS[item.rarity]}
                    </span>
                    <span className="cw-insp-card__mood">{item.moodTag}</span>
                  </div>

                  <h3 className="ap-insp-card__title">{item.name}</h3>

                  {(eraMatch || directionMatch) && (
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
                    <>
                      <p className="ap-insp-card__flavor">{template.flavor}</p>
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
                    </>
                  )}

                  <div className="ap-insp-card__foot">
                    <small style={{ color: "var(--bb-color-text-subtle)", fontSize: "0.64rem" }}>
                      {formatCareerMonth(item.acquiredMonth)}
                    </small>
                    <button
                      type="button"
                      className="ap-discard-btn"
                      aria-label={`舍弃灵感 ${item.name}`}
                      disabled={game.status !== "active"}
                      onClick={() => onDiscardInspiration(item.instanceId)}
                    >
                      <TrashIcon size={12} weight="bold" aria-hidden="true" />
                      舍弃
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Section 3: Released Works Discography */}
      <section aria-labelledby="ap-discography-heading">
        <header className="ws-page-heading ws-page-heading--compact">
          <div>
            <p className="ws-section-kicker">DISCOGRAPHY · 作品履历</p>
            <h2 id="ap-discography-heading">已经留下的声音</h2>
          </div>

          <div className="ap-filter-bar" role="group" aria-label="作品筛选">
            <button
              type="button"
              className="ap-filter-tab"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
            >
              全部（{game.releasedWorks.length}）
            </button>
            <button
              type="button"
              className="ap-filter-tab"
              aria-pressed={filter === "single"}
              onClick={() => setFilter("single")}
            >
              单曲（{singlesCount}）
            </button>
            <button
              type="button"
              className="ap-filter-tab"
              aria-pressed={filter === "album"}
              onClick={() => setFilter("album")}
            >
              专辑（{albumsCount}）
            </button>
          </div>
        </header>

        {filteredWorks.length === 0 ? (
          <div className="ws-empty-line">
            {game.releasedWorks.length === 0
              ? "第一首单曲或专辑上线后，会在这里留存封面、乐评评分、榜单成绩、热评与长尾版税。"
              : "当前筛选分类下还没有已发行作品。"}
          </div>
        ) : (
          <div className="ws-discography">
            {filteredWorks.map((work) => {
              const releaseYear = Math.floor((work.releasedInMonth - 1) / 12) + 1;
              const releaseLabel = `Y${String(releaseYear).padStart(2, "0")} · ${
                work.kind === "single" ? "SINGLE" : "LP"
              }`;
              const topComment = work.comments[0];
              const leadWriter = game.members.find(
                (member) => member.id === work.leadWriterMemberId,
              );

              return (
                <article key={work.id} className="ws-discography-item">
                  <ProceduralAlbumCover
                    title={work.title}
                    bandName={game.band.name}
                    genre={game.band.genre}
                    coverId={work.coverId}
                    releaseLabel={releaseLabel}
                    showVinylSleeve
                    size="fill"
                    className="ws-album-vinyl ws-album-vinyl--released"
                  />

                  <div className="ws-discography-item__main">
                    <div className="ws-discography-item__head">
                      <h3>《{work.title}》</h3>
                      <StatusBadge
                        tone={work.kind === "album" ? "accent" : "info"}
                        icon={
                          work.kind === "album" ? (
                            <VinylRecordIcon size={12} weight="fill" aria-hidden="true" />
                          ) : (
                            <DiscIcon size={12} weight="fill" aria-hidden="true" />
                          )
                        }
                      >
                        {work.kind === "single" ? "单曲" : "专辑"}
                      </StatusBadge>
                      <span
                        className="ap-work-score"
                        data-tier={scoreTier(work.criticScore)}
                        aria-label={`乐评评分 ${work.criticScore.toFixed(1)} 分`}
                      >
                        乐评 {work.criticScore.toFixed(1)} / 10
                      </span>
                      <StatusBadge
                        tone={
                          work.chartPeak !== null && work.chartPeak <= 10
                            ? "warning"
                            : "neutral"
                        }
                        showIcon={false}
                      >
                        {work.chartLabel}
                      </StatusBadge>
                      {work.awardWon && (
                        <span className="ap-work-award">
                          <TrophyIcon size={12} weight="fill" aria-hidden="true" />
                          {work.awardWon}
                        </span>
                      )}
                    </div>

                    <div className="ws-discography-item__sub">
                      <span>{formatCareerMonth(work.releasedInMonth)}</span>
                      <span>方向：{DIRECTION_LABELS[work.direction]}</span>
                      {leadWriter && <span>主创：{leadWriter.name}</span>}
                    </div>

                    {topComment && (
                      <blockquote className="ap-work-quote">
                        <p>“{topComment.text}”</p>
                        <footer>
                          —— {topComment.author}（{STANCE_LABELS[topComment.stance]} · ♥{" "}
                          {topComment.likes.toLocaleString("zh-CN")}）
                        </footer>
                      </blockquote>
                    )}

                    <div
                      className="ws-discography-item__royalty"
                      data-active={work.royaltyMonthsRemaining > 0}
                    >
                      <span>流媒体长尾版税</span>
                      <strong className="bb-mono-number">
                        {game.band.catalogBuyoutActive &&
                        work.royaltyMonthsRemaining === 0
                          ? `老歌版权已买断 · 累计 ${formatCurrency(work.totalRoyalties)}`
                          : work.royaltyMonthsRemaining > 0
                            ? `剩余 ${work.royaltyMonthsRemaining} 个月 · 累计 ${formatCurrency(work.totalRoyalties)}`
                            : `长尾期已结束 · 累计 ${formatCurrency(work.totalRoyalties)}`}
                      </strong>
                    </div>
                  </div>

                  <dl>
                    <div>
                      <dt>首月播放</dt>
                      <dd>{work.streams.toLocaleString("zh-CN")}</dd>
                    </div>
                    <div>
                      <dt>净收益</dt>
                      <dd>{formatCurrency(work.netRevenue)}</dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
