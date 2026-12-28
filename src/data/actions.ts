import type { ActionContent } from "./types";

export const ACTIONS = [
  {
    id: "composeWork",
    category: "creation",
    label: "写歌 / 制作",
    shortLabel: "写歌制作",
    description:
      "投入灵感词条、指定主创队友，立项单曲（2 步完工）或完整专辑（4 步冲榜）；完工后 0 AP 立刻发行开盲盒。",
    actionPoints: 1,
    energyDelta: -8,
    oncePerMonth: true,
    costOptions: [
      {
        id: "single",
        label: "立项单曲（2 步）",
        actionPoints: 1,
        money: 0,
        energyDelta: -8,
        effectPreview: "立项即完成第 1 步，次月即可完工并 0 AP 发行测水花",
      },
      {
        id: "album",
        label: "立项专辑（4 步）",
        actionPoints: 1,
        money: 0,
        energyDelta: -8,
        effectPreview: "支持收录 1–2 首旧单曲主打加成，3–4 步需支付棚时费",
      },
      {
        id: "advance",
        label: "推进当前作品",
        actionPoints: 1,
        energyDelta: -10,
        effectPreview: "作品进度 +1 步，创作与演奏同步成长",
      },
    ],
    fixedEffectPreview: [
      "单曲 2 步免费录制，开局第 2 个月就能发行首单",
      "专辑 4 步成片，第 3–4 步按合约折扣支付棚时费",
      "完工后 0 AP 直接开盲盒看评分、榜单与听众热评",
    ],
    statePreview: "全队精力 -8 至 -10",
    availabilityHint: "同一时间专注制作一首单曲或一张专辑",
  },
  {
    id: "rehearsal",
    category: "creation",
    label: "乐队排练",
    shortLabel: "乐队排练",
    description:
      "五个人把排练室的门反锁，合奏死磕速度和律动，顺手把突然冒出来的动机记进灵感库。",
    actionPoints: 1,
    energyDelta: -14,
    oncePerMonth: true,
    fixedEffectPreview: [
      "全队演奏 +5（叠加队友排练天赋）",
      "全队创作 +1",
      "45%+ 概率掉落「排练」灵感词条",
    ],
    statePreview: "全队精力 -14",
  },
  {
    id: "liveShow",
    category: "stage",
    label: "登台演出",
    shortLabel: "登台演出",
    description:
      "接下场馆邀约或自主办场，自由选择「亲自盯场（3 步 Encore）」或「一键速演」快速结算。",
    actionPoints: [2, 3],
    energyDelta: -18,
    oncePerMonth: true,
    costOptions: [
      {
        id: "regular",
        label: "常规演出（2 AP）",
        actionPoints: 2,
        energyDelta: -18,
        effectPreview: "按时代现场倍率与评价结算出场费、人气与口碑",
        statePreview: "全队精力 -18",
      },
      {
        id: "large",
        label: "大型舞台 / 巡演（3 AP）",
        actionPoints: 3,
        energyDelta: -28,
        effectPreview: "高难度大舞台，带来丰厚票房、口碑与传奇履历",
        statePreview: "全队精力 -28",
      },
    ],
    fixedEffectPreview: [
      "重置未演出计数，稳住舞台派队友心态",
      "达到「全场沸腾」或「传奇现场」高概率掉落「现场」灵感",
    ],
    availabilityHint: "每月最多登台一次，支持手动 Encore 与一键速演",
  },
  {
    id: "promoteNetwork",
    category: "management",
    label: "宣发 / 混圈",
    shortLabel: "宣发混圈",
    description:
      "选择花钱做一波线上宣发猛拉人气，或零成本混迹演出圈攒行业人脉与额外邀约。",
    actionPoints: 1,
    energyDelta: -6,
    oncePerMonth: true,
    costOptions: [
      {
        id: "promote",
        label: "线上宣发（¥1,000）",
        actionPoints: 1,
        money: 1_000,
        energyDelta: -6,
        effectPreview: "乐队人气 +6（叠加曲风与化学反应），保持公开曝光",
      },
      {
        id: "network",
        label: "混圈攒人脉（¥0）",
        actionPoints: 1,
        money: 0,
        energyDelta: -6,
        effectPreview: "行业人脉 +12、口碑 +2，35% 概率当场撬动新邀约或商单",
      },
    ],
    fixedEffectPreview: [
      "宣发直接拉高人气并助力当月发片冲榜",
      "混圈零成本扩充人脉，提高高档邀约与商单报价",
    ],
    statePreview: "全队精力 -6",
  },
  {
    id: "sideGig",
    category: "management",
    label: "接活赚钱",
    shortLabel: "接活赚钱",
    description:
      "按当前乐队咖位接一份暖场、代录或商配外快，稳稳把现金流打进公共账户。",
    actionPoints: 1,
    energyDelta: -16,
    oncePerMonth: true,
    fixedEffectPreview: [
      "按当前 1–6 档咖位动态结算丰厚现金（叠加接活天赋）",
      "35%+ 概率掉落「接活」人间真实灵感词条",
    ],
    statePreview: "全队精力 -16",
  },
  {
    id: "hangoutRest",
    category: "management",
    label: "聚餐休整",
    shortLabel: "聚餐休整",
    description:
      "收起乐器去老地方吃顿宵夜，把全队精力、羁绊好感和心态拉回来，顺便看看群里又聊了啥。",
    actionPoints: 1,
    moneyCost: 500,
    energyDelta: 35,
    oncePerMonth: true,
    fixedEffectPreview: [
      "全队精力 +35（叠加休整天赋）、全员羁绊 +5",
      "清空队内摩擦并修复焦躁/过劳心态",
      "触发队友群聊金句，25%+ 概率掉落「休整」灵感",
    ],
    statePreview: "支出 ¥500，大幅恢复精力与心态",
  },
] as const satisfies readonly ActionContent[];

export const CORE_ACTIONS = ACTIONS;
