import {
  BAND_RANKS,
  getBandRankByLevel,
  getNextBandRank,
  type BandRankDefinition,
} from "../data/eras";
import type { BandRankLevel, GameState, VenueLevel } from "./types";

export interface BandRankMetrics {
  popularity: number;
  reputation: number;
  releasedWorks: number;
  releasedAlbums: number;
  bestCriticScore: number;
  showsPlayed: number;
  awardsWon: number;
}

export interface RankRequirementProgressItem {
  key:
    | "popularity"
    | "reputation"
    | "releasedWorks"
    | "releasedAlbums"
    | "bestCriticScore"
    | "showsPlayed"
    | "awardsWon";
  label: string;
  current: number;
  target: number;
  met: boolean;
}

export interface NextBandRankProgress {
  nextRank: BandRankDefinition;
  items: RankRequirementProgressItem[];
  completedCount: number;
  totalCount: number;
}

export function collectBandRankMetrics(state: GameState): BandRankMetrics {
  const releasedWorks = state.releasedWorks.length;
  const releasedAlbums = state.releasedWorks.filter(
    (work) => work.kind === "album",
  ).length;
  const bestCriticScore = state.releasedWorks.reduce(
    (best, work) => Math.max(best, work.criticScore),
    0,
  );
  const awardsWon = state.band.awardsHistory.filter(
    (summary) => summary.awardWon !== null,
  ).length;

  return {
    popularity: Math.round(state.band.popularity),
    reputation: Math.round(state.band.reputation),
    releasedWorks,
    releasedAlbums,
    bestCriticScore,
    showsPlayed: state.performanceRecords.length,
    awardsWon,
  };
}

function meetsRankRequirements(
  metrics: BandRankMetrics,
  rank: BandRankDefinition,
): boolean {
  const req = rank.requirements;
  return (
    metrics.popularity >= req.minPopularity &&
    metrics.reputation >= req.minReputation &&
    metrics.releasedWorks >= req.minReleasedWorks &&
    metrics.releasedAlbums >= req.minReleasedAlbums &&
    metrics.bestCriticScore >= req.minBestCriticScore &&
    metrics.showsPlayed >= req.minShowsPlayed &&
    metrics.awardsWon >= req.minAwardsWon
  );
}

export function computeQualifiedRankLevel(state: GameState): BandRankLevel {
  const metrics = collectBandRankMetrics(state);
  let qualified: BandRankLevel = state.band.rankLevel;

  for (const rank of BAND_RANKS) {
    if (rank.level <= qualified) continue;
    if (meetsRankRequirements(metrics, rank)) {
      qualified = rank.level;
    } else {
      break;
    }
  }

  return qualified;
}

/**
 * Monotonically promotes `state.band.rankLevel` (and syncs `unlockedVenueLevel`)
 * when all criteria for the next band rank(s) are met. Mutates cloned `state`.
 */
export function evaluateBandRank(state: GameState): BandRankLevel | null {
  const previousLevel = state.band.rankLevel;
  const qualified = computeQualifiedRankLevel(state);

  if (qualified <= previousLevel) {
    // Still ensure venue level is at least rank's unlockedVenueLevel
    const currentRank = getBandRankByLevel(previousLevel);
    if (state.band.unlockedVenueLevel < currentRank.unlockedVenueLevel) {
      state.band.unlockedVenueLevel = currentRank.unlockedVenueLevel;
    }
    return null;
  }

  const currentMonth = state.calendar.completedMonths + 1;
  let promotedTo: BandRankLevel = previousLevel;

  for (let level = previousLevel + 1; level <= qualified; level += 1) {
    const rank = getBandRankByLevel(level as BandRankLevel);
    promotedTo = rank.level;
    state.band.rankLevel = rank.level;
    state.band.unlockedVenueLevel = Math.max(
      state.band.unlockedVenueLevel,
      rank.unlockedVenueLevel,
    ) as VenueLevel;
    state.history.push({
      id: `rank-up-${currentMonth}-L${rank.level}`,
      month: currentMonth,
      type: "milestone",
      title: `咖位晋升：${rank.title}`,
      description: `${rank.tagline} ${rank.unlockSummary[0] ?? ""}`.trim(),
    });
  }

  return promotedTo;
}

export function getNextRankProgress(
  state: GameState,
): NextBandRankProgress | null {
  const nextRank = getNextBandRank(state.band.rankLevel);
  if (!nextRank) {
    return null;
  }

  const metrics = collectBandRankMetrics(state);
  const req = nextRank.requirements;
  const allItems: RankRequirementProgressItem[] = [
    {
      key: "popularity",
      label: "乐队人气",
      current: metrics.popularity,
      target: req.minPopularity,
      met: metrics.popularity >= req.minPopularity,
    },
    {
      key: "reputation",
      label: "乐评口碑",
      current: metrics.reputation,
      target: req.minReputation,
      met: metrics.reputation >= req.minReputation,
    },
    {
      key: "releasedWorks",
      label: "发行作品数",
      current: metrics.releasedWorks,
      target: req.minReleasedWorks,
      met: metrics.releasedWorks >= req.minReleasedWorks,
    },
    {
      key: "releasedAlbums",
      label: "完整专辑数",
      current: metrics.releasedAlbums,
      target: req.minReleasedAlbums,
      met: metrics.releasedAlbums >= req.minReleasedAlbums,
    },
    {
      key: "bestCriticScore",
      label: "最高作品评分",
      current: metrics.bestCriticScore,
      target: req.minBestCriticScore,
      met: metrics.bestCriticScore >= req.minBestCriticScore,
    },
    {
      key: "showsPlayed",
      label: "登台演出场次",
      current: metrics.showsPlayed,
      target: req.minShowsPlayed,
      met: metrics.showsPlayed >= req.minShowsPlayed,
    },
    {
      key: "awardsWon",
      label: "年度金曲奖项",
      current: metrics.awardsWon,
      target: req.minAwardsWon,
      met: metrics.awardsWon >= req.minAwardsWon,
    },
  ];

  const items = allItems.filter((item) => item.target > 0);
  const completedCount = items.filter((item) => item.met).length;

  return {
    nextRank,
    items,
    completedCount,
    totalCount: items.length,
  };
}
