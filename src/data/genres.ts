import type { GenreContent } from "./types";

export const GENRES = [
  {
    id: "indie",
    label: "独立摇滚",
    englishLabel: "INDIE ROCK",
    tagline: "从一间排练室开始。",
    description:
      "看重原创表达、现场温度与长期口碑。从地下排练室出发，在商业、艺术与演奏技术三条路线中走出属于乐队自己的轮廓。",
    openingLine: "没有资源，没有背景，只有一间排练室和几首没人听过的歌。",
    accentColor: "#58B5A8",
    accentSoftColor: "#183B3D",
    audienceTone: "真诚、克制、耐人回味",
    hiddenModifiers: {
      promotionPopularityBonus: 0,
      albumCreationCheckBonus: 4,
      albumArrangementPlayingBonus: 0,
      performanceCheckBonus: 0,
      performancePlayingBonus: 0,
      commercialEventWeightMultiplier: 1,
      negativeExtraWeightBonus: 0,
    },
  },
] as const satisfies readonly GenreContent[];
