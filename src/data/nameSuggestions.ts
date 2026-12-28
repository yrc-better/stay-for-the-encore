import type { GenreId, GenreNameSuggestions } from "./types";

export const NAME_SUGGESTIONS = {
  indie: {
    bandNames: [
      "潮汐背面",
      "空房间电台",
      "迟到的候鸟",
      "North Window",
      "无声公路",
      "坏天气俱乐部",
      "末班车电报",
      "海盐失真",
      "立交桥下",
      "午夜磁带局",
    ],
    albumNames: [
      "窗外没有海",
      "低空飞行",
      "潮湿的星期一",
      "无人接听",
      "纸月亮",
      "我们在噪音里散步",
      "雨夜高架桥",
      "最后一班渡轮",
      "旧排练室备忘录",
      "钨丝灯下",
    ],
  },
} as const satisfies Record<GenreId, GenreNameSuggestions>;
