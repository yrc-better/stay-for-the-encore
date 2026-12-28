import {
  FireIcon,
  HeartIcon,
  MusicNotesIcon,
  SparkleIcon,
  StarIcon,
  TrendUpIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { playSound, type SoundEffectId } from "../../audio/soundEngine";
import {
  Button,
  Dialog,
  PortraitPlaceholder,
  ProceduralAlbumCover,
  StatusBadge,
} from "../../components";
import {
  LEGACY_PORTRAITS,
  portraitArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import { getMusicEraById } from "../../data/eras";
import {
  selectMemberTalent,
  type AlbumDirection,
  type GameState,
  type Member,
  type ReleaseCommentStance,
} from "../../domain";
import "./release-blind-box.css";

export interface ReleaseBlindBoxModalProps {
  game: GameState;
  open: boolean;
  onClose: () => void;
  onPlaySound?: (cue: SoundEffectId) => void;
}

const DIRECTION_LABELS: Readonly<Record<AlbumDirection, string>> = {
  commercial: "商业抓耳",
  artistic: "艺术表达",
  technical: "技术标杆",
};

const STANCE_META: Readonly<
  Record<
    ReleaseCommentStance,
    { label: string; tone: "accent" | "info" | "positive" | "danger" }
  >
> = {
  fan: { label: "死忠粉", tone: "accent" },
  casual: { label: "路人", tone: "info" },
  critic: { label: "乐评人", tone: "positive" },
  hater: { label: "黑粉", tone: "danger" },
};

type ScoreTier = "masterpiece" | "solid" | "mixed" | "flop";

function getScoreTier(score: number): {
  tier: ScoreTier;
  label: string;
  tagline: string;
} {
  if (score >= 8.8) {
    return {
      tier: "masterpiece",
      label: "神作",
      tagline: "评论区彻底炸锅，这首歌会跟着乐队名字留很久。",
    };
  }
  if (score >= 7.5) {
    return {
      tier: "solid",
      label: "佳作",
      tagline: "口碑与路人盘双双立住，已经开始有人循环单曲。",
    };
  }
  if (score >= 5.5) {
    return {
      tier: "mixed",
      label: "褒贬不一",
      tagline: "有人嫌不够劲、有人悄悄收藏，至少大家都在讨论。",
    };
  }
  return {
    tier: "flop",
    label: "翻车",
    tagline: "差评比想象中来得更直白——关掉评论区，回排练室找回手感。",
  };
}

function formatLikes(likes: number): string {
  const safe = Number.isFinite(likes) ? Math.max(0, Math.round(likes)) : 0;
  if (safe >= 10_000) {
    return `${(safe / 10_000).toFixed(1)}w`;
  }
  if (safe >= 1_000) {
    return `${(safe / 1_000).toFixed(1)}k`;
  }
  return String(safe);
}

function formatCurrencySigned(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe > 0 ? "+" : safe < 0 ? "-" : "";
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

export function ReleaseBlindBoxModal({
  game,
  open,
  onClose,
  onPlaySound,
}: ReleaseBlindBoxModalProps) {
  const work = game.pendingReleaseWorkId
    ? game.releasedWorks.find((item) => item.id === game.pendingReleaseWorkId)
    : undefined;

  const playedWorkIdRef = useRef<string | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || !work) {
      playedWorkIdRef.current = null;
      return;
    }
    if (playedWorkIdRef.current === work.id) {
      return;
    }
    playedWorkIdRef.current = work.id;
    const cue: SoundEffectId =
      work.criticScore >= 8.8 ? "showLegendary" : "albumRelease";
    if (onPlaySound) {
      onPlaySound(cue);
    } else {
      playSound(cue);
    }
  }, [open, work, onPlaySound]);

  if (!open || !work) {
    return null;
  }

  const tierInfo = getScoreTier(work.criticScore);
  const kindLabel = work.kind === "single" ? "单曲" : "正式专辑";
  const releaseYear = Math.floor((work.releasedInMonth - 1) / 12) + 1;
  const releaseLabel = `Y${String(releaseYear).padStart(2, "0")} · ${
    work.kind === "single" ? "SINGLE" : "LP"
  }`;
  const era = getMusicEraById(work.eraId);
  const leadWriter =
    game.members.find((member) => member.id === work.leadWriterMemberId) ??
    game.members[0];
  const leadTalent = leadWriter ? selectMemberTalent(leadWriter) : null;
  const leadArtwork = leadWriter ? resolveMemberArtwork(leadWriter) : undefined;
  const isTopChart = work.chartPeak !== null && work.chartPeak <= 10;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      className="rb-modal"
      initialFocusRef={confirmButtonRef}
      title={`${kindLabel}上线开盲盒 · 《${work.title}》`}
      description={`${game.band.name} · 第 ${releaseYear} 年 · ${era.title}`}
      footer={
        <div className="rb-footer">
          <p className="rb-footer__note">{tierInfo.tagline}</p>
          <Button
            ref={confirmButtonRef}
            variant="primary"
            size="lg"
            icon={<VinylRecordIcon size={18} weight="bold" aria-hidden="true" />}
            onClick={onClose}
          >
            收下反响，继续排练
          </Button>
        </div>
      }
    >
      <div className="rb-layout" data-tier={tierInfo.tier}>
        <aside className="rb-showcase">
          <div className="rb-showcase__cover-wrap">
            <ProceduralAlbumCover
              title={work.title}
              bandName={game.band.name}
              genre={game.band.genre}
              coverId={work.coverId}
              releaseLabel={releaseLabel}
              showVinylSleeve
              size="fill"
              className="rb-showcase__cover"
            />
          </div>

          <div className="rb-showcase__meta">
            <div className="rb-showcase__badges">
              <StatusBadge tone="accent" showIcon={false}>
                {kindLabel}
              </StatusBadge>
              <StatusBadge tone="info" showIcon={false}>
                {DIRECTION_LABELS[work.direction]}
              </StatusBadge>
            </div>
            <h3 className="rb-showcase__title">《{work.title}》</h3>
            <p className="rb-showcase__era">{era.title}</p>
          </div>

          {leadWriter && leadTalent && (
            <div className="rb-credit-card">
              <PortraitPlaceholder
                name={leadWriter.name}
                size="sm"
                src={leadArtwork?.src}
                srcSet={leadArtwork?.srcSet}
                sizes={leadArtwork?.sizes}
                objectPosition={leadArtwork?.focalPoint}
                alt={leadArtwork?.alt ?? leadWriter.name}
              />
              <div className="rb-credit-card__copy">
                <span>主创队友</span>
                <strong>
                  {leadWriter.name} · {leadTalent.talentName}
                </strong>
              </div>
            </div>
          )}

          {work.inspirationNames.length > 0 && (
            <div className="rb-inspirations" aria-label="投入的灵感词条">
              <span className="rb-inspirations__label">
                <SparkleIcon size={13} weight="fill" aria-hidden="true" />
                投入灵感
              </span>
              <div className="rb-inspirations__tags">
                {work.inspirationNames.map((name, idx) => (
                  <span key={`${name}-${idx}`} className="rb-inspiration-chip">
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>

        <section className="rb-reveal">
          <header className="rb-hero-banner" data-tier={tierInfo.tier}>
            <div
              className="rb-score-stamp"
              data-tier={tierInfo.tier}
              aria-label={`乐评评分 ${work.criticScore.toFixed(1)} 分，评价：${tierInfo.label}`}
            >
              <span className="rb-score-stamp__eyebrow">乐评评分</span>
              <div className="rb-score-stamp__value-row">
                <strong className="bb-mono-number">
                  {work.criticScore.toFixed(1)}
                </strong>
                <span>/ 10</span>
              </div>
              <span className="rb-score-stamp__tier">
                <StarIcon size={13} weight="fill" aria-hidden="true" />
                {tierInfo.label}
              </span>
            </div>

            <div className="rb-chart-block">
              <span className="rb-chart-block__eyebrow">榜单峰位</span>
              <div
                className="rb-chart-badge"
                data-charted={work.chartPeak !== null}
                data-top={isTopChart}
              >
                {isTopChart ? (
                  <FireIcon size={18} weight="fill" aria-hidden="true" />
                ) : (
                  <TrendUpIcon size={18} weight="bold" aria-hidden="true" />
                )}
                <strong>{work.chartLabel}</strong>
              </div>
              <p className="rb-chart-block__hint">
                {work.chartPeak !== null
                  ? work.chartPeak <= 5
                    ? "冲进前五！流媒体首页与乐评圈都在转发这首新作。"
                    : work.chartPeak <= 15
                      ? "稳稳杀入热门榜单前列，新听众正在顺藤摸瓜关注乐队。"
                      : "顺利登榜露脸，越来越多乐迷开始记住你们的名字。"
                  : "这次暂未挤进热门榜单，靠口碑和演出慢慢把听众攒起来。"}
              </p>
            </div>
          </header>

          <section
            className="rb-comments"
            aria-labelledby="rb-comments-heading"
          >
            <div className="rb-comments__header">
              <h3 id="rb-comments-heading">
                <MusicNotesIcon size={17} weight="duotone" aria-hidden="true" />
                听众热评墙
              </h3>
              <span className="bb-mono-number">
                {work.comments.length} 条精选
              </span>
            </div>

            <div className="rb-comments__grid">
              {work.comments.map((comment, idx) => {
                const stanceInfo = STANCE_META[comment.stance];
                return (
                  <article
                    key={`${comment.author}-${idx}`}
                    className="rb-comment-card"
                    data-stance={comment.stance}
                  >
                    <header className="rb-comment-card__head">
                      <div className="rb-comment-card__author">
                        <strong>{comment.author}</strong>
                        <StatusBadge tone={stanceInfo.tone} showIcon={false}>
                          {stanceInfo.label}
                        </StatusBadge>
                      </div>
                      <span
                        className="rb-comment-card__likes bb-mono-number"
                        aria-label={`点赞 ${comment.likes}`}
                      >
                        <HeartIcon size={13} weight="fill" aria-hidden="true" />
                        <span>♥ {formatLikes(comment.likes)}</span>
                      </span>
                    </header>
                    <p className="rb-comment-card__text">{comment.text}</p>
                  </article>
                );
              })}
            </div>
          </section>

          <dl className="rb-economics" aria-label="发行收益与版税预期">
            <div>
              <dt>首月播放量</dt>
              <dd className="bb-mono-number">
                {work.streams.toLocaleString("zh-CN")}
              </dd>
            </div>
            <div>
              <dt>净收益</dt>
              <dd
                className="bb-mono-number"
                data-positive={work.netRevenue >= 0}
              >
                {formatCurrencySigned(work.netRevenue)}
              </dd>
            </div>
            <div>
              <dt>长尾版税预期</dt>
              <dd className="bb-mono-number">
                {work.royaltyMonthsRemaining > 0
                  ? `${work.royaltyMonthsRemaining} 个月`
                  : "已完结"}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </Dialog>
  );
}
