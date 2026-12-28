import { getBandRankByLevel, getMusicEraForMonth } from "../data/eras";
import type {
  BandRankLevel,
  CoreActionId,
  CoreBandStats,
  Genre,
  VenueLevel,
} from "./types";

export const MAX_ATTRIBUTE = 100;
export const MIN_ATTRIBUTE = 0;
export const MONTHLY_ACTION_POINTS = 3;
export const MAX_GAME_MONTHS = 240;
export const MAX_INSPIRATIONS = 8;
export const MAX_GROUP_CHAT_LOG = 40;
export const SURPRISE_ACTION_COOLDOWN_MONTHS = 12;
export const SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY = 10;

export const INITIAL_BAND_STATS: Readonly<CoreBandStats> = {
  creativity: 38,
  musicianship: 38,
  popularity: 5,
  reputation: 10,
  energy: 85,
  socialContacts: 5,
  funds: 10_000,
};

export interface OperatingCostTier {
  level: BandRankLevel;
  cost: number;
  label: string;
}

export function operatingCostForRankLevel(
  level: BandRankLevel,
): OperatingCostTier {
  const rank = getBandRankByLevel(level);
  return {
    level,
    cost: rank.monthlyOperatingCost,
    label: rank.operatingCostLabel,
  };
}

export function operatingCostForVenueLevel(
  level: VenueLevel,
): OperatingCostTier {
  return operatingCostForRankLevel(level as BandRankLevel);
}

export function eraTransitionTitleForCompletedMonth(
  completedMonth: number,
): string | null {
  if (
    completedMonth !== 60 &&
    completedMonth !== 120 &&
    completedMonth !== 180
  ) {
    return null;
  }
  const nextEra = getMusicEraForMonth(completedMonth + 1);
  return `进入新时代：${nextEra.title}（${nextEra.yearRangeLabel}）`;
}

export const WORK_ROYALTY_CYCLE_MONTHS: Readonly<
  Record<"single" | "album", Readonly<Record<Genre, number>>>
> = {
  single: {
    indie: 9,
  },
  album: {
    indie: 18,
  },
};

export const ACTION_POINT_COSTS: Readonly<Record<CoreActionId, number>> = {
  composeWork: 1,
  rehearsal: 1,
  liveShow: 2,
  promoteNetwork: 1,
  sideGig: 1,
  hangoutRest: 1,
};

export const STYLE_MODIFIERS: Readonly<
  Record<
    Genre,
    {
      promotionPopularity: number;
      albumCreativity: number;
      albumMusicianship: number;
      performance: number;
      commercialPayoutMultiplier: number;
      commercialOfferChanceMultiplier: number;
      commercialAlbumGrossMultiplier: number;
      independentRoyaltyMultiplier: number;
      encoreBonusPercent: number;
      liveRngSpread: number;
      equipmentModifierMultiplier: number;
      inactivityDecayStartMonth: number;
      inactivityDecayIntervalMonths: number;
    }
  >
> = {
  indie: {
    promotionPopularity: 0,
    albumCreativity: 5,
    albumMusicianship: 0,
    performance: 0,
    commercialPayoutMultiplier: 1,
    commercialOfferChanceMultiplier: 0.9,
    commercialAlbumGrossMultiplier: 1.15,
    independentRoyaltyMultiplier: 1.18,
    encoreBonusPercent: 4,
    liveRngSpread: 7,
    equipmentModifierMultiplier: 1,
    inactivityDecayStartMonth: 4,
    inactivityDecayIntervalMonths: 1,
  },
};

export const VENUE_DIFFICULTY: Readonly<Record<VenueLevel, number>> = {
  1: 30,
  2: 45,
  3: 60,
  4: 75,
  5: 88,
};

export const DEFAULT_PERFORMANCE_FEE: Readonly<Record<VenueLevel, number>> = {
  1: 2_000,
  2: 6_000,
  3: 15_000,
  4: 45_000,
  5: 115_000,
};

export const DEFAULT_PERFORMANCE_POPULARITY: Readonly<
  Record<VenueLevel, number>
> = {
  1: 2,
  2: 4,
  3: 6,
  4: 9,
  5: 13,
};
