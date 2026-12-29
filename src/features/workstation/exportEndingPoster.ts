import {
  resolveProceduralAlbumCover,
  type ProceduralAlbumCoverTemplate,
} from "../../components/ui/ProceduralAlbumCover";
import {
  LEGACY_PORTRAITS,
  portraitArtwork,
  resolveAlbumCover,
  resolveStagePortraitArtwork,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import { getBandRankByLevel } from "../../data/eras";
import {
  calculateBandChemistry,
  type EndingMemberSummary,
  type EndingReason,
  type GameState,
  type MemberMood,
  type MemberRole,
  type PerformanceRating,
  type TimelineEntry,
  type VenueLevel,
} from "../../domain";

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1920;

export interface PosterRenderOptions {
  /** Maximum milliseconds to wait for each member portrait image before falling back to monogram. */
  imageTimeoutMs?: number;
  /** Skip loading external portrait images and render monogram fallbacks directly. */
  skipExternalImages?: boolean;
  /** Optional stamp date override for deterministic exports/tests. */
  exportDate?: Date;
}

export type PosterDownloadResult =
  | { ok: true; filename: string }
  | { ok: false; error: string };

interface GenrePosterPalette {
  label: string;
  primary: string;
  secondary: string;
  highlight: string;
  softWash: string;
  sleeveDeep: string;
  sleeveBase: string;
  sleeveMid: string;
}

const FONT_DISPLAY =
  '"Noto Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif';
const FONT_SANS =
  '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const FONT_MONO =
  '"JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace';

const INDIE_POSTER_PALETTE: GenrePosterPalette = {
  label: "INDIE ROCK · 独立摇滚",
  primary: "#58b5a8",
  secondary: "#e0a96d",
  highlight: "#b6e3da",
  softWash: "rgba(88, 181, 168, 0.20)",
  sleeveDeep: "#0c1414",
  sleeveBase: "#162423",
  sleeveMid: "#223634",
};

const GENRE_POSTER_PALETTES: Readonly<
  Partial<Record<string, GenrePosterPalette>>
> = {
  indie: INDIE_POSTER_PALETTE,
};

const ENDING_REASON_LABELS: Readonly<Record<EndingReason, string>> = {
  twentiethAnniversary: "乐队走过二十周年",
  memberBreakup: "成员决裂，乐队解散",
  debtBreakup: "债务危机，乐队解散",
  playerEnded: "队长决定结束乐队生涯",
  specialStory: "一段特殊经历为乐队画下句点",
};

const ROLE_SHORT_LABELS: Readonly<Record<MemberRole, string>> = {
  leader: "队长 / 主唱",
  leadGuitar: "主音吉他",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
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

const VENUE_TIER_LABELS: Readonly<Record<VenueLevel, string>> = {
  1: "LV.1 小型现场",
  2: "LV.2 LIVEHOUSE",
  3: "LV.3 中型专场",
  4: "LV.4 体育馆 / 音乐节",
  5: "LV.5 万人巡演场馆",
};

const MOOD_RIM_COLORS: Readonly<Record<MemberMood, string>> = {
  hyped: "#f0b354",
  steady: "#6ebf8b",
  strained: "#e0b354",
  burnt: "#e05a54",
};

const MONOGRAM_BACKGROUNDS: readonly string[] = [
  "#634136",
  "#375956",
  "#4c4266",
  "#695238",
  "#415262",
];

interface PosterMemberRow extends EndingMemberSummary {
  mood: MemberMood;
  avatarId: string;
  isPlayer: boolean;
  portraitSrc?: string;
  monogram: string;
  monogramBg: string;
}

export function sanitizePosterFilename(bandName: string): string {
  const cleaned = bandName
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 48);
  const safeBandName = cleaned.length > 0 ? cleaned : "未命名乐队";
  return `${safeBandName}-乐队生涯纪念海报.png`;
}

function measureWidth(ctx: CanvasRenderingContext2D, text: string): number {
  const measured = ctx.measureText(text);
  if (typeof measured?.width === "number" && Number.isFinite(measured.width)) {
    return measured.width;
  }
  return text.length * 14;
}

function tokenizeMixedText(paragraph: string): string[] {
  const tokens: string[] = [];
  let asciiBuffer = "";
  const flushAscii = () => {
    if (asciiBuffer.length > 0) {
      tokens.push(asciiBuffer);
      asciiBuffer = "";
    }
  };

  for (const ch of Array.from(paragraph)) {
    if (/[A-Za-z0-9._-]/.test(ch)) {
      asciiBuffer += ch;
    } else if (ch === " ") {
      flushAscii();
      tokens.push(" ");
    } else {
      flushAscii();
      tokens.push(ch);
    }
  }
  flushAscii();
  return tokens;
}

function truncateLineWithEllipsis(
  ctx: CanvasRenderingContext2D,
  line: string,
  maxWidth: number,
): string {
  const ellipsis = "…";
  const trimmed = line.trimEnd();
  if (measureWidth(ctx, trimmed + ellipsis) <= maxWidth) {
    return trimmed + ellipsis;
  }
  const chars = Array.from(trimmed);
  while (chars.length > 0) {
    chars.pop();
    const candidate = chars.join("").trimEnd() + ellipsis;
    if (measureWidth(ctx, candidate) <= maxWidth) {
      return candidate;
    }
  }
  return ellipsis;
}

/**
 * Wraps mixed CJK and Latin text cleanly to fit inside `maxWidth` on a Canvas 2D context,
 * truncating with an ellipsis if `maxLines` is exceeded.
 */
export function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines?: number,
): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized || maxWidth <= 0) {
    return [];
  }
  const limit =
    typeof maxLines === "number" && maxLines > 0
      ? Math.floor(maxLines)
      : Number.POSITIVE_INFINITY;

  const lines: string[] = [];
  let truncated = false;

  const paragraphs = normalized.split("\n");
  for (let pIndex = 0; pIndex < paragraphs.length; pIndex += 1) {
    const paragraph = paragraphs[pIndex].trim();
    if (!paragraph) continue;

    const tokens = tokenizeMixedText(paragraph);
    let currentLine = "";

    const pushCurrentLine = (): boolean => {
      if (lines.length + 1 >= limit) {
        truncated = true;
        return false;
      }
      lines.push(currentLine.trimEnd());
      currentLine = "";
      return true;
    };

    for (let tIndex = 0; tIndex < tokens.length; tIndex += 1) {
      const token = tokens[tIndex];
      if (token === " " && currentLine.length === 0) {
        continue;
      }

      const candidate = currentLine + token;
      if (measureWidth(ctx, candidate) <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine.length > 0) {
        if (!pushCurrentLine()) {
          lines.push(truncateLineWithEllipsis(ctx, currentLine, maxWidth));
          return lines;
        }
        if (token === " ") {
          continue;
        }
      }

      if (measureWidth(ctx, token) > maxWidth) {
        const chars = Array.from(token);
        for (const ch of chars) {
          const nextCandidate = currentLine + ch;
          if (
            currentLine.length > 0 &&
            measureWidth(ctx, nextCandidate) > maxWidth
          ) {
            if (!pushCurrentLine()) {
              lines.push(truncateLineWithEllipsis(ctx, currentLine, maxWidth));
              return lines;
            }
            currentLine = ch;
          } else {
            currentLine = nextCandidate;
          }
        }
      } else {
        currentLine = token;
      }
    }

    if (currentLine.trim().length > 0) {
      const hasMoreParagraphs = paragraphs
        .slice(pIndex + 1)
        .some((item) => item.trim().length > 0);
      if (lines.length + 1 === limit && hasMoreParagraphs) {
        lines.push(truncateLineWithEllipsis(ctx, currentLine, maxWidth));
        return lines;
      }
      lines.push(currentLine.trimEnd());
      if (lines.length >= limit) {
        truncated = hasMoreParagraphs;
        break;
      }
    }
  }

  if (truncated && lines.length > 0) {
    lines[lines.length - 1] = truncateLineWithEllipsis(
      ctx,
      lines[lines.length - 1],
      maxWidth,
    );
  }

  return lines.slice(0, limit);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    bg: string;
    border: string;
    color: string;
    fontSize?: number;
    paddingX?: number;
    height?: number;
    maxWidth?: number;
  },
): number {
  const fontSize = options.fontSize ?? 16;
  const paddingX = options.paddingX ?? 16;
  const height = options.height ?? 34;

  ctx.save();
  ctx.font = `700 ${fontSize}px ${FONT_SANS}`;
  const displayText =
    options.maxWidth !== undefined
      ? (wrapCanvasText(ctx, text, options.maxWidth - paddingX * 2, 1)[0] ??
        text)
      : text;
  const textW = measureWidth(ctx, displayText);
  const pillW = Math.min(
    options.maxWidth ?? Number.POSITIVE_INFINITY,
    Math.ceil(textW + paddingX * 2),
  );

  drawRoundedRect(ctx, x, y, pillW, height, height / 2);
  ctx.fillStyle = options.bg;
  ctx.fill();
  ctx.strokeStyle = options.border;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = options.color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(displayText, x + paddingX, y + height / 2 + 1);
  ctx.restore();

  return pillW;
}

function drawSectionHeader(
  ctx: CanvasRenderingContext2D,
  kicker: string,
  title: string,
  x: number,
  y: number,
  width: number,
  accent: string,
): void {
  ctx.save();
  ctx.fillStyle = accent;
  ctx.font = `700 14px ${FONT_MONO}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(kicker, x, y);

  ctx.fillStyle = "#f3ece2";
  ctx.font = `700 22px ${FONT_DISPLAY}`;
  ctx.fillText(title, x, y + 28);

  const titleW = measureWidth(ctx, title);
  const lineStart = x + Math.max(titleW + 18, 128);
  if (lineStart < x + width - 12) {
    ctx.strokeStyle = "rgba(243, 236, 226, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lineStart, y + 20);
    ctx.lineTo(x + width, y + 20);
    ctx.stroke();
  }
  ctx.restore();
}

function formatCareerMonth(month: number): string {
  if (!Number.isFinite(month)) return "未记录";
  const safe = Math.max(0, Math.round(month));
  if (safe === 0) return "组队之初";
  const year = Math.floor((safe - 1) / 12) + 1;
  const monthInYear = ((safe - 1) % 12) + 1;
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

function clampBond(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function fallbackHeadline(bond: number): string {
  if (bond >= 80) return "仍把乐队视作最重要的归属";
  if (bond >= 50) return "带着共同的记忆继续音乐生活";
  if (bond >= 20) return "在分歧之后找到了自己的方向";
  return "告别漫长拉扯，走向新的生活";
}

function resolveMemberRows(game: GameState): PosterMemberRow[] {
  const summaries = game.endingSummary?.memberSummaries ?? [];
  const summaryById = new Map(summaries.map((item) => [item.memberId, item]));
  const seen = new Set<string>();

  const rows: PosterMemberRow[] = game.members
    .slice(0, 5)
    .map((member, index) => {
      const summary = summaryById.get(member.id);
      const bond = clampBond(summary?.bond ?? member.bond);
      seen.add(member.id);

      const portraitResource = member.isPlayer
        ? PLAYER_AVATARS.find((avatar) => avatar.id === member.avatarId)
            ?.portrait
        : CANDIDATES.find(
            (candidate) =>
              candidate.id === member.avatarId || candidate.id === member.id,
          )?.portrait;

      const stagePortrait =
        resolveStagePortraitArtwork(member.avatarId, "96px") ??
        resolveStagePortraitArtwork(member.id, "96px");

      let portraitSrc: string | undefined = stagePortrait?.src;
      if (!portraitSrc && portraitResource?.available) {
        portraitSrc = portraitArtwork(portraitResource, "96px").src;
      } else if (!portraitSrc) {
        const legacyId = member.avatarId || member.id;
        if (Object.hasOwn(LEGACY_PORTRAITS, legacyId)) {
          portraitSrc =
            LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS].src;
        }
      }

      const name = summary?.name.trim() || member.name;
      const monogram =
        portraitResource?.placeholder.monogram ??
        (Array.from(name)[0] || "?").toUpperCase();

      return {
        memberId: member.id,
        name,
        role: summary?.role ?? member.role,
        headline: summary?.headline.trim() || fallbackHeadline(bond),
        bond,
        mood: member.mood,
        avatarId: member.avatarId,
        isPlayer: member.isPlayer,
        portraitSrc,
        monogram,
        monogramBg: MONOGRAM_BACKGROUNDS[index % MONOGRAM_BACKGROUNDS.length],
      };
    });

  for (const summary of summaries) {
    if (rows.length >= 5 || seen.has(summary.memberId)) continue;
    const bond = clampBond(summary.bond);
    const name = summary.name.trim() || "未署名成员";
    rows.push({
      ...summary,
      name,
      headline: summary.headline.trim() || fallbackHeadline(bond),
      bond,
      mood: "steady",
      avatarId: summary.memberId,
      isPlayer: summary.role === "leader",
      portraitSrc: undefined,
      monogram: (Array.from(name)[0] || "?").toUpperCase(),
      monogramBg:
        MONOGRAM_BACKGROUNDS[rows.length % MONOGRAM_BACKGROUNDS.length],
    });
  }

  return rows;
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

function selectPosterTimeline(
  history: readonly TimelineEntry[],
): TimelineEntry[] {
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

  if (ordered.length <= 5) return ordered;
  return [ordered[0], ...ordered.slice(-4)];
}

function defaultImageTimeoutMs(): number {
  if (
    typeof navigator !== "undefined" &&
    /jsdom/i.test(navigator.userAgent ?? "")
  ) {
    return 40;
  }
  return 2_000;
}

function tryLoadPortraitImage(
  src: string | undefined,
  timeoutMs: number,
): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (img: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      globalThis.clearTimeout(timer);
      resolve(img);
    };

    const timer = globalThis.setTimeout(() => finish(null), timeoutMs);
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => finish(img);
      img.onerror = () => finish(null);
      img.src = src;
    } catch {
      finish(null);
    }
  });
}

function drawMiniProceduralVinylSleeve(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  template: ProceduralAlbumCoverTemplate,
  palette: GenrePosterPalette,
  workTitle: string,
  coverImage?: HTMLImageElement | null,
): void {
  ctx.save();

  // Half-peeking vinyl record disc on the right side
  const discCx = x + size + 12;
  const discCy = y + size / 2;
  const discR = size * 0.45;
  ctx.beginPath();
  ctx.arc(discCx, discCy, discR, 0, Math.PI * 2);
  ctx.fillStyle = "#110f0e";
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();

  for (const ratio of [0.85, 0.72, 0.58]) {
    ctx.beginPath();
    ctx.arc(discCx, discCy, discR * ratio, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(discCx, discCy, discR * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = palette.primary;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(discCx, discCy, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#0e0b0a";
  ctx.fill();

  drawRoundedRect(ctx, x, y, size, size, 8);
  ctx.clip();

  let drewIllustratedCover = false;
  if (coverImage) {
    try {
      ctx.drawImage(coverImage, x, y, size, size);
      drewIllustratedCover = true;
    } catch {
      drewIllustratedCover = false;
    }
  }

  if (!drewIllustratedCover) {
    const bgGrad = ctx.createLinearGradient(x, y, x + size, y + size);
    bgGrad.addColorStop(0, palette.sleeveMid);
    bgGrad.addColorStop(0.55, palette.sleeveBase);
    bgGrad.addColorStop(1, palette.sleeveDeep);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, size, size);

    switch (template) {
      case "stage-light": {
        ctx.fillStyle = palette.softWash;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.28, y + 12);
        ctx.lineTo(x + 4, y + size);
        ctx.lineTo(x + size * 0.72, y + size);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(255, 224, 178, 0.18)";
        ctx.beginPath();
        ctx.moveTo(x + size * 0.72, y + 12);
        ctx.lineTo(x + size * 0.25, y + size);
        ctx.lineTo(x + size - 4, y + size);
        ctx.closePath();
        ctx.fill();

        for (const ratio of [0.28, 0.72]) {
          ctx.beginPath();
          ctx.arc(x + size * ratio, y + 14, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = palette.highlight;
          ctx.fill();
        }
        break;
      }

      case "city-noise": {
        const bars = [0.35, 0.58, 0.8, 0.45, 0.92, 0.65, 0.74, 0.5, 0.84, 0.4];
        const barW = (size - 24) / bars.length;
        bars.forEach((ratio, idx) => {
          const bh = ratio * (size * 0.54);
          const bx = x + 12 + idx * barW;
          const by = y + size * 0.76 - bh;
          ctx.fillStyle = idx % 3 === 1 ? palette.primary : palette.secondary;
          ctx.globalAlpha = idx % 3 === 1 ? 0.85 : 0.42;
          ctx.fillRect(bx, by, Math.max(3, barW - 3), bh);
        });
        ctx.globalAlpha = 1;
        break;
      }

      case "night-route": {
        const horizonY = y + size * 0.55;
        ctx.beginPath();
        ctx.arc(x + size / 2, horizonY - 6, size * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = palette.primary;
        ctx.fill();
        ctx.fillStyle = palette.sleeveDeep;
        ctx.fillRect(x, horizonY, size, size - (horizonY - y));
        ctx.strokeStyle = palette.highlight;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, horizonY);
        ctx.lineTo(x + size, horizonY);
        ctx.stroke();

        ctx.strokeStyle = palette.primary;
        ctx.beginPath();
        ctx.moveTo(x + size / 2, horizonY);
        ctx.lineTo(x + 12, y + size);
        ctx.moveTo(x + size / 2, horizonY);
        ctx.lineTo(x + size - 12, y + size);
        ctx.stroke();
        break;
      }

      case "vinyl-ring": {
        const cx = x + size * 0.56;
        const cy = y + size * 0.44;
        for (const r of [size * 0.36, size * 0.27, size * 0.18]) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle =
            r > size * 0.3 ? palette.primary : "rgba(243, 236, 226, 0.36)";
          ctx.lineWidth = r > size * 0.3 ? 2.5 : 1.1;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = palette.highlight;
        ctx.fill();
        break;
      }

      case "tape-collage": {
        ctx.save();
        ctx.translate(x + size / 2, y + size * 0.44);
        ctx.rotate(-0.2);
        ctx.fillStyle = palette.primary;
        ctx.fillRect(-size * 0.44, -12, size * 0.88, 22);
        ctx.rotate(0.32);
        ctx.fillStyle = palette.secondary;
        ctx.fillRect(-size * 0.38, 4, size * 0.76, 16);
        ctx.restore();
        break;
      }

      case "monolith": {
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size * 0.34, size * 0.26, 0, Math.PI * 2);
        ctx.fillStyle = palette.softWash;
        ctx.fill();
        ctx.fillStyle = palette.sleeveDeep;
        ctx.strokeStyle = palette.secondary;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.4, y + size * 0.18);
        ctx.lineTo(x + size * 0.6, y + size * 0.18);
        ctx.lineTo(x + size * 0.65, y + size * 0.76);
        ctx.lineTo(x + size * 0.35, y + size * 0.76);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
    }
  }

  const scrim = ctx.createLinearGradient(x, y + size * 0.56, x, y + size);
  scrim.addColorStop(0, "rgba(14, 11, 10, 0)");
  scrim.addColorStop(1, "rgba(14, 11, 10, 0.92)");
  ctx.fillStyle = scrim;
  ctx.fillRect(x, y + size * 0.56, size, size * 0.44);

  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size * 0.45, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 245, 232, 0.08)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#f3ece2";
  ctx.font = `700 13px ${FONT_DISPLAY}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const sleeveLabel =
    wrapCanvasText(ctx, workTitle, size - 20, 1)[0] ?? workTitle;
  ctx.fillText(sleeveLabel, x + 10, y + size - 12);

  ctx.restore();
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, 8);
  ctx.strokeStyle = "rgba(243, 236, 226, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawMonogramCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  monogram: string,
  bgColor: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = bgColor;
  ctx.fill();

  const sheen = ctx.createLinearGradient(
    cx - radius,
    cy - radius,
    cx + radius,
    cy + radius,
  );
  sheen.addColorStop(0, "rgba(255, 245, 230, 0.18)");
  sheen.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  ctx.fillStyle = sheen;
  ctx.fill();

  ctx.fillStyle = "#f3ece2";
  ctx.font = `800 ${Math.round(radius * 0.82)}px ${FONT_DISPLAY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(monogram, cx, cy + 2);
  ctx.restore();
}

function drawMemberPortraitCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  image: HTMLImageElement | null,
  member: PosterMemberRow,
): void {
  let drewImage = false;
  if (image) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    try {
      ctx.drawImage(image, cx - radius, cy - radius, radius * 2, radius * 2);
      drewImage = true;
    } catch {
      drewImage = false;
    }
    ctx.restore();
  }

  if (!drewImage) {
    drawMonogramCircle(ctx, cx, cy, radius, member.monogram, member.monogramBg);
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.strokeStyle = MOOD_RIM_COLORS[member.mood];
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/**
 * Pure client-side HTML5 Canvas renderer generating a 1080×1920 editorial
 * vinyl archive ending poster for Stay for the Encore 3.0.
 */
export async function renderEndingPosterToCanvas(
  game: GameState,
  options: PosterRenderOptions = {},
): Promise<HTMLCanvasElement> {
  if (typeof document === "undefined") {
    throw new Error("当前环境不支持画布渲染");
  }

  const canvas = document.createElement("canvas");
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("无法初始化海报画布，请更换现代浏览器重试");
  }

  const palette =
    GENRE_POSTER_PALETTES[game.band.genre] ?? INDIE_POSTER_PALETTE;
  const summary = game.endingSummary;
  const reason = summary?.reason ?? game.endingReason;
  const reasonLabel = reason
    ? ENDING_REASON_LABELS[reason]
    : "这段乐队生涯已经结束";
  const endingTitle = summary?.title.trim() || "乐队生涯档案";
  const finalRankTitle =
    summary?.finalRankTitle?.trim() ||
    getBandRankByLevel(game.band.rankLevel).title;
  const awardsWonCount =
    summary?.awardsWonCount ??
    game.band.awardsHistory.filter((entry) => entry.awardWon !== null).length;
  const years = Math.max(
    1,
    Math.ceil(Math.max(1, game.calendar.completedMonths) / 12),
  );
  const biography =
    summary?.biography.trim() ||
    `${game.band.name}共同走过了${years}年，排练室、作品与舞台记录了这支乐队留下的声音。`;
  const tags = Array.from(
    new Set(
      (summary?.tags ?? [])
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0),
    ),
  ).slice(0, 2);
  const chemistryTraits = calculateBandChemistry(game.members);
  const representativeWork = selectRepresentativeWork(game);
  const keyPerformance = selectKeyPerformance(game);
  const members = resolveMemberRows(game);
  const timeline = selectPosterTimeline(game.history);
  const totalRoyalties = game.releasedWorks.reduce(
    (sum, work) =>
      sum + (Number.isFinite(work.totalRoyalties) ? work.totalRoyalties : 0),
    0,
  );

  const timeoutMs = options.imageTimeoutMs ?? defaultImageTimeoutMs();
  const representativeCoverArtwork = representativeWork
    ? resolveAlbumCover(representativeWork.coverId)
    : undefined;
  const [loadedPortraits, loadedCoverImage]: [
    Array<HTMLImageElement | null>,
    HTMLImageElement | null,
  ] = options.skipExternalImages
    ? [members.map(() => null), null]
    : await Promise.all([
        Promise.all(
          members.map((member) =>
            tryLoadPortraitImage(member.portraitSrc, timeoutMs),
          ),
        ),
        tryLoadPortraitImage(representativeCoverArtwork?.src, timeoutMs),
      ]);

  const marginX = 64;
  const contentW = POSTER_WIDTH - marginX * 2; // 952

  // ── Background: Warm dark charcoal + tungsten amber + active genre atmosphere ──
  const bgGradient = ctx.createLinearGradient(0, 0, 0, POSTER_HEIGHT);
  bgGradient.addColorStop(0, "#16110f");
  bgGradient.addColorStop(0.45, "#0e0b0a");
  bgGradient.addColorStop(1, "#14100d");
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  const tungstenGlow = ctx.createRadialGradient(
    320,
    120,
    20,
    320,
    120,
    620,
  );
  tungstenGlow.addColorStop(0, "rgba(224, 142, 69, 0.22)");
  tungstenGlow.addColorStop(1, "rgba(224, 142, 69, 0)");
  ctx.fillStyle = tungstenGlow;
  ctx.fillRect(0, 0, POSTER_WIDTH, 760);

  const genreGlow = ctx.createRadialGradient(920, 260, 20, 920, 260, 560);
  genreGlow.addColorStop(0, palette.softWash);
  genreGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = genreGlow;
  ctx.fillRect(0, 0, POSTER_WIDTH, 900);

  const bottomGlow = ctx.createRadialGradient(
    180,
    1760,
    20,
    180,
    1760,
    520,
  );
  bottomGlow.addColorStop(0, palette.softWash);
  bottomGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 1200, POSTER_WIDTH, 720);

  ctx.save();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.035)";
  ctx.lineWidth = 1;
  for (let col = 1; col < 4; col += 1) {
    const gx = marginX + (contentW / 4) * col;
    ctx.beginPath();
    ctx.moveTo(gx, 40);
    ctx.lineTo(gx, POSTER_HEIGHT - 40);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, 28, 28, POSTER_WIDTH - 56, POSTER_HEIGHT - 56, 12);
  ctx.strokeStyle = "rgba(243, 236, 226, 0.15)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.primary;
  ctx.fillRect(28, 28, POSTER_WIDTH - 56, 5);
  ctx.restore();

  // ── Section 1: Top Vinyl Groove Arc + Header ──
  ctx.save();
  drawRoundedRect(ctx, 29, 29, POSTER_WIDTH - 58, POSTER_HEIGHT - 58, 11);
  ctx.clip();

  const vinylCx = 948;
  const vinylCy = 152;
  ctx.beginPath();
  ctx.arc(vinylCx, vinylCy, 236, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(9, 7, 6, 0.72)";
  ctx.fill();

  for (let r = 236; r >= 92; r -= 16) {
    ctx.beginPath();
    ctx.arc(vinylCx, vinylCy, r, 0, Math.PI * 2);
    ctx.strokeStyle =
      r === 236 ? "rgba(243, 236, 226, 0.22)" : "rgba(243, 236, 226, 0.08)";
    ctx.lineWidth = r === 236 ? 1.8 : 1;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(vinylCx, vinylCy, 76, 0, Math.PI * 2);
  ctx.fillStyle = palette.primary;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(vinylCx, vinylCy, 66, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(14, 11, 10, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(vinylCx, vinylCy, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#0e0b0a";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = palette.highlight;
  ctx.font = `700 17px ${FONT_MONO}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("STAY FOR THE ENCORE · FINAL ARCHIVE", marginX, 92);

  ctx.fillStyle = "#f3ece2";
  ctx.font = `800 50px ${FONT_DISPLAY}`;
  const bandNameLines = wrapCanvasText(ctx, game.band.name, 680, 2);
  bandNameLines.forEach((line, idx) => {
    ctx.fillText(line, marginX, 158 + idx * 54);
  });

  const subMetaY = bandNameLines.length > 1 ? 236 : 202;
  const genrePillW = drawPill(ctx, palette.label, marginX, subMetaY - 22, {
    bg: palette.softWash,
    border: palette.primary,
    color: "#f3ece2",
    fontSize: 15,
    paddingX: 16,
    height: 32,
  });

  const rankPillW = drawPill(
    ctx,
    finalRankTitle,
    marginX + genrePillW + 10,
    subMetaY - 22,
    {
      bg: "rgba(240, 190, 92, 0.18)",
      border: "rgba(240, 190, 92, 0.65)",
      color: "#ffe29a",
      fontSize: 15,
      paddingX: 14,
      height: 32,
    },
  );

  ctx.fillStyle = "#b9aea0";
  ctx.font = `600 17px ${FONT_MONO}`;
  ctx.fillText(
    `${years} 年生涯 · ${formatNumber(game.calendar.completedMonths)} 个月`,
    marginX + genrePillW + rankPillW + 24,
    subMetaY,
  );
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(marginX, 260);
  ctx.lineTo(marginX + contentW, 260);
  ctx.stroke();
  ctx.restore();

  // ── Section 2: Giant Ending Title + Reason/Tag/Chemistry Pills + Stats Strip ──
  ctx.save();
  const titleFontSize = Array.from(endingTitle).length > 6 ? 58 : 74;
  ctx.fillStyle = "#f3ece2";
  ctx.font = `900 ${titleFontSize}px ${FONT_DISPLAY}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const wrappedEndingTitle = wrapCanvasText(ctx, endingTitle, contentW, 1);
  ctx.fillText(wrappedEndingTitle[0] ?? endingTitle, marginX, 344);
  ctx.restore();

  let pillX = marginX;
  const pillY = 368;
  const pillMaxRight = marginX + contentW;

  const reasonW = drawPill(ctx, reasonLabel, pillX, pillY, {
    bg: "rgba(224, 142, 69, 0.18)",
    border: "rgba(224, 142, 69, 0.56)",
    color: "#ffd6a5",
    fontSize: 15,
    paddingX: 15,
    height: 34,
    maxWidth: 340,
  });
  pillX += reasonW + 10;

  for (const tag of tags) {
    if (pillX + 110 > pillMaxRight) break;
    const w = drawPill(ctx, tag, pillX, pillY, {
      bg: palette.softWash,
      border: palette.primary,
      color: "#f3ece2",
      fontSize: 15,
      paddingX: 14,
      height: 34,
      maxWidth: pillMaxRight - pillX,
    });
    pillX += w + 10;
  }

  for (const trait of chemistryTraits.slice(0, 2)) {
    if (pillX + 110 > pillMaxRight) break;
    const w = drawPill(ctx, `✦ ${trait.name}`, pillX, pillY, {
      bg: "rgba(243, 236, 226, 0.08)",
      border: "rgba(243, 236, 226, 0.28)",
      color: "#f3ece2",
      fontSize: 14,
      paddingX: 13,
      height: 34,
      maxWidth: pillMaxRight - pillX,
    });
    pillX += w + 10;
  }

  // Career Stats Strip (5 columns including Golden Melody Awards)
  const statsY = 424;
  const statsH = 92;
  ctx.save();
  drawRoundedRect(ctx, marginX, statsY, contentW, statsH, 10);
  ctx.fillStyle = "rgba(23, 19, 17, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.15)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const statsItems = [
    {
      label: "生涯跨度",
      value: `${formatNumber(game.calendar.completedMonths)} 个月`,
      accent: false,
    },
    {
      label: "发行作品",
      value: `${formatNumber(game.releasedWorks.length)} 部`,
      accent: false,
    },
    {
      label: "金曲大赏",
      value: `${formatNumber(awardsWonCount)} 座`,
      accent: awardsWonCount > 0,
    },
    {
      label: "完成演出",
      value: `${formatNumber(game.performanceRecords.length)} 场`,
      accent: false,
    },
    {
      label: "累计版税",
      value: formatCurrency(totalRoyalties),
      accent: totalRoyalties > 0,
    },
  ];
  const statColW = contentW / statsItems.length;
  statsItems.forEach((item, idx) => {
    const colX = marginX + idx * statColW;
    if (idx > 0) {
      ctx.strokeStyle = "rgba(243, 236, 226, 0.12)";
      ctx.beginPath();
      ctx.moveTo(colX, statsY + 14);
      ctx.lineTo(colX, statsY + statsH - 14);
      ctx.stroke();
    }
    ctx.fillStyle = "#948779";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(item.label, colX + 16, statsY + 34);

    ctx.fillStyle = item.accent ? palette.highlight : "#f3ece2";
    ctx.font = `800 22px ${FONT_MONO}`;
    const safeVal =
      wrapCanvasText(ctx, item.value, statColW - 26, 1)[0] ?? item.value;
    ctx.fillText(safeVal, colX + 16, statsY + 69);
  });
  ctx.restore();

  // ── Section 3: Multi-line Wrapped Career Biography ──
  const bioHeaderY = 558;
  drawSectionHeader(
    ctx,
    "CAREER NOTES",
    "生涯小传",
    marginX,
    bioHeaderY,
    contentW,
    palette.highlight,
  );

  const bioBoxY = 602;
  const bioBoxH = 140;
  ctx.save();
  drawRoundedRect(ctx, marginX, bioBoxY, contentW, bioBoxH, 10);
  ctx.fillStyle = "rgba(23, 19, 17, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.1)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = palette.primary;
  ctx.fillRect(marginX, bioBoxY + 14, 4, bioBoxH - 28);

  ctx.fillStyle = "#e6ddd1";
  ctx.font = `500 20px ${FONT_SANS}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const bioLines = wrapCanvasText(ctx, biography, contentW - 44, 4);
  bioLines.forEach((line, idx) => {
    ctx.fillText(line, marginX + 24, bioBoxY + 36 + idx * 30);
  });
  ctx.restore();

  // ── Section 4: Representative Work & Key Performance (Two-Column Cards) ──
  const spotlightY = 764;
  const spotlightH = 268;
  const cardGap = 24;
  const cardW = (contentW - cardGap) / 2;

  // Left card: Representative Work
  ctx.save();
  drawRoundedRect(ctx, marginX, spotlightY, cardW, spotlightH, 10);
  ctx.fillStyle = "rgba(23, 19, 17, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.14)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = palette.highlight;
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText("ESSENTIAL WORK · 代表作品", marginX + 22, spotlightY + 32);

  if (representativeWork) {
    const resolvedCover = resolveProceduralAlbumCover(
      representativeWork.coverId,
      game.band.genre,
      `${representativeWork.title}|${game.band.name}`,
    );
    drawMiniProceduralVinylSleeve(
      ctx,
      marginX + 22,
      spotlightY + 52,
      126,
      resolvedCover.template,
      palette,
      representativeWork.title,
      loadedCoverImage,
    );

    const textX = marginX + 194;
    const textMaxW = cardW - 214;

    ctx.fillStyle = "#f3ece2";
    ctx.font = `800 22px ${FONT_DISPLAY}`;
    const workNameLines = wrapCanvasText(
      ctx,
      `《${representativeWork.title}》`,
      textMaxW,
      2,
    );
    workNameLines.forEach((line, idx) => {
      ctx.fillText(line, textX, spotlightY + 76 + idx * 27);
    });

    const metaBaseY = spotlightY + (workNameLines.length > 1 ? 128 : 106);
    ctx.fillStyle = "#948779";
    ctx.font = `600 14px ${FONT_MONO}`;
    const kindLabel = representativeWork.kind === "single" ? "单曲" : "专辑";
    ctx.fillText(
      `${kindLabel} · ${formatCareerMonth(representativeWork.releasedInMonth)}`,
      textX,
      metaBaseY,
    );

    ctx.fillStyle = "#e0b354";
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(
      `★ 乐评 ${representativeWork.criticScore.toFixed(1)}/10`,
      textX,
      metaBaseY + 24,
    );

    ctx.fillStyle = palette.highlight;
    ctx.font = `700 14px ${FONT_SANS}`;
    const safeChartLabel =
      wrapCanvasText(ctx, representativeWork.chartLabel, textMaxW, 1)[0] ??
      representativeWork.chartLabel;
    ctx.fillText(safeChartLabel, textX, metaBaseY + 46);

    ctx.fillStyle = "#b9aea0";
    ctx.font = `500 13px ${FONT_SANS}`;
    const statsSubLine =
      representativeWork.totalRoyalties > 0
        ? `${formatNumber(representativeWork.streams)} 播放 · 版税 ${formatCurrency(representativeWork.totalRoyalties)}`
        : `${formatNumber(representativeWork.streams)} 次首月播放`;
    const safeStatsSubLine =
      wrapCanvasText(ctx, statsSubLine, textMaxW, 1)[0] ?? statsSubLine;
    ctx.fillText(safeStatsSubLine, textX, metaBaseY + 68);

    const topComment = representativeWork.comments[0]?.text?.trim();
    if (topComment) {
      ctx.fillStyle = "#c9bfb2";
      ctx.font = `500 14px ${FONT_SANS}`;
      const blurbLines = wrapCanvasText(ctx, `“${topComment}”`, cardW - 44, 2);
      blurbLines.forEach((line, idx) => {
        ctx.fillText(line, marginX + 22, spotlightY + 216 + idx * 21);
      });
    }
  } else {
    ctx.fillStyle = "#948779";
    ctx.font = `500 17px ${FONT_SANS}`;
    const emptyWorkLines = wrapCanvasText(
      ctx,
      "没有留下正式录音作品，但排练室里的每一段旋律仍被成员铭记。",
      cardW - 44,
      3,
    );
    emptyWorkLines.forEach((line, idx) => {
      ctx.fillText(line, marginX + 22, spotlightY + 112 + idx * 28);
    });
  }
  ctx.restore();

  // Right card: Key Performance
  const rightCardX = marginX + cardW + cardGap;
  ctx.save();
  drawRoundedRect(ctx, rightCardX, spotlightY, cardW, spotlightH, 10);
  ctx.fillStyle = "rgba(23, 19, 17, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.14)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = palette.highlight;
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText("DEFINING SHOW · 关键演出", rightCardX + 22, spotlightY + 32);

  if (keyPerformance) {
    const venueTagW = drawPill(
      ctx,
      VENUE_TIER_LABELS[keyPerformance.venueLevel],
      rightCardX + 22,
      spotlightY + 50,
      {
        bg: palette.softWash,
        border: palette.primary,
        color: "#f3ece2",
        fontSize: 13,
        paddingX: 12,
        height: 28,
      },
    );

    drawPill(
      ctx,
      PERFORMANCE_RATING_LABELS[keyPerformance.rating],
      rightCardX + 22 + venueTagW + 10,
      spotlightY + 50,
      {
        bg:
          keyPerformance.rating === "legendary"
            ? "rgba(224, 179, 84, 0.22)"
            : "rgba(243, 236, 226, 0.08)",
        border:
          keyPerformance.rating === "legendary"
            ? "rgba(224, 179, 84, 0.65)"
            : "rgba(243, 236, 226, 0.22)",
        color: keyPerformance.rating === "legendary" ? "#ffe09a" : "#f3ece2",
        fontSize: 13,
        paddingX: 12,
        height: 28,
      },
    );

    ctx.fillStyle = "#f3ece2";
    ctx.font = `800 24px ${FONT_DISPLAY}`;
    const showLines = wrapCanvasText(ctx, keyPerformance.title, cardW - 44, 2);
    showLines.forEach((line, idx) => {
      ctx.fillText(line, rightCardX + 22, spotlightY + 116 + idx * 32);
    });

    const showMetaY = spotlightY + (showLines.length > 1 ? 174 : 154);
    ctx.fillStyle = "#948779";
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillText(
      formatCareerMonth(keyPerformance.month),
      rightCardX + 22,
      showMetaY,
    );

    ctx.fillStyle = "#b9aea0";
    ctx.font = `500 15px ${FONT_SANS}`;
    const encoreNote = keyPerformance.encoreSucceeded
      ? " · ENCORE 返场封神"
      : keyPerformance.encoreAttempted
        ? " · 尝试返场"
        : "";
    ctx.fillText(
      `净收益 ${formatCurrency(keyPerformance.netPayment)} · 人气 ${
        keyPerformance.popularityChange >= 0 ? "+" : ""
      }${keyPerformance.popularityChange}${encoreNote}`,
      rightCardX + 22,
      showMetaY + 28,
    );

    const eqY = spotlightY + spotlightH - 22;
    const eqHeights = [10, 18, 14, 24, 16, 28, 20, 15, 22, 12, 19, 9];
    eqHeights.forEach((h, idx) => {
      ctx.fillStyle =
        idx % 3 === 0 ? palette.primary : "rgba(243, 236, 226, 0.2)";
      ctx.fillRect(rightCardX + 22 + idx * 14, eqY - h, 8, h);
    });
  } else {
    ctx.fillStyle = "#948779";
    ctx.font = `500 17px ${FONT_SANS}`;
    const emptyShowLines = wrapCanvasText(
      ctx,
      "没有宏大的舞台，只有许多真实而滚烫的排练与选择。",
      cardW - 44,
      3,
    );
    emptyShowLines.forEach((line, idx) => {
      ctx.fillText(line, rightCardX + 22, spotlightY + 112 + idx * 28);
    });
  }
  ctx.restore();

  // ── Section 5: 5-Member Final Lineup Cards ──
  const membersHeaderY = 1074;
  drawSectionHeader(
    ctx,
    "FINAL LINEUP",
    "五名成员最终状态",
    marginX,
    membersHeaderY,
    contentW,
    palette.highlight,
  );

  const memberCardsY = 1118;
  const memberCardH = 296;
  const memberGap = 14;
  const memberCount = Math.max(1, members.length);
  const memberCardW = (contentW - memberGap * (memberCount - 1)) / memberCount;

  members.forEach((member, idx) => {
    const cxCard = marginX + idx * (memberCardW + memberGap);
    const centerX = cxCard + memberCardW / 2;

    ctx.save();
    drawRoundedRect(ctx, cxCard, memberCardsY, memberCardW, memberCardH, 10);
    ctx.fillStyle = "rgba(23, 19, 17, 0.86)";
    ctx.fill();
    ctx.strokeStyle = "rgba(243, 236, 226, 0.14)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    drawMemberPortraitCircle(
      ctx,
      centerX,
      memberCardsY + 60,
      39,
      loadedPortraits[idx] ?? null,
      member,
    );

    ctx.fillStyle = "#f3ece2";
    ctx.font = `800 18px ${FONT_SANS}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const safeName =
      wrapCanvasText(ctx, member.name, memberCardW - 20, 1)[0] ?? member.name;
    ctx.fillText(safeName, centerX, memberCardsY + 128);

    ctx.fillStyle = "#948779";
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillText(ROLE_SHORT_LABELS[member.role], centerX, memberCardsY + 148);

    ctx.fillStyle = "#c9bfb2";
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.textAlign = "left";
    const epilogueLines = wrapCanvasText(
      ctx,
      member.headline,
      memberCardW - 24,
      3,
    );
    epilogueLines.forEach((line, lineIdx) => {
      ctx.fillText(line, cxCard + 12, memberCardsY + 178 + lineIdx * 20);
    });

    const barY = memberCardsY + memberCardH - 22;
    const barW = memberCardW - 24;
    ctx.fillStyle = "#948779";
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.textAlign = "left";
    ctx.fillText("羁绊", cxCard + 12, barY - 10);

    ctx.fillStyle = palette.highlight;
    ctx.textAlign = "right";
    ctx.fillText(`${member.bond}`, cxCard + memberCardW - 12, barY - 10);

    drawRoundedRect(ctx, cxCard + 12, barY, barW, 6, 3);
    ctx.fillStyle = "rgba(243, 236, 226, 0.14)";
    ctx.fill();

    const fillW = Math.max(4, Math.round((barW * member.bond) / 100));
    drawRoundedRect(ctx, cxCard + 12, barY, fillW, 6, 3);
    ctx.fillStyle = palette.primary;
    ctx.fill();
    ctx.restore();
  });

  // ── Section 6: Selected Timeline (up to 5 moments) + Bottom Archive Stamp ──
  const timelineHeaderY = 1456;
  drawSectionHeader(
    ctx,
    "SELECTED MOMENTS",
    "精选时间线",
    marginX,
    timelineHeaderY,
    contentW,
    palette.highlight,
  );

  const timelineTopY = 1500;
  const rowStep = 56;
  ctx.save();
  if (timeline.length > 0) {
    if (timeline.length > 1) {
      ctx.strokeStyle = "rgba(243, 236, 226, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(marginX + 16, timelineTopY + 16);
      ctx.lineTo(
        marginX + 16,
        timelineTopY + (timeline.length - 1) * rowStep + 16,
      );
      ctx.stroke();
    }

    timeline.forEach((entry, idx) => {
      const rowY = timelineTopY + idx * rowStep;

      ctx.beginPath();
      ctx.arc(marginX + 16, rowY + 16, 14, 0, Math.PI * 2);
      ctx.fillStyle = "#171311";
      ctx.fill();
      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = palette.highlight;
      ctx.font = `700 12px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(idx + 1).padStart(2, "0"), marginX + 16, rowY + 17);

      ctx.fillStyle = "#948779";
      ctx.font = `600 14px ${FONT_MONO}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(formatCareerMonth(entry.month), marginX + 44, rowY + 21);

      const textStartX = marginX + 196;
      const textWidth = contentW - 196;
      ctx.fillStyle = "#f3ece2";
      ctx.font = `700 17px ${FONT_SANS}`;
      const safeTitle =
        wrapCanvasText(ctx, entry.title, textWidth, 1)[0] ?? entry.title;
      ctx.fillText(safeTitle, textStartX, rowY + 17);

      ctx.fillStyle = "#b9aea0";
      ctx.font = `400 14px ${FONT_SANS}`;
      const safeDesc =
        wrapCanvasText(ctx, entry.description, textWidth, 1)[0] ??
        entry.description;
      ctx.fillText(safeDesc, textStartX, rowY + 39);
    });
  } else {
    ctx.fillStyle = "#948779";
    ctx.font = `500 16px ${FONT_SANS}`;
    ctx.fillText(
      "这份旧档案没有保留可读取的时间线。",
      marginX,
      timelineTopY + 24,
    );
  }
  ctx.restore();

  // ── Bottom Archive Stamp ──
  const footerY = 1796;
  ctx.save();
  ctx.strokeStyle = "rgba(243, 236, 226, 0.16)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(marginX, footerY);
  ctx.lineTo(marginX + contentW, footerY);
  ctx.stroke();

  ctx.fillStyle = palette.highlight;
  ctx.font = `800 16px ${FONT_MONO}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("STAY FOR THE ENCORE · BAND ARCHIVE", marginX, footerY + 38);

  const stampDate = options.exportDate ?? new Date();
  const formattedDate = `${stampDate.getFullYear()}.${String(
    stampDate.getMonth() + 1,
  ).padStart(2, "0")}.${String(stampDate.getDate()).padStart(2, "0")}`;

  ctx.fillStyle = "#948779";
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.fillText(
    `ARCHIVE ID: ${game.id.toUpperCase()}  //  PRESSED ${formattedDate}`,
    marginX,
    footerY + 62,
  );

  const editionBadge =
    reason === "twentiethAnniversary"
      ? "20TH ANNIVERSARY EDITION · 33⅓ RPM"
      : `${years}YR ARCHIVE PRESS · 33⅓ RPM`;
  ctx.fillStyle = "#b9aea0";
  ctx.font = `700 14px ${FONT_MONO}`;
  ctx.textAlign = "right";
  ctx.fillText(editionBadge, marginX + contentW, footerY + 48);
  ctx.restore();

  return canvas;
}

export async function renderEndingPosterToDataUrl(
  game: GameState,
  options: PosterRenderOptions = {},
): Promise<string> {
  const canvas = await renderEndingPosterToCanvas(game, options);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    const cleanCanvas = await renderEndingPosterToCanvas(game, {
      ...options,
      skipExternalImages: true,
    });
    return cleanCanvas.toDataURL("image/png");
  }
}

export async function downloadEndingPoster(
  game: GameState,
  options: PosterRenderOptions = {},
): Promise<PosterDownloadResult> {
  try {
    const dataUrl = await renderEndingPosterToDataUrl(game, options);
    if (!dataUrl || !dataUrl.startsWith("data:image/png")) {
      return {
        ok: false,
        error: "生成的 PNG 数据无效，请重试。",
      };
    }

    const filename = sanitizePosterFilename(game.band.name);
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();

    return { ok: true, filename };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error && error.message
          ? error.message
          : "海报导出失败，请稍后重试。",
    };
  }
}
