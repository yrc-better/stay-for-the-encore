import type { GenreId } from "./types";
import type { VenueLevel } from "./career";

export const MUSIC_ERA_IDS = [
  "indieLivehouse",
  "shortVideoBoom",
  "festivalRevival",
  "aiAndLegacy",
] as const;

export type MusicEraId = (typeof MUSIC_ERA_IDS)[number];

export const BAND_RANK_LEVELS = [1, 2, 3, 4, 5, 6] as const;

export type BandRankLevel = (typeof BAND_RANK_LEVELS)[number];

export type EraHotDirection = "commercial" | "artistic" | "technical";

export interface MusicEraMarketMultipliers {
  /** 单曲传播与上榜爆发倍率 */
  singleViral: number;
  /** 完整专辑首月销量与实体回本倍率 */
  albumSales: number;
  /** 流媒体长尾版税倍率 */
  streamingRoyalty: number;
  /** 线下现场与音乐节演出报酬倍率 */
  liveShowPayout: number;
  /** 商演、广告与商业合作预算倍率 */
  commercialOffer: number;
  /** 乐评口碑对榜单与年度大赏的权重倍率 */
  reputationWeight: number;
  /** 命中时代热门曲风时的额外创作/热榜加成倍率 */
  favoredGenreBonus: number;
}

export interface MusicEraDefinition {
  id: MusicEraId;
  order: 1 | 2 | 3 | 4;
  startMonth: number;
  endMonth: number;
  yearRangeLabel: string;
  title: string;
  subtitle: string;
  trendSummary: string;
  hotGenres: readonly GenreId[];
  hotMoodTags: readonly string[];
  hotDirection: EraHotDirection;
  marketMultipliers: MusicEraMarketMultipliers;
}

export const MUSIC_ERAS = [
  {
    id: "indieLivehouse",
    order: 1,
    startMonth: 1,
    endMonth: 60,
    yearRangeLabel: "第 1–5 年",
    title: "Livehouse 与豆瓣独立潮",
    subtitle: "地下排练室、小站试听与面对面攒出来的第一批听众",
    trendSummary:
      "独立现场与真实词曲口碑当道，靠扎实排练与高共鸣作品更容易在小圈层杀出重围；纯商业预算偏小。",
    hotGenres: ["indie", "punk"],
    hotMoodTags: ["深夜", "夜归", "毕业以后", "死磕", "早八", "宵夜"],
    hotDirection: "artistic",
    marketMultipliers: {
      singleViral: 0.9,
      albumSales: 1.05,
      streamingRoyalty: 0.95,
      liveShowPayout: 1.15,
      commercialOffer: 0.85,
      reputationWeight: 1.2,
      favoredGenreBonus: 1.15,
    },
  },
  {
    id: "shortVideoBoom",
    order: 2,
    startMonth: 61,
    endMonth: 120,
    yearRangeLabel: "第 6–10 年",
    title: "短视频与音综流量潮",
    subtitle: "十五秒副歌决定破圈速度，话题与算法重塑乐队身价",
    trendSummary:
      "抓耳单曲与热点宣发极易冲上全网热歌榜，商演和综艺预算井喷；但舆论波动剧烈，纯慢工专辑回本更慢。",
    hotGenres: ["pop", "punk"],
    hotMoodTags: ["窝火", "合拍", "近乡情怯", "街拍", "带货", "邪门"],
    hotDirection: "commercial",
    marketMultipliers: {
      singleViral: 1.35,
      albumSales: 0.9,
      streamingRoyalty: 1.15,
      liveShowPayout: 1.0,
      commercialOffer: 1.35,
      reputationWeight: 0.9,
      favoredGenreBonus: 1.15,
    },
  },
  {
    id: "festivalRevival",
    order: 3,
    startMonth: 121,
    endMonth: 180,
    yearRangeLabel: "第 11–15 年",
    title: "音乐节大爆发与怀旧潮",
    subtitle: "户外草坪、万人大合唱与硬核现场实力重新掌权",
    trendSummary:
      "全国户外音乐节与怀旧巡演全面开花，现场出场费与安可口碑迎来巅峰，过硬演奏与完整专辑价值走高。",
    hotGenres: ["punk", "metal", "indie"],
    hotMoodTags: ["万人合唱", "江湖义气", "暴雨", "长大", "出逃", "慢摇"],
    hotDirection: "technical",
    marketMultipliers: {
      singleViral: 1.05,
      albumSales: 1.15,
      streamingRoyalty: 1.1,
      liveShowPayout: 1.4,
      commercialOffer: 1.15,
      reputationWeight: 1.1,
      favoredGenreBonus: 1.15,
    },
  },
  {
    id: "aiAndLegacy",
    order: 4,
    startMonth: 181,
    endMonth: 240,
    yearRangeLabel: "第 16–20 年",
    title: "AI 编曲冲击与经典殿堂期",
    subtitle: "算法能批量生成顺耳副歌，却复制不了二十年的真嗓与现场",
    trendSummary:
      "同质化快餐单曲迅速贬值，真实人味、顶尖演奏、高分传世专辑与二十年经典曲库的长尾版税迎来高光时刻。",
    hotGenres: ["indie", "metal"],
    hotMoodTags: ["来时路", "后生可畏", "旧声", "乡音", "老当益壮", "恍惚"],
    hotDirection: "artistic",
    marketMultipliers: {
      singleViral: 0.85,
      albumSales: 1.3,
      streamingRoyalty: 1.35,
      liveShowPayout: 1.25,
      commercialOffer: 1.0,
      reputationWeight: 1.3,
      favoredGenreBonus: 1.15,
    },
  },
] as const satisfies readonly MusicEraDefinition[];

export const MUSIC_ERAS_BY_ID: Readonly<Record<MusicEraId, MusicEraDefinition>> =
  {
    indieLivehouse: MUSIC_ERAS[0],
    shortVideoBoom: MUSIC_ERAS[1],
    festivalRevival: MUSIC_ERAS[2],
    aiAndLegacy: MUSIC_ERAS[3],
  };

export function getMusicEraById(eraId: MusicEraId): MusicEraDefinition {
  return MUSIC_ERAS_BY_ID[eraId];
}

export function getMusicEraForMonth(month: number): MusicEraDefinition {
  const normalizedMonth = Number.isFinite(month) ? Math.floor(month) : 1;
  if (normalizedMonth <= 60) {
    return MUSIC_ERAS[0];
  }
  if (normalizedMonth <= 120) {
    return MUSIC_ERAS[1];
  }
  if (normalizedMonth <= 180) {
    return MUSIC_ERAS[2];
  }
  return MUSIC_ERAS[3];
}

export interface BandRankPromotionRequirements {
  minPopularity: number;
  minReputation: number;
  minReleasedWorks: number;
  minReleasedAlbums: number;
  minBestCriticScore: number;
  minShowsPlayed: number;
  minAwardsWon: number;
}

export interface BandRankDefinition {
  level: BandRankLevel;
  title: string;
  tagline: string;
  targetYearsHint: string;
  requirements: BandRankPromotionRequirements;
  unlockedVenueLevel: VenueLevel;
  sideGigPayoutRange: readonly [number, number];
  monthlyOperatingCost: number;
  operatingCostLabel: string;
  unlockSummary: readonly string[];
}

export const BAND_RANKS = [
  {
    level: 1,
    title: "地下草台",
    tagline: "五个人挤在合租地下室，先把第一首歌排齐再说。",
    targetYearsHint: "第 1 年起步",
    requirements: {
      minPopularity: 0,
      minReputation: 0,
      minReleasedWorks: 0,
      minReleasedAlbums: 0,
      minBestCriticScore: 0,
      minShowsPlayed: 0,
      minAwardsWon: 0,
    },
    unlockedVenueLevel: 1,
    sideGigPayoutRange: [1_200, 2_200],
    monthlyOperatingCost: 1_000,
    operatingCostLabel: "合租地下排练室",
    unlockSummary: [
      "开放 1 级酒吧、校园与小型拼盘演出",
      "可立项录制首支单曲与独立专辑",
      "刷出前期草根外快与地下限定机缘卡",
    ],
  },
  {
    level: 2,
    title: "Livehouse熟面孔",
    tagline: "调音师开始记住你们名字，城里各家小场馆都留着档期。",
    targetYearsHint: "第 1–2 年目标",
    requirements: {
      minPopularity: 15,
      minReputation: 15,
      minReleasedWorks: 1,
      minReleasedAlbums: 0,
      minBestCriticScore: 0,
      minShowsPlayed: 2,
      minAwardsWon: 0,
    },
    unlockedVenueLevel: 2,
    sideGigPayoutRange: [2_200, 3_600],
    monthlyOperatingCost: 2_200,
    operatingCostLabel: "固定隔音排练房",
    unlockSummary: [
      "解锁 2 级专业 Livehouse 演出与邀约",
      "接活赚钱升级为商业暖场与录音代录",
      "解锁 2 档同行互助、周末拼车巡演等机缘卡",
    ],
  },
  {
    level: 3,
    title: "独立新锐",
    tagline: "乐评人和音乐节选人表上开始高频出现你们的队名。",
    targetYearsHint: "第 3–5 年目标",
    requirements: {
      minPopularity: 32,
      minReputation: 32,
      minReleasedWorks: 3,
      minReleasedAlbums: 1,
      minBestCriticScore: 7.0,
      minShowsPlayed: 6,
      minAwardsWon: 0,
    },
    unlockedVenueLevel: 3,
    sideGigPayoutRange: [4_000, 6_500],
    monthlyOperatingCost: 5_000,
    operatingCostLabel: "半职业工作室与器材维护",
    unlockSummary: [
      "解锁 3 级中型专场与音乐节小舞台",
      "接活酬劳跃升，解锁带货专场与跨界联排等 3 档机缘卡",
      "具备冲击年度金曲大赏入围的口碑基础",
    ],
  },
  {
    level: 4,
    title: "音乐节常客",
    tagline: "傍晚草坪亮灯时，台下已经有举着团旗等你们开场的人海。",
    targetYearsHint: "第 6–10 年目标",
    requirements: {
      minPopularity: 55,
      minReputation: 50,
      minReleasedWorks: 6,
      minReleasedAlbums: 2,
      minBestCriticScore: 7.8,
      minShowsPlayed: 14,
      minAwardsWon: 0,
    },
    unlockedVenueLevel: 4,
    sideGigPayoutRange: [7_500, 11_500],
    monthlyOperatingCost: 12_000,
    operatingCostLabel: "专属排练棚与巡演技师团队",
    unlockSummary: [
      "解锁 4 级大型音乐节、剧场与体育馆邀约",
      "接活升级为品牌主题曲定制与乐队制作人外包",
      "解锁音综决赛合唱、怀旧周边与旧友重聚等 4 档机缘卡",
    ],
  },
  {
    level: 5,
    title: "主流一线",
    tagline: "发片即上热榜、巡演开票秒罄，名字写进一代人的播放列表。",
    targetYearsHint: "第 11–15 年目标",
    requirements: {
      minPopularity: 75,
      minReputation: 68,
      minReleasedWorks: 10,
      minReleasedAlbums: 4,
      minBestCriticScore: 8.4,
      minShowsPlayed: 24,
      minAwardsWon: 1,
    },
    unlockedVenueLevel: 5,
    sideGigPayoutRange: [14_000, 21_000],
    monthlyOperatingCost: 24_000,
    operatingCostLabel: "完整经纪、调音与巡演班底",
    unlockSummary: [
      "解锁 5 级全国大型巡演与万人场馆压轴资格",
      "解锁压轴彩蛋与再版典藏等 5 档顶级机缘卡",
      "高分专辑与长尾版税收益全面进入一线规模",
    ],
  },
  {
    level: 6,
    title: "时代传奇",
    tagline: "二十年风浪过后，五个人依然并肩站在安可灯海正中央。",
    targetYearsHint: "第 16–20 年冲刺",
    requirements: {
      minPopularity: 90,
      minReputation: 85,
      minReleasedWorks: 14,
      minReleasedAlbums: 6,
      minBestCriticScore: 9.0,
      minShowsPlayed: 36,
      minAwardsWon: 2,
    },
    unlockedVenueLevel: 5,
    sideGigPayoutRange: [22_000, 32_000],
    monthlyOperatingCost: 32_000,
    operatingCostLabel: "殿堂级巡演班底与专属母带棚",
    unlockSummary: [
      "解锁 6 档殿堂级机缘卡（音乐馆典藏 / 终身成就奖首演）",
      "获得华语乐队最高咖位荣誉与顶级商业议价权",
      "二十周年安可夜与纪念海报点亮时代传奇徽章",
    ],
  },
] as const satisfies readonly BandRankDefinition[];

export const BAND_RANKS_BY_LEVEL: Readonly<
  Record<BandRankLevel, BandRankDefinition>
> = {
  1: BAND_RANKS[0],
  2: BAND_RANKS[1],
  3: BAND_RANKS[2],
  4: BAND_RANKS[3],
  5: BAND_RANKS[4],
  6: BAND_RANKS[5],
};

export function getBandRankByLevel(level: BandRankLevel): BandRankDefinition {
  return BAND_RANKS_BY_LEVEL[level];
}

export function getNextBandRank(
  level: BandRankLevel,
): BandRankDefinition | null {
  if (level >= 6) {
    return null;
  }
  return BAND_RANKS_BY_LEVEL[(level + 1) as BandRankLevel];
}
