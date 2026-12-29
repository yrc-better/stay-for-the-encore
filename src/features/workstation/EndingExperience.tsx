import {
  ArrowCounterClockwiseIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  CrownIcon,
  DownloadSimpleIcon,
  HouseIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
  UsersThreeIcon,
  VinylRecordIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { playSound } from "../../audio/soundEngine";
import {
  ArtworkImage,
  Button,
  Dialog,
  PortraitPlaceholder,
  ProceduralAlbumCover,
  StatusBadge,
} from "../../components";
import {
  LEGACY_PORTRAITS,
  portraitArtwork,
  resolveEndingArtwork,
  resolveStagePortraitArtwork,
  resolveVenueArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import { getBandRankByLevel } from "../../data/eras";
import { LEVEL_ONE_VENUES } from "../../data/venues";
import {
  calculateBandChemistry,
  selectMemberTalent,
  type EndingMemberSummary,
  type EndingReason,
  type GameState,
  type MemberMood,
  type MemberRole,
  type PerformanceRating,
  type TimelineEntry,
} from "../../domain";
import { downloadEndingPoster } from "./exportEndingPoster";
import "./ending-experience.css";

const ENDING_REASON_LABELS: Readonly<Record<EndingReason, string>> = {
  twentiethAnniversary: "乐队走过二十周年",
  memberBreakup: "成员决裂，乐队解散",
  debtBreakup: "债务危机，乐队解散",
  playerEnded: "队长决定结束乐队生涯",
  specialStory: "一段特殊经历为乐队画下句点",
};

const ROLE_LABELS: Readonly<Record<MemberRole, string>> = {
  leader: "队长兼主唱",
  leadGuitar: "主音吉他",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

const MEMBER_MOOD_LABELS: Readonly<Record<MemberMood, string>> = {
  hyped: "亢奋",
  steady: "稳定",
  strained: "焦躁",
  burnt: "倦怠",
};

const PERFORMANCE_RATING_LABELS: Readonly<Record<PerformanceRating, string>> = {
  accident: "演出事故",
  barelyCompleted: "勉强完成",
  steady: "稳定发挥",
  crowdIgnited: "全场沸腾",
  legendary: "传奇现场",
};

const PERFORMANCE_SCORE: Readonly<Record<PerformanceRating, number>> = {
  accident: 0,
  barelyCompleted: 1,
  steady: 2,
  crowdIgnited: 3,
  legendary: 4,
};

const EMPTY_CLOSE = () => undefined;

interface MemberFinalView extends EndingMemberSummary {
  mood: MemberMood;
  avatarId: string;
  isPlayer: boolean;
  talentName: string;
}

type ExportFeedback =
  | { kind: "idle" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export interface EndingExperienceProps {
  game: GameState;
  onReturnHome: () => void;
  onRestart?: () => void;
}

function clampBond(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function fallbackMemberHeadline(bond: number): string {
  if (bond >= 80) return "仍把乐队视作最重要的归属";
  if (bond >= 50) return "带着共同的记忆继续音乐生活";
  if (bond >= 20) return "在分歧之后找到了自己的方向";
  return "告别漫长的拉扯，走向新的生活";
}

function bondTone(bond: number) {
  if (bond >= 75) return "positive" as const;
  if (bond >= 50) return "info" as const;
  if (bond >= 25) return "warning" as const;
  return "danger" as const;
}

function endingReasonTone(reason: EndingReason | null) {
  if (reason === "twentiethAnniversary") return "positive" as const;
  if (reason === "specialStory") return "accent" as const;
  if (reason === "playerEnded") return "warning" as const;
  if (reason === "memberBreakup" || reason === "debtBreakup") {
    return "danger" as const;
  }
  return "neutral" as const;
}

function formatCareerMonth(month: number): string {
  if (!Number.isFinite(month)) return "月份未记录";
  const safeMonth = Math.max(0, Math.round(month));
  if (safeMonth === 0) return "组队之初";

  const year = Math.floor((safeMonth - 1) / 12) + 1;
  const monthInYear = ((safeMonth - 1) % 12) + 1;
  return `第 ${year} 年 ${monthInYear} 月`;
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return Math.round(value).toLocaleString("zh-CN");
}

function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}¥${Math.abs(safe).toLocaleString("zh-CN")}`;
}

function resolveMembers(game: GameState): MemberFinalView[] {
  const summaries = game.endingSummary?.memberSummaries ?? [];
  const summaryById = new Map(
    summaries.map((member) => [member.memberId, member]),
  );
  const seenIds = new Set<string>();
  const members: MemberFinalView[] = game.members.slice(0, 5).map((member) => {
    const summary = summaryById.get(member.id);
    const bond = clampBond(summary?.bond ?? member.bond);
    const talent = selectMemberTalent(member);
    seenIds.add(member.id);

    return {
      memberId: member.id,
      name: summary?.name.trim() || member.name,
      role: summary?.role ?? member.role,
      headline: summary?.headline.trim() || fallbackMemberHeadline(bond),
      bond,
      mood: member.mood,
      avatarId: member.avatarId,
      isPlayer: member.isPlayer,
      talentName: talent.talentName,
    };
  });

  for (const summary of summaries) {
    if (members.length >= 5 || seenIds.has(summary.memberId)) continue;
    const bond = clampBond(summary.bond);
    const talent = selectMemberTalent({
      talentId: summary.memberId,
      role: summary.role,
      isPlayer: summary.role === "leader",
    });
    members.push({
      ...summary,
      name: summary.name.trim() || "未署名成员",
      headline: summary.headline.trim() || fallbackMemberHeadline(bond),
      bond,
      mood: "steady",
      avatarId: summary.memberId,
      isPlayer: summary.role === "leader",
      talentName: talent.talentName,
    });
  }

  return members;
}

function resolveMemberArtwork(
  member: MemberFinalView,
): ArtworkResource | undefined {
  const stagePortrait =
    resolveStagePortraitArtwork(
      member.avatarId,
      "(max-width: 720px) 44vw, 180px",
    ) ??
    resolveStagePortraitArtwork(
      member.memberId,
      "(max-width: 720px) 44vw, 180px",
    );
  if (stagePortrait) {
    return stagePortrait;
  }
  const portrait = member.isPlayer
    ? PLAYER_AVATARS.find((avatar) => avatar.id === member.avatarId)?.portrait
    : CANDIDATES.find(
        (candidate) =>
          candidate.id === member.avatarId || candidate.id === member.memberId,
      )?.portrait;
  if (portrait?.available) {
    return portraitArtwork(portrait, "120px");
  }
  const legacyId = member.avatarId || member.memberId;
  return Object.hasOwn(LEGACY_PORTRAITS, legacyId)
    ? LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS]
    : undefined;
}

function resolveKeyPerformanceVenueArtwork(
  performance: GameState["performanceRecords"][number],
): ArtworkResource {
  if (performance.venueLevel === 1) {
    const matched = LEVEL_ONE_VENUES.find((venue) =>
      performance.title.includes(venue.name),
    );
    if (matched) {
      return resolveVenueArtwork(matched.id, performance.venueLevel);
    }
  }
  return resolveVenueArtwork(performance.venueLevel, performance.venueLevel);
}

function selectRepresentativeWork(game: GameState) {
  const preferredId = game.endingSummary?.representativeWorkId;
  const preferred = preferredId
    ? game.releasedWorks.find((work) => work.id === preferredId)
    : undefined;
  if (preferred) return preferred;

  return [...game.releasedWorks].sort(
    (left, right) =>
      right.criticScore - left.criticScore ||
      (right.kind === "album" ? 1 : 0) - (left.kind === "album" ? 1 : 0) ||
      right.streams - left.streams ||
      left.releasedInMonth - right.releasedInMonth,
  )[0];
}

function selectKeyPerformance(game: GameState) {
  const preferredId = game.endingSummary?.keyPerformanceId;
  const preferred = preferredId
    ? game.performanceRecords.find((record) => record.id === preferredId)
    : undefined;
  if (preferred) return preferred;

  return [...game.performanceRecords].sort(
    (left, right) =>
      right.venueLevel * 10 +
        PERFORMANCE_SCORE[right.rating] -
        (left.venueLevel * 10 + PERFORMANCE_SCORE[left.rating]) ||
      left.month - right.month,
  )[0];
}

function selectTimeline(history: readonly TimelineEntry[]): TimelineEntry[] {
  const meaningful = history.filter(
    (entry) => entry.type !== "action" && entry.type !== "month",
  );
  const source = meaningful.length > 0 ? meaningful : history;
  const ordered = source
    .map((entry, index) => ({ entry, index }))
    .sort(
      (left, right) =>
        left.entry.month - right.entry.month || left.index - right.index,
    )
    .map(({ entry }) => entry);

  if (ordered.length <= 6) return ordered;
  return [ordered[0], ...ordered.slice(-5)];
}

function fallbackBiography(game: GameState): string {
  const years = Math.max(
    1,
    Math.ceil(Math.max(1, game.calendar.completedMonths) / 12),
  );
  return `${game.band.name}共同走过了${years}年。这个旧版本存档没有保留完整的结局摘要，以下回顾根据仍可读取的生涯记录整理。`;
}

export function EndingExperience({
  game,
  onReturnHome,
  onRestart,
}: EndingExperienceProps) {
  const returnHomeRef = useRef<HTMLButtonElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<ExportFeedback>({
    kind: "idle",
  });

  const summary = game.endingSummary;
  const reason = summary?.reason ?? game.endingReason;
  const reasonLabel = reason
    ? ENDING_REASON_LABELS[reason]
    : "这段乐队生涯已经结束";
  const title = summary?.title.trim() || "乐队生涯档案";
  const biography = summary?.biography.trim() || fallbackBiography(game);
  const finalRankTitle =
    summary?.finalRankTitle?.trim() ||
    getBandRankByLevel(game.band.rankLevel).title;
  const wonAwards = game.band.awardsHistory.filter(
    (entry) => entry.awardWon !== null,
  );
  const awardsWonCount = summary?.awardsWonCount ?? wonAwards.length;

  const chemistryTraits = calculateBandChemistry(game.members);
  const reservedTagLabels = new Set<string>([
    finalRankTitle,
    ...(game.band.catalogBuyoutActive ? ["老歌版权已买断"] : []),
    ...chemistryTraits.map((trait) => trait.name.trim()),
  ]);
  const rawSummaryTags = (summary?.tags ?? [])
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
  const tags = Array.from(
    new Set(rawSummaryTags.filter((tag) => !reservedTagLabels.has(tag))),
  ).slice(0, 3);
  const visibleTags =
    rawSummaryTags.length > 0 ? tags : ["旧档迁移", "生涯回顾"];
  const totalCareerRoyalties = game.releasedWorks.reduce(
    (sum, work) =>
      sum + (Number.isFinite(work.totalRoyalties) ? work.totalRoyalties : 0),
    0,
  );
  const members = resolveMembers(game);
  const representativeWork = selectRepresentativeWork(game);
  const keyPerformance = selectKeyPerformance(game);
  const timeline = selectTimeline(game.history);
  const heroArtwork = resolveEndingArtwork(title);

  async function handleExportPoster() {
    if (isExporting) return;
    playSound("uiClick");
    setIsExporting(true);
    setExportFeedback({ kind: "idle" });

    const result = await downloadEndingPoster(game);
    setIsExporting(false);

    if (result.ok) {
      playSound("albumRelease");
      setExportFeedback({
        kind: "success",
        message: `已保存纪念海报：${result.filename}`,
      });
    } else {
      setExportFeedback({
        kind: "error",
        message: `海报导出失败：${result.error}`,
      });
    }
  }

  return (
    <Dialog
      open
      onClose={EMPTY_CLOSE}
      closeOnBackdrop={false}
      showCloseButton={false}
      initialFocusRef={returnHomeRef}
      title={`${game.band.name}生涯档案`}
      description="一段由排练、作品、舞台与选择共同写下的记录。"
      size="xl"
      className="ending-experience"
      footer={
        <div className="ending-experience__footer-bar">
          <div className="ending-experience__export-status">
            {exportFeedback.kind === "success" && (
              <p
                role="status"
                className="ending-experience__feedback ending-experience__feedback--success"
              >
                <CheckCircleIcon size={16} weight="fill" aria-hidden="true" />
                <span>{exportFeedback.message}</span>
              </p>
            )}
            {exportFeedback.kind === "error" && (
              <p
                role="alert"
                className="ending-experience__feedback ending-experience__feedback--error"
              >
                <WarningCircleIcon size={16} weight="fill" aria-hidden="true" />
                <span>{exportFeedback.message}</span>
              </p>
            )}
          </div>
          <div className="ending-experience__actions">
            <Button
              variant="secondary"
              icon={
                <DownloadSimpleIcon size={18} weight="bold" aria-hidden="true" />
              }
              disabled={isExporting}
              aria-busy={isExporting}
              onClick={() => void handleExportPoster()}
            >
              {isExporting ? "正在生成海报…" : "保存纪念海报（PNG）"}
            </Button>
            {onRestart && (
              <Button
                variant="secondary"
                icon={
                  <ArrowCounterClockwiseIcon
                    size={18}
                    weight="bold"
                    aria-hidden="true"
                  />
                }
                onClick={onRestart}
              >
                重新组建乐队
              </Button>
            )}
            <Button
              ref={returnHomeRef}
              variant="primary"
              icon={<HouseIcon size={18} weight="bold" aria-hidden="true" />}
              onClick={onReturnHome}
            >
              返回首页
            </Button>
          </div>
        </div>
      }
    >
      <article className="ending-experience__poster">
        <header className="ending-experience__hero">
          <ArtworkImage
            artwork={heroArtwork}
            className="ending-experience__hero-art"
            decorative
            eager
          />
          <div className="ending-experience__hero-copy">
            <span className="ending-experience__kicker">FINAL RECORD</span>
            <p className="ending-experience__band-name">{game.band.name}</p>
            <h3>{title}</h3>
            <div className="ending-experience__tags" aria-label="结局标签">
              <StatusBadge
                tone="warning"
                icon={<CrownIcon size={13} weight="fill" aria-hidden="true" />}
              >
                {finalRankTitle}
              </StatusBadge>
              {visibleTags.map((tag) => (
                <StatusBadge key={tag} tone="accent" showIcon={false}>
                  {tag}
                </StatusBadge>
              ))}
              {game.band.catalogBuyoutActive && (
                <StatusBadge tone="danger" showIcon={false}>
                  老歌版权已买断
                </StatusBadge>
              )}
            </div>
            {chemistryTraits.length > 0 && (
              <div
                className="ending-experience__chemistry"
                aria-label="乐队化学反应"
              >
                {chemistryTraits.map((trait) => (
                  <span
                    key={trait.id}
                    className="ending-experience__chemistry-pill"
                    title={trait.description}
                  >
                    <SparkleIcon size={13} weight="fill" aria-hidden="true" />
                    <span>{trait.name}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="ending-experience__hero-record" aria-hidden="true">
            <VinylRecordIcon size={78} weight="thin" />
            <span>END</span>
          </div>

          <dl className="ending-experience__hero-meta">
            <div>
              <dt>结束原因</dt>
              <dd>
                <StatusBadge tone={endingReasonTone(reason)} showIcon={false}>
                  {reasonLabel}
                </StatusBadge>
              </dd>
            </div>
            <div>
              <dt>生涯长度</dt>
              <dd>{formatNumber(game.calendar.completedMonths)} 个月</dd>
            </div>
            <div>
              <dt>留下作品</dt>
              <dd>{formatNumber(game.releasedWorks.length)} 部作品</dd>
            </div>
            <div>
              <dt>金曲大赏</dt>
              <dd className="ending-experience__award-stat">
                {formatNumber(awardsWonCount)} 座奖杯
              </dd>
            </div>
            <div>
              <dt>乐队口碑</dt>
              <dd>{formatNumber(game.band.reputation)} / 100</dd>
            </div>
            <div>
              <dt>累计版税</dt>
              <dd className="ending-experience__royalty-stat">
                {formatCurrency(totalCareerRoyalties)}
              </dd>
            </div>
          </dl>
        </header>

        <section
          className="ending-experience__biography"
          aria-labelledby="ending-biography-title"
        >
          <div className="ending-experience__section-heading">
            <MusicNotesIcon size={20} weight="duotone" aria-hidden="true" />
            <div>
              <span>CAREER NOTES</span>
              <h3 id="ending-biography-title">生涯小传</h3>
            </div>
          </div>
          <p>{biography}</p>

          {wonAwards.length > 0 && (
            <div
              className="ending-experience__awards-shelf"
              aria-label="金曲大赏获奖记录"
            >
              {wonAwards.map((entry) => (
                <span
                  key={`award-y${entry.year}`}
                  className="ending-experience__award-pill"
                >
                  <TrophyIcon size={13} weight="fill" aria-hidden="true" />
                  <span>
                    第 {entry.year} 年 · {entry.awardWon!.title}
                  </span>
                </span>
              ))}
            </div>
          )}
        </section>

        <div className="ending-experience__spotlights">
          <section
            className="ending-experience__spotlight"
            aria-labelledby="ending-work-title"
          >
            <div className="ending-experience__section-heading">
              <VinylRecordIcon
                size={20}
                weight="duotone"
                aria-hidden="true"
              />
              <div>
                <span>ESSENTIAL WORK</span>
                <h3 id="ending-work-title">代表作品</h3>
              </div>
            </div>
            {representativeWork ? (
              <div className="ending-experience__album-block">
                <div className="ending-experience__feature-card">
                  <ProceduralAlbumCover
                    title={representativeWork.title}
                    bandName={game.band.name}
                    genre={game.band.genre}
                    coverId={representativeWork.coverId}
                    releaseLabel={`Y${String(Math.floor((representativeWork.releasedInMonth - 1) / 12) + 1).padStart(2, "0")} · ${
                      representativeWork.kind === "single" ? "SINGLE" : "LP"
                    }`}
                    showVinylSleeve
                    size="fill"
                    className="ending-experience__album-cover"
                  />
                  <div>
                    <strong>《{representativeWork.title}》</strong>
                    <p>
                      {representativeWork.kind === "single" ? "单曲" : "正式专辑"} ·{" "}
                      {formatCareerMonth(representativeWork.releasedInMonth)}
                    </p>
                    <ul aria-label="代表作品数据">
                      <li className="ending-experience__critic-score">
                        <StarIcon size={14} weight="fill" aria-hidden="true" />
                        乐评 {representativeWork.criticScore.toFixed(1)} / 10
                      </li>
                      <li>{representativeWork.chartLabel}</li>
                      <li>
                        {formatNumber(representativeWork.streams)} 次首月播放
                      </li>
                      {Number.isFinite(representativeWork.totalRoyalties) && (
                        <li>
                          累计版税{" "}
                          {formatCurrency(representativeWork.totalRoyalties)}
                        </li>
                      )}
                      {representativeWork.awardWon && (
                        <li className="ending-experience__encore-pill">
                          {representativeWork.awardWon}
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
                {representativeWork.comments[0]?.text && (
                  <blockquote className="ending-experience__critic-blurb">
                    “{representativeWork.comments[0].text}” ——{" "}
                    {representativeWork.comments[0].author}
                  </blockquote>
                )}
              </div>
            ) : (
              <p className="ending-experience__empty">
                没有留下正式录音作品，但排练室里的声音仍被成员记得。
              </p>
            )}
          </section>

          <section
            className="ending-experience__spotlight"
            aria-labelledby="ending-performance-title"
          >
            <div className="ending-experience__section-heading">
              <MicrophoneStageIcon
                size={20}
                weight="duotone"
                aria-hidden="true"
              />
              <div>
                <span>DEFINING SHOW</span>
                <h3 id="ending-performance-title">关键演出</h3>
              </div>
            </div>
            {keyPerformance ? (
              <div className="ending-experience__feature-card">
                <ArtworkImage
                  artwork={resolveKeyPerformanceVenueArtwork(keyPerformance)}
                  className="ending-experience__feature-mark"
                  sizes="72px"
                />
                <div>
                  <strong>{keyPerformance.title}</strong>
                  <p>{formatCareerMonth(keyPerformance.month)}</p>
                  <ul aria-label="关键演出数据">
                    <li>{keyPerformance.venueLevel} 级场地</li>
                    <li>
                      {PERFORMANCE_RATING_LABELS[keyPerformance.rating]}
                    </li>
                    {keyPerformance.encoreSucceeded && (
                      <li className="ending-experience__encore-pill">
                        Encore 返场封神
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="ending-experience__empty">
                没有宏大的舞台，只有许多真实的排练与选择。
              </p>
            )}
          </section>
        </div>

        <section
          className="ending-experience__members"
          aria-labelledby="ending-members-title"
        >
          <div className="ending-experience__section-heading">
            <UsersThreeIcon size={20} weight="duotone" aria-hidden="true" />
            <div>
              <span>FINAL LINEUP</span>
              <h3 id="ending-members-title">五名成员最终状态</h3>
            </div>
          </div>
          <ol
            className="ending-experience__member-grid"
            aria-label="五名成员最终状态"
          >
            {members.map((member) => {
              const artwork = resolveMemberArtwork(member);
              return (
                <li
                  key={member.memberId}
                  className="ending-experience__member-card"
                >
                  <header>
                    <PortraitPlaceholder
                      name={member.name}
                      size="lg"
                      src={artwork?.src}
                      srcSet={artwork?.srcSet}
                      sizes={artwork?.sizes}
                      objectPosition={artwork?.focalPoint}
                      alt={artwork?.alt ?? member.name}
                      className="ending-experience__member-portrait"
                    />
                    <div>
                      <strong>{member.name}</strong>
                      <span>
                        {ROLE_LABELS[member.role]} · {member.talentName}
                      </span>
                    </div>
                  </header>
                  <p>{member.headline}</p>
                  <div className="ending-experience__member-state">
                    <StatusBadge
                      tone={bondTone(member.bond)}
                      showIcon={false}
                    >
                      羁绊 {member.bond}
                    </StatusBadge>
                    <span>心态 {MEMBER_MOOD_LABELS[member.mood]}</span>
                  </div>
                  <div
                    className="ending-experience__belonging"
                    role="meter"
                    aria-label={`${member.name}羁绊`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={member.bond}
                  >
                    <span style={{ width: `${member.bond}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section
          className="ending-experience__timeline-section"
          aria-labelledby="ending-timeline-title"
        >
          <div className="ending-experience__section-heading">
            <CalendarBlankIcon
              size={20}
              weight="duotone"
              aria-hidden="true"
            />
            <div>
              <span>SELECTED MOMENTS</span>
              <h3 id="ending-timeline-title">精选时间线</h3>
            </div>
          </div>
          {timeline.length > 0 ? (
            <ol className="ending-experience__timeline">
              {timeline.map((entry, index) => (
                <li key={`${entry.id}-${index}`}>
                  <div className="ending-experience__timeline-date">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <time>{formatCareerMonth(entry.month)}</time>
                  </div>
                  <div className="ending-experience__timeline-copy">
                    <strong>{entry.title}</strong>
                    <p>{entry.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="ending-experience__empty">
              这份旧档案没有保留可读取的时间线。
            </p>
          )}
        </section>
      </article>
    </Dialog>
  );
}
