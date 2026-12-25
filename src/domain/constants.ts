import type {
  ActionId,
  Genre,
  MemberStats,
  MemberStatus,
  VenueLevel,
} from "./types";

export const MAX_ATTRIBUTE = 100;
export const MIN_ATTRIBUTE = 0;
export const MONTHLY_ACTION_POINTS = 3;
export const MONTHLY_OPERATING_COST = 1_000;
export const MAX_GAME_MONTHS = 240;
export const ACTION_EXTRA_FUNDS_CHANGE = 500;
export const SELF_ORGANIZED_PERFORMANCE_DIFFICULTY_PENALTY = 10;

export interface OperatingCostTier {
  level: VenueLevel;
  cost: number;
  label: string;
}

export const OPERATING_COST_BY_VENUE_LEVEL: Readonly<
  Record<VenueLevel, OperatingCostTier>
> = {
  1: { level: 1, cost: 1_000, label: "合租地下排练室" },
  2: { level: 2, cost: 2_500, label: "固定隔音排练房" },
  3: { level: 3, cost: 6_000, label: "半职业工作室与器材维护" },
  4: { level: 4, cost: 15_000, label: "专属排练棚与巡演技师团队" },
  5: { level: 5, cost: 35_000, label: "完整经纪、调音与巡演班底" },
};

export function operatingCostForVenueLevel(
  level: VenueLevel,
): OperatingCostTier {
  return OPERATING_COST_BY_VENUE_LEVEL[level];
}

export const ERA_TRANSITION_TITLES: Readonly<Record<number, string>> = {
  24: "进入地下发展期（第 3-5 年）",
  60: "进入生涯转折期（第 6-10 年）",
  120: "进入成熟沉淀期（第 11-15 年）",
  180: "迈向后期生涯与二十周年（第 16-20 年）",
};

export const ALBUM_ROYALTY_CYCLE_MONTHS: Readonly<Record<Genre, number>> = {
  pop: 12,
  indie: 18,
  punk: 12,
  metal: 12,
};

export const PROTAGONIST_INITIAL_STATS: Readonly<MemberStats> = {
  professional: 50,
  creativity: 50,
  performance: 45,
  popularity: 5,
  belonging: 80,
};

export const ACTION_POINT_COSTS: Readonly<Record<ActionId, number>> = {
  personalTraining: 1,
  social: 1,
  partTime: 1,
  rest: 1,
  bandTraining: 1,
  rehearsal: 1,
  albumProduction: 1,
  performance: 2,
  promotion: 1,
  teamBuilding: 1,
};

export const STATUS_EXTRA_SHIFT: Readonly<Record<MemberStatus, number>> = {
  excellent: 10,
  good: 5,
  normal: 0,
  tired: -5,
  awful: -10,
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
  pop: {
    promotionPopularity: 1,
    albumCreativity: 0,
    albumMusicianship: 0,
    performance: 0,
    commercialPayoutMultiplier: 1.2,
    commercialOfferChanceMultiplier: 1.15,
    commercialAlbumGrossMultiplier: 1.15,
    independentRoyaltyMultiplier: 1,
    encoreBonusPercent: 0,
    liveRngSpread: 8,
    equipmentModifierMultiplier: 1,
    inactivityDecayStartMonth: 3,
    inactivityDecayIntervalMonths: 1,
  },
  indie: {
    promotionPopularity: 0,
    albumCreativity: 4,
    albumMusicianship: 0,
    performance: 0,
    commercialPayoutMultiplier: 1,
    commercialOfferChanceMultiplier: 0.75,
    commercialAlbumGrossMultiplier: 1,
    independentRoyaltyMultiplier: 1.15,
    encoreBonusPercent: 0,
    liveRngSpread: 8,
    equipmentModifierMultiplier: 1,
    inactivityDecayStartMonth: 4,
    inactivityDecayIntervalMonths: 1,
  },
  punk: {
    promotionPopularity: 0,
    albumCreativity: 0,
    albumMusicianship: 0,
    performance: 4,
    commercialPayoutMultiplier: 1,
    commercialOfferChanceMultiplier: 1,
    commercialAlbumGrossMultiplier: 1,
    independentRoyaltyMultiplier: 1,
    encoreBonusPercent: 10,
    liveRngSpread: 10,
    equipmentModifierMultiplier: 1,
    inactivityDecayStartMonth: 4,
    inactivityDecayIntervalMonths: 1,
  },
  metal: {
    promotionPopularity: 0,
    albumCreativity: 0,
    albumMusicianship: 4,
    performance: 0,
    commercialPayoutMultiplier: 1,
    commercialOfferChanceMultiplier: 1,
    commercialAlbumGrossMultiplier: 1,
    independentRoyaltyMultiplier: 1,
    encoreBonusPercent: 0,
    liveRngSpread: 8,
    equipmentModifierMultiplier: 1.5,
    inactivityDecayStartMonth: 4,
    inactivityDecayIntervalMonths: 2,
  },
};

export const VENUE_DIFFICULTY: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = {
  1: 30,
  2: 45,
  3: 60,
  4: 75,
  5: 88,
};

export const DEFAULT_PERFORMANCE_FEE: Readonly<
  Record<1 | 2 | 3 | 4 | 5, number>
> = {
  1: 2_000,
  2: 6_000,
  3: 15_000,
  4: 45_000,
  5: 115_000,
};

export const DEFAULT_PERFORMANCE_POPULARITY: Readonly<
  Record<1 | 2 | 3 | 4 | 5, number>
> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 10,
};
