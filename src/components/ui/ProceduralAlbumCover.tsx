import { useEffect, useId, useState } from "react";
import {
  ALBUM_COVER_VARIANTS,
  resolveAlbumCover,
  type AlbumCoverVariant,
} from "../../data/artwork";
import type { GenreId } from "../../data/types";
import { classNames } from "./classNames";
import "./procedural-album-cover.css";

export type ProceduralAlbumCoverTemplate =
  | "stage-light"
  | "city-noise"
  | "night-route"
  | "vinyl-ring"
  | "tape-collage"
  | "monolith";

export interface ProceduralAlbumCoverOption {
  id: ProceduralAlbumCoverTemplate;
  label: string;
  description: string;
}

export const PROCEDURAL_ALBUM_COVER_TEMPLATES: readonly ProceduralAlbumCoverOption[] =
  [
    {
      id: "stage-light",
      label: "舞台残光",
      description: "聚光灯切面与舞台光束射线",
    },
    {
      id: "city-noise",
      label: "城市噪点",
      description: "城市频谱波纹与半调网点",
    },
    {
      id: "night-route",
      label: "夜间公路",
      description: "午夜公路透视线与双色天际",
    },
    {
      id: "vinyl-ring",
      label: "同心音轨",
      description: "黑胶同心几何环与瑞士网格",
    },
    {
      id: "tape-collage",
      label: "磁带拼贴",
      description: "粗砺胶带拼贴条与斜切色块",
    },
    {
      id: "monolith",
      label: "黑曜巨石",
      description: "暗铜冷银巨石光影切面",
    },
  ];

const TEMPLATE_IDS: readonly ProceduralAlbumCoverTemplate[] =
  PROCEDURAL_ALBUM_COVER_TEMPLATES.map((item) => item.id);

const GENRE_IDS: readonly GenreId[] = ["indie"];
const LEGACY_GENRE_PREFIXES: ReadonlySet<string> = new Set([
  "indie",
  "pop",
  "punk",
  "metal",
]);

interface GenreCoverPalette {
  bgDeep: string;
  bgBase: string;
  bgMid: string;
  primary: string;
  secondary: string;
  highlight: string;
  ink: string;
  mutedInk: string;
  labelTag: string;
  vinylLabel: string;
}

const GENRE_PALETTES: Readonly<Record<GenreId, GenreCoverPalette>> = {
  indie: {
    bgDeep: "#0c1414",
    bgBase: "#162423",
    bgMid: "#223634",
    primary: "#58b5a8",
    secondary: "#e08e45",
    highlight: "#b6e3da",
    ink: "#f4ede2",
    mutedInk: "#b8c6bf",
    labelTag: "INDIE ROCK // ANALOG PRESS",
    vinylLabel: "#58b5a8",
  },
};

export interface ResolvedProceduralAlbumCover {
  template: ProceduralAlbumCoverTemplate;
  genre: GenreId;
  seed: number;
}

function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function seededUnit(seed: number, salt: number): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 0xffffffff;
}

function isTemplateId(value: string): value is ProceduralAlbumCoverTemplate {
  return (TEMPLATE_IDS as readonly string[]).includes(value);
}

export function formatAlbumCoverId(
  genre: GenreId,
  template: ProceduralAlbumCoverTemplate,
): string {
  return `${genre}-${template}`;
}

export function formatIllustratedAlbumCoverId(
  genre: GenreId,
  variant: AlbumCoverVariant,
): string {
  return `${genre}-${variant}`;
}

const ILLUSTRATED_VARIANT_IDS: ReadonlySet<string> = new Set(
  ALBUM_COVER_VARIANTS.map((item) => item.id),
);

export function formatProceduralOnlyCoverId(
  genre: GenreId,
  template: ProceduralAlbumCoverTemplate,
): string {
  if (ILLUSTRATED_VARIANT_IDS.has(template)) {
    return `procedural-${template}`;
  }
  return formatAlbumCoverId(genre, template);
}

export function resolveIllustratedCoverVariant(
  coverId: string | null | undefined,
): AlbumCoverVariant | undefined {
  if (!coverId) {
    return undefined;
  }
  const normalized = coverId.trim().toLowerCase();
  if (ILLUSTRATED_VARIANT_IDS.has(normalized)) {
    return normalized as AlbumCoverVariant;
  }
  const stripped = normalized.replace(/^(?:indie|pop|punk|metal)-/u, "");
  return ILLUSTRATED_VARIANT_IDS.has(stripped)
    ? (stripped as AlbumCoverVariant)
    : undefined;
}

export function resolveProceduralAlbumCover(
  coverId: string | null | undefined,
  genre?: GenreId,
  fallbackSeedText = "",
): ResolvedProceduralAlbumCover {
  const normalized = (coverId ?? "").trim().toLowerCase();
  let parsedTemplate: ProceduralAlbumCoverTemplate | undefined;

  if (normalized) {
    if (isTemplateId(normalized)) {
      parsedTemplate = normalized;
    } else {
      const dashIndex = normalized.indexOf("-");
      if (dashIndex > 0) {
        const prefix = normalized.slice(0, dashIndex);
        const rest = normalized.slice(dashIndex + 1);
        if (LEGACY_GENRE_PREFIXES.has(prefix) && isTemplateId(rest)) {
          parsedTemplate = rest;
        }
      }

      // Gracefully match embedded template names in legacy or custom IDs.
      if (!parsedTemplate) {
        parsedTemplate = TEMPLATE_IDS.find((tpl) => normalized.includes(tpl));
      }
    }
  }

  const templateSeedSource = normalized || fallbackSeedText || "encore-lp";
  const templateHash = hashString(templateSeedSource);
  const resolvedGenre: GenreId = genre ?? GENRE_IDS[0];
  const resolvedTemplate: ProceduralAlbumCoverTemplate =
    parsedTemplate ?? TEMPLATE_IDS[templateHash % TEMPLATE_IDS.length];

  const seed = hashString(
    `${normalized}|${resolvedGenre}|${resolvedTemplate}|${fallbackSeedText}`,
  );

  return {
    template: resolvedTemplate,
    genre: resolvedGenre,
    seed,
  };
}

function charVisualWeight(ch: string): number {
  return ch.charCodeAt(0) > 255 ? 1 : 0.56;
}

function truncateText(value: string, maxWeight: number): string {
  const trimmed = value.trim();
  let weight = 0;
  let output = "";
  for (const ch of trimmed) {
    const next = weight + charVisualWeight(ch);
    if (next > maxWeight) {
      return `${output.trimEnd()}…`;
    }
    output += ch;
    weight = next;
  }
  return output;
}

function splitCoverTitle(rawTitle: string): {
  lines: [string] | [string, string];
  fontSize: number;
} {
  const title = rawTitle.trim() || "未命名专辑";
  let totalWeight = 0;
  for (const ch of title) {
    totalWeight += charVisualWeight(ch);
  }

  if (totalWeight <= 6.5) {
    return { lines: [title], fontSize: 34 };
  }
  if (totalWeight <= 9.5) {
    return { lines: [title], fontSize: 28 };
  }

  // Split into two balanced lines (prefer whitespace break if available near midpoint).
  const targetHalf = Math.min(totalWeight / 2, 10.5);
  let running = 0;
  let splitIndex = 0;
  let bestSpaceIndex = -1;
  let bestSpaceDistance = Number.POSITIVE_INFINITY;

  const chars = Array.from(title);
  for (let i = 0; i < chars.length; i += 1) {
    running += charVisualWeight(chars[i]);
    if (chars[i] === " " || chars[i] === "·" || chars[i] === "/") {
      const dist = Math.abs(running - targetHalf);
      if (dist < bestSpaceDistance) {
        bestSpaceDistance = dist;
        bestSpaceIndex = i;
      }
    }
    if (splitIndex === 0 && running >= targetHalf) {
      splitIndex = i + 1;
    }
  }

  const cut =
    bestSpaceIndex > 1 && bestSpaceIndex < chars.length - 1 && bestSpaceDistance < 2.5
      ? bestSpaceIndex
      : Math.max(1, Math.min(chars.length - 1, splitIndex));

  const firstRaw = chars.slice(0, cut).join("").trim();
  const secondRaw = chars.slice(cut).join("").trim();
  const first = truncateText(firstRaw, 11.5);
  const second = truncateText(secondRaw, 11.5);

  if (!second) {
    return { lines: [truncateText(first, 11.5)], fontSize: 25 };
  }

  return {
    lines: [first, second],
    fontSize: totalWeight > 16 ? 22 : 25,
  };
}

function renderTemplateArtwork(
  template: ProceduralAlbumCoverTemplate,
  palette: GenreCoverPalette,
  seed: number,
  uid: string,
) {
  switch (template) {
    case "stage-light": {
      const shift = Math.round((seededUnit(seed, 1) - 0.5) * 44);
      const motes = Array.from({ length: 14 }, (_, idx) => ({
        cx: 48 + Math.round(seededUnit(seed, 10 + idx) * 304),
        cy: 56 + Math.round(seededUnit(seed, 30 + idx) * 204),
        r: (1 + seededUnit(seed, 50 + idx) * 2.2).toFixed(1),
        opacity: (0.22 + seededUnit(seed, 70 + idx) * 0.45).toFixed(2),
      }));

      return (
        <g>
          {/* Truss rail */}
          <line
            x1="28"
            y1="56"
            x2="372"
            y2="56"
            stroke={palette.mutedInk}
            strokeOpacity="0.28"
            strokeWidth="2"
          />
          {/* Sweeping spotlight cones */}
          <polygon
            points={`${92 + shift},56 ${18 + shift},340 ${228 + shift},340`}
            fill={`url(#${uid}-beam-a)`}
          />
          <polygon
            points={`${204 - shift * 0.4},56 ${88},340 ${316},340`}
            fill={`url(#${uid}-beam-b)`}
          />
          <polygon
            points={`${310 + shift * 0.6},56 ${176},340 ${382},340`}
            fill={`url(#${uid}-beam-a)`}
            opacity="0.72"
          />
          {/* Architectural refraction rays */}
          <line
            x1={92 + shift}
            y1="56"
            x2="368"
            y2="278"
            stroke={palette.highlight}
            strokeOpacity="0.34"
            strokeWidth="1.2"
          />
          <line
            x1={310 + shift * 0.6}
            y1="56"
            x2="36"
            y2="254"
            stroke={palette.primary}
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          {/* Stage lamp orbs */}
          {[92 + shift, 204 - shift * 0.4, 310 + shift * 0.6].map((x, idx) => (
            <g key={idx}>
              <circle
                cx={x}
                cy="56"
                r="14"
                fill={idx === 1 ? palette.highlight : palette.primary}
                opacity="0.26"
              />
              <circle
                cx={x}
                cy="56"
                r="4.5"
                fill={palette.ink}
                opacity="0.92"
              />
            </g>
          ))}
          {/* Stage floor horizon & dust motes */}
          <ellipse
            cx="200"
            cy="272"
            rx="156"
            ry="24"
            fill={palette.primary}
            opacity="0.16"
          />
          {motes.map((mote, idx) => (
            <circle
              key={idx}
              cx={mote.cx}
              cy={mote.cy}
              r={mote.r}
              fill={idx % 3 === 0 ? palette.highlight : palette.ink}
              opacity={mote.opacity}
            />
          ))}
        </g>
      );
    }

    case "city-noise": {
      const dots: Array<{ cx: number; cy: number; r: number; op: number }> = [];
      for (let row = 0; row < 6; row += 1) {
        for (let col = 0; col < 12; col += 1) {
          const wave = Math.sin(col * 0.62 + row * 0.55 + seededUnit(seed, 3) * 6);
          const radius = 1.6 + ((wave + 1) * 0.5) * 3.6;
          dots.push({
            cx: 42 + col * 28.5,
            cy: 68 + row * 21,
            r: Number(radius.toFixed(1)),
            op: Number((0.16 + ((wave + 1) * 0.5) * 0.42).toFixed(2)),
          });
        }
      }

      const bars = Array.from({ length: 22 }, (_, idx) => {
        const envelope = Math.sin(((idx + 0.5) / 22) * Math.PI);
        const h = Math.round(
          26 + (0.28 + seededUnit(seed, 20 + idx) * 0.72) * 108 * (0.45 + envelope * 0.65),
        );
        return {
          x: 34 + idx * 15.2,
          height: h,
          accent: idx % 4 === 1 || seededUnit(seed, 60 + idx) > 0.76,
        };
      });

      return (
        <g>
          {/* Halftone sky matrix */}
          {dots.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill={idx % 5 === 0 ? palette.secondary : palette.primary}
              opacity={dot.op}
            />
          ))}
          {/* Urban spectrum bars + reflection */}
          {bars.map((bar, idx) => (
            <g key={idx}>
              <rect
                x={bar.x}
                y={246 - bar.height}
                width="10.5"
                height={bar.height}
                fill={bar.accent ? palette.primary : palette.bgMid}
                fillOpacity={bar.accent ? "0.86" : "0.9"}
                stroke={palette.secondary}
                strokeOpacity="0.24"
                strokeWidth="0.7"
              />
              <rect
                x={bar.x}
                y={246 - bar.height - 5}
                width="10.5"
                height="2.5"
                fill={bar.accent ? palette.highlight : palette.secondary}
                opacity="0.88"
              />
              <rect
                x={bar.x}
                y="252"
                width="10.5"
                height={Math.round(bar.height * 0.28)}
                fill={palette.primary}
                opacity="0.18"
              />
            </g>
          ))}
          <line
            x1="28"
            y1="248"
            x2="372"
            y2="248"
            stroke={palette.highlight}
            strokeOpacity="0.48"
            strokeWidth="1.2"
          />
        </g>
      );
    }

    case "night-route": {
      const vanishX = 200 + Math.round((seededUnit(seed, 2) - 0.5) * 32);
      const horizonY = 216;
      const stars = Array.from({ length: 18 }, (_, idx) => ({
        cx: 32 + Math.round(seededUnit(seed, 100 + idx) * 336),
        cy: 52 + Math.round(seededUnit(seed, 120 + idx) * 136),
        r: (0.8 + seededUnit(seed, 140 + idx) * 1.4).toFixed(1),
      }));
      const slices = [0, 12, 24, 35, 45];

      return (
        <g>
          {/* Duotone night sky wash */}
          <rect
            x="0"
            y="0"
            width="400"
            height={horizonY}
            fill={`url(#${uid}-sky)`}
          />
          {stars.map((star, idx) => (
            <circle
              key={idx}
              cx={star.cx}
              cy={star.cy}
              r={star.r}
              fill={palette.ink}
              opacity="0.58"
            />
          ))}
          {/* Sliced twilight sun / moon on horizon */}
          <circle
            cx={vanishX}
            cy={horizonY - 26}
            r="56"
            fill={`url(#${uid}-sun)`}
            opacity="0.92"
          />
          {slices.map((offset, idx) => (
            <rect
              key={idx}
              x={vanishX - 62}
              y={horizonY - 26 + offset}
              width="124"
              height={2.2 + idx * 1.1}
              fill={palette.bgDeep}
              opacity="0.88"
            />
          ))}
          {/* Distant horizon silhouettes */}
          <polygon
            points={`0,${horizonY} 68,${horizonY - 18} 138,${horizonY - 8} 200,${horizonY - 2} 284,${horizonY - 14} 348,${horizonY - 22} 400,${horizonY}`}
            fill={palette.bgDeep}
            opacity="0.72"
          />
          {/* Perspective asphalt plane */}
          <rect
            x="0"
            y={horizonY}
            width="400"
            height={400 - horizonY}
            fill={palette.bgDeep}
          />
          {/* Perspective highway shoulders and lanes */}
          <polygon
            points={`${vanishX - 8},${horizonY} ${vanishX + 8},${horizonY} 366,400 34,400`}
            fill={palette.bgMid}
            opacity="0.88"
          />
          {[-1.35, -0.78, -0.35, 0.35, 0.78, 1.35].map((slope, idx) => (
            <line
              key={idx}
              x1={vanishX}
              y1={horizonY}
              x2={vanishX + slope * 210}
              y2="400"
              stroke={Math.abs(slope) > 0.7 ? palette.primary : palette.secondary}
              strokeOpacity={Math.abs(slope) > 0.7 ? "0.62" : "0.28"}
              strokeWidth={Math.abs(slope) > 0.7 ? "1.6" : "1"}
            />
          ))}
          {/* Center dashed highway stripes */}
          {[0.08, 0.22, 0.42, 0.68].map((t, idx) => {
            const y1 = horizonY + t * 145;
            const y2 = y1 + 8 + t * 24;
            return (
              <line
                key={idx}
                x1={vanishX}
                y1={y1}
                x2={vanishX}
                y2={y2}
                stroke={palette.highlight}
                strokeWidth={1.5 + t * 3}
                strokeOpacity="0.85"
              />
            );
          })}
          <line
            x1="0"
            y1={horizonY}
            x2="400"
            y2={horizonY}
            stroke={palette.primary}
            strokeOpacity="0.78"
            strokeWidth="1.5"
          />
        </g>
      );
    }

    case "vinyl-ring": {
      const cx = 214 + Math.round((seededUnit(seed, 5) - 0.5) * 30);
      const cy = 164 + Math.round((seededUnit(seed, 6) - 0.5) * 18);
      const rings = [148, 128, 108, 88, 68, 48, 28];

      return (
        <g>
          {/* Swiss editorial grid */}
          {[80, 160, 240, 320].map((pos) => (
            <g key={pos} opacity="0.16">
              <line
                x1={pos}
                y1="26"
                x2={pos}
                y2="374"
                stroke={palette.ink}
                strokeWidth="0.75"
              />
              <line
                x1="26"
                y1={pos}
                x2="374"
                y2={pos}
                stroke={palette.ink}
                strokeWidth="0.75"
              />
            </g>
          ))}
          {/* Concentric groove rings */}
          {rings.map((r, idx) => (
            <circle
              key={r}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={
                idx === 1
                  ? palette.primary
                  : idx === 3
                    ? palette.secondary
                    : palette.ink
              }
              strokeOpacity={idx === 1 || idx === 3 ? "0.86" : "0.24"}
              strokeWidth={idx === 1 ? "4" : idx === 3 ? "2.4" : "1.2"}
              strokeDasharray={
                idx % 2 === 0
                  ? `${Math.round(r * 1.9)} ${Math.round(r * 0.45)}`
                  : undefined
              }
              transform={`rotate(${Math.round(seededUnit(seed, 200 + idx) * 360)} ${cx} ${cy})`}
            />
          ))}
          {/* Offset solid label core & tonearm line */}
          <circle cx={cx} cy={cy} r="22" fill={palette.primary} />
          <circle cx={cx} cy={cy} r="5" fill={palette.bgDeep} />
          <line
            x1="46"
            y1="274"
            x2={cx + 58}
            y2={cy - 92}
            stroke={palette.highlight}
            strokeWidth="2"
            strokeOpacity="0.82"
          />
          <circle cx="46" cy="274" r="6" fill={palette.secondary} />
        </g>
      );
    }

    case "tape-collage": {
      const tilt = Math.round((seededUnit(seed, 8) - 0.5) * 14);

      return (
        <g>
          {/* Skewed risograph / zine color slabs */}
          <polygon
            points={`24,72 346,48 368,214 48,248`}
            fill={palette.bgMid}
            stroke={palette.ink}
            strokeOpacity="0.16"
            strokeWidth="1"
          />
          <polygon
            points={`60,116 376,84 352,256 38,224`}
            fill={palette.primary}
            fillOpacity="0.24"
          />
          <polygon
            points={`28,176 286,128 318,248 52,272`}
            fill={palette.secondary}
            fillOpacity="0.34"
          />
          {/* Bold diagonal gaffer-tape strips */}
          <g transform={`rotate(${-11 + tilt} 200 164)`}>
            <rect
              x="28"
              y="122"
              width="344"
              height="38"
              fill={palette.primary}
              fillOpacity="0.92"
            />
            <line
              x1="34"
              y1="141"
              x2="364"
              y2="141"
              stroke={palette.bgDeep}
              strokeOpacity="0.35"
              strokeWidth="2"
              strokeDasharray="10 6"
            />
          </g>
          <g transform={`rotate(${8 + tilt * 0.5} 210 186)`}>
            <rect
              x="66"
              y="174"
              width="280"
              height="30"
              fill={palette.ink}
              fillOpacity="0.88"
            />
            <rect
              x="82"
              y="182"
              width="76"
              height="14"
              fill={palette.bgDeep}
            />
            <rect
              x="170"
              y="182"
              width="154"
              height="14"
              fill={palette.secondary}
            />
          </g>
          {/* Graphic cassette reel cutouts */}
          {[146, 254].map((rx) => (
            <g key={rx}>
              <circle
                cx={rx}
                cy="148"
                r="20"
                fill={palette.bgDeep}
                stroke={palette.highlight}
                strokeWidth="2"
              />
              <circle
                cx={rx}
                cy="148"
                r="7"
                fill="none"
                stroke={palette.ink}
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            </g>
          ))}
        </g>
      );
    }

    case "monolith": {
      const offset = Math.round((seededUnit(seed, 11) - 0.5) * 18);

      return (
        <g>
          {/* Eclipse rim halo behind monolith */}
          <circle
            cx={200 + offset}
            cy="128"
            r="84"
            fill={`url(#${uid}-eclipse)`}
          />
          <circle
            cx={200 + offset}
            cy="128"
            r="64"
            fill="none"
            stroke={palette.highlight}
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          {/* Engraved radial horizon rays */}
          <line
            x1="28"
            y1="264"
            x2="372"
            y2="264"
            stroke={palette.secondary}
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <polygon
            points={`${200 + offset},64 42,264 358,264`}
            fill={palette.primary}
            fillOpacity="0.1"
          />
          {/* Monumental faceted slab */}
          <polygon
            points={`${166 + offset},72 ${234 + offset},72 ${248 + offset},280 ${152 + offset},280`}
            fill={palette.bgDeep}
            stroke={palette.secondary}
            strokeOpacity="0.58"
            strokeWidth="1.5"
          />
          {/* Lit left bevel */}
          <polygon
            points={`${166 + offset},72 ${198 + offset},72 ${190 + offset},280 ${152 + offset},280`}
            fill={`url(#${uid}-slab)`}
            opacity="0.88"
          />
          {/* Forged center crease + engraved emblem */}
          <line
            x1={198 + offset}
            y1="72"
            x2={190 + offset}
            y2="280"
            stroke={palette.highlight}
            strokeOpacity="0.74"
            strokeWidth="1.6"
          />
          <polygon
            points={`${199 + offset},116 ${217 + offset},146 ${199 + offset},176 ${181 + offset},146`}
            fill="none"
            stroke={palette.primary}
            strokeWidth="2"
          />
        </g>
      );
    }
  }
}

export interface ProceduralAlbumCoverProps {
  title: string;
  bandName: string;
  genre?: GenreId;
  coverId?: string | null;
  releaseLabel?: string;
  showVinylSleeve?: boolean;
  size?: "sm" | "md" | "lg" | "fill";
  decorative?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function ProceduralAlbumCover({
  title,
  bandName,
  genre,
  coverId,
  releaseLabel,
  showVinylSleeve = false,
  size = "fill",
  decorative = false,
  className,
  ariaLabel,
}: ProceduralAlbumCoverProps) {
  const reactId = useId();
  const uid = `bb-cover-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const safeTitle = title.trim() || "未命名专辑";
  const safeBandName = bandName.trim() || "无名乐队";
  const resolved = resolveProceduralAlbumCover(
    coverId,
    genre,
    `${safeTitle}|${safeBandName}`,
  );
  const illustratedArtwork = resolveAlbumCover(coverId);
  const illustratedVariant = illustratedArtwork
    ? resolveIllustratedCoverVariant(coverId)
    : undefined;
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [illustratedArtwork?.src]);

  const showIllustratedArtwork = Boolean(illustratedArtwork) && !imageFailed;
  const palette = GENRE_PALETTES[resolved.genre];
  const { lines: titleLines, fontSize } = splitCoverTitle(safeTitle);
  const displayBand = truncateText(safeBandName, 14);
  const catalogCode =
    releaseLabel?.trim() ||
    `LP-${String((resolved.seed % 89) + 10).padStart(2, "0")}`;
  const computedAriaLabel =
    ariaLabel ?? `${safeBandName} 专辑《${safeTitle}》封面`;

  return (
    <div
      className={classNames("bb-vinyl-cover", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : computedAriaLabel}
      aria-hidden={decorative || undefined}
      data-template={resolved.template}
      data-cover-mode={showIllustratedArtwork ? "illustrated" : "procedural"}
      data-cover-variant={illustratedVariant}
      data-genre={resolved.genre}
      data-size={size}
      data-vinyl-sleeve={showVinylSleeve}
    >
      {showVinylSleeve && (
        <div className="bb-vinyl-cover__disc" aria-hidden="true">
          <svg
            className="bb-vinyl-cover__disc-svg"
            viewBox="0 0 240 240"
            focusable="false"
          >
            <defs>
              <radialGradient id={`${uid}-disc-body`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#1b1918" />
                <stop offset="56%" stopColor="#0f0d0c" />
                <stop offset="86%" stopColor="#191614" />
                <stop offset="100%" stopColor="#090807" />
              </radialGradient>
              <linearGradient
                id={`${uid}-disc-sheen`}
                x1="15%"
                y1="10%"
                x2="85%"
                y2="90%"
              >
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="44%" stopColor="#fff4e6" stopOpacity="0.18" />
                <stop offset="52%" stopColor="#ffffff" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle cx="120" cy="120" r="116" fill={`url(#${uid}-disc-body)`} />
            {[108, 98, 88, 78, 68, 58].map((r) => (
              <circle
                key={r}
                cx="120"
                cy="120"
                r={r}
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.08"
                strokeWidth="0.9"
              />
            ))}
            <path
              d="M 120 120 L 214 52 A 116 116 0 0 1 232 148 Z"
              fill={`url(#${uid}-disc-sheen)`}
            />
            <path
              d="M 120 120 L 26 188 A 116 116 0 0 1 8 92 Z"
              fill={`url(#${uid}-disc-sheen)`}
            />
            <circle cx="120" cy="120" r="39" fill={palette.vinylLabel} />
            <circle
              cx="120"
              cy="120"
              r="34"
              fill="none"
              stroke={palette.bgDeep}
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <circle cx="120" cy="120" r="6" fill="#0d0b0a" />
          </svg>
        </div>
      )}

      <div className="bb-vinyl-cover__sleeve">
        {showIllustratedArtwork && illustratedArtwork && (
          <img
            className="bb-vinyl-cover__photo"
            src={illustratedArtwork.src}
            srcSet={illustratedArtwork.srcSet}
            sizes={illustratedArtwork.sizes}
            alt=""
            aria-hidden="true"
            width={illustratedArtwork.width}
            height={illustratedArtwork.height}
            loading="lazy"
            decoding="async"
            style={
              illustratedArtwork.focalPoint
                ? { objectPosition: illustratedArtwork.focalPoint }
                : undefined
            }
            onError={() => setImageFailed(true)}
          />
        )}

        <svg
          className={classNames(
            "bb-vinyl-cover__svg",
            showIllustratedArtwork && "bb-vinyl-cover__svg--overlay",
          )}
          viewBox="0 0 400 400"
          focusable="false"
        >
          <defs>
            {!showIllustratedArtwork && (
              <>
                <linearGradient
                  id={`${uid}-bg`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={palette.bgMid} />
                  <stop offset="54%" stopColor={palette.bgBase} />
                  <stop offset="100%" stopColor={palette.bgDeep} />
                </linearGradient>
                <linearGradient
                  id={`${uid}-beam-a`}
                  x1="50%"
                  y1="0%"
                  x2="50%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor={palette.primary}
                    stopOpacity="0.62"
                  />
                  <stop
                    offset="72%"
                    stopColor={palette.primary}
                    stopOpacity="0.12"
                  />
                  <stop
                    offset="100%"
                    stopColor={palette.primary}
                    stopOpacity="0"
                  />
                </linearGradient>
                <linearGradient
                  id={`${uid}-beam-b`}
                  x1="50%"
                  y1="0%"
                  x2="50%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor={palette.highlight}
                    stopOpacity="0.54"
                  />
                  <stop
                    offset="68%"
                    stopColor={palette.secondary}
                    stopOpacity="0.14"
                  />
                  <stop
                    offset="100%"
                    stopColor={palette.secondary}
                    stopOpacity="0"
                  />
                </linearGradient>
                <linearGradient
                  id={`${uid}-sky`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={palette.bgDeep} />
                  <stop offset="68%" stopColor={palette.bgMid} />
                  <stop
                    offset="100%"
                    stopColor={palette.primary}
                    stopOpacity="0.48"
                  />
                </linearGradient>
                <linearGradient
                  id={`${uid}-sun`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={palette.highlight} />
                  <stop offset="55%" stopColor={palette.primary} />
                  <stop offset="100%" stopColor={palette.secondary} />
                </linearGradient>
                <radialGradient
                  id={`${uid}-eclipse`}
                  cx="50%"
                  cy="50%"
                  r="50%"
                >
                  <stop
                    offset="0%"
                    stopColor={palette.highlight}
                    stopOpacity="0.6"
                  />
                  <stop
                    offset="52%"
                    stopColor={palette.primary}
                    stopOpacity="0.32"
                  />
                  <stop
                    offset="100%"
                    stopColor={palette.primary}
                    stopOpacity="0"
                  />
                </radialGradient>
                <linearGradient
                  id={`${uid}-slab`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor={palette.secondary}
                    stopOpacity="0.52"
                  />
                  <stop
                    offset="100%"
                    stopColor={palette.bgBase}
                    stopOpacity="0.92"
                  />
                </linearGradient>
              </>
            )}
            <linearGradient
              id={`${uid}-top-scrim`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop
                offset="0%"
                stopColor={palette.bgDeep}
                stopOpacity={showIllustratedArtwork ? "0.74" : "0.42"}
              />
              <stop
                offset="58%"
                stopColor={palette.bgDeep}
                stopOpacity={showIllustratedArtwork ? "0.3" : "0.18"}
              />
              <stop offset="100%" stopColor={palette.bgDeep} stopOpacity="0" />
            </linearGradient>
            <linearGradient
              id={`${uid}-scrim`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor={palette.bgDeep} stopOpacity="0" />
              <stop
                offset="38%"
                stopColor={palette.bgDeep}
                stopOpacity={showIllustratedArtwork ? "0.62" : "0.72"}
              />
              <stop
                offset="74%"
                stopColor={palette.bgDeep}
                stopOpacity={showIllustratedArtwork ? "0.88" : "0.88"}
              />
              <stop
                offset="100%"
                stopColor={palette.bgDeep}
                stopOpacity={showIllustratedArtwork ? "0.95" : "0.94"}
              />
            </linearGradient>
            <filter id={`${uid}-grain`}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.85"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          </defs>

          {!showIllustratedArtwork && (
            <>
              {/* Base sleeve cardboard background */}
              <rect width="400" height="400" fill={`url(#${uid}-bg)`} />

              {/* Procedural template illustration */}
              {renderTemplateArtwork(
                resolved.template,
                palette,
                resolved.seed,
                uid,
              )}
            </>
          )}

          {/* Readability scrims for top & bottom editorial typography */}
          <rect
            x="0"
            y="214"
            width="400"
            height="186"
            fill={`url(#${uid}-scrim)`}
          />
          <rect
            x="0"
            y="0"
            width="400"
            height="86"
            fill={`url(#${uid}-top-scrim)`}
          />

          {/* Subtle paper ring-wear impression & spine fold */}
          <circle
            cx="200"
            cy="200"
            r="182"
            fill="none"
            stroke="#fff7ea"
            strokeOpacity={showIllustratedArtwork ? "0.055" : "0.065"}
            strokeWidth="7"
          />
          <circle
            cx="200"
            cy="200"
            r="186"
            fill="none"
            stroke="#fff7ea"
            strokeOpacity="0.05"
            strokeWidth="1.5"
            strokeDasharray="110 70 46 95"
          />
          <line
            x1="12"
            y1="0"
            x2="12"
            y2="400"
            stroke="#000000"
            strokeOpacity="0.28"
            strokeWidth="2"
          />
          <line
            x1="14"
            y1="0"
            x2="14"
            y2="400"
            stroke="#fff4e4"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
          <rect
            x="16"
            y="16"
            width="368"
            height="368"
            fill="none"
            stroke={palette.ink}
            strokeOpacity="0.16"
            strokeWidth="1"
          />

          {/* Fine analog print grain */}
          <rect
            width="400"
            height="400"
            filter={`url(#${uid}-grain)`}
            opacity={showIllustratedArtwork ? "0.045" : "0.09"}
          />

          {/* Top editorial strip: band name & catalog release label */}
          <text
            x="28"
            y="40"
            fill={palette.ink}
            fontFamily="var(--bb-font-sans, sans-serif)"
            fontSize="13.5"
            fontWeight="700"
            letterSpacing="0.08em"
          >
            {displayBand}
          </text>
          <text
            x="372"
            y="40"
            textAnchor="end"
            fill={palette.highlight}
            fontFamily="var(--bb-font-mono, monospace)"
            fontSize="11.5"
            fontWeight="700"
            letterSpacing="0.09em"
          >
            {catalogCode}
          </text>

          {/* Bottom title block */}
          <line
            x1="28"
            y1={titleLines.length === 2 ? 286 : 304}
            x2="88"
            y2={titleLines.length === 2 ? 286 : 304}
            stroke={palette.primary}
            strokeWidth="3"
          />
          {titleLines.map((line, idx) => (
            <text
              key={idx}
              x="28"
              y={
                titleLines.length === 2
                  ? 316 + idx * (fontSize + 7)
                  : 342
              }
              fill={palette.ink}
              fontFamily="var(--bb-font-display, Georgia, serif)"
              fontSize={fontSize}
              fontWeight="800"
              letterSpacing="-0.01em"
            >
              {line}
            </text>
          ))}

          {/* Micro sleeve footer */}
          <text
            x="28"
            y="376"
            fill={palette.mutedInk}
            fontFamily="var(--bb-font-mono, monospace)"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="0.12em"
          >
            {palette.labelTag}
          </text>
          <text
            x="372"
            y="376"
            textAnchor="end"
            fill={palette.mutedInk}
            fontFamily="var(--bb-font-mono, monospace)"
            fontSize="9.5"
            letterSpacing="0.1em"
          >
            33⅓ RPM · STEREO
          </text>
        </svg>
      </div>
    </div>
  );
}
