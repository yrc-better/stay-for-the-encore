import { ERA_REALISM_EVENTS } from "./eraRealismEvents";
import type {
  EventContent,
  EventEffect,
  EventOutcome,
  EventPool,
  GenreId,
} from "./types";

const BASE_EVENTS = [
  {
    id: "late-night-demo",
    pool: "member",
    title: "凌晨两点的新段落",
    text: "一名队友在群里发来一段刚录好的旋律。它还很粗糙，但大家明显都还没睡，要不要趁热赶去排练室，还是明天清醒了再动？",
    minMonth: 3,
    choices: [
      {
        id: "listen-together",
        label: "连夜约去排练室拼完",
        hint: "趁灵感滚烫立刻合奏，但熬夜会消耗全员状态。",
        outcomes: [
          {
            id: "found-hook",
            weight: 2,
            tone: "positive",
            title: "熬出了一段难忘的副歌",
            text: "原本零散的动机被五个人接成了完整段落，代价是天亮时大家眼睛都是红的。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          },
          {
            id: "late-night-burnout",
            weight: 1,
            tone: "negative",
            title: "疲惫让讨论变了味",
            text: "凌晨三点半后每个人火气都大了，旋律没接出来，反而攒了一肚子困倦和急躁。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          },
        ],
      },
      {
        id: "reply-tomorrow",
        label: "先留言鼓励，明天清醒再聊",
        hint: "保住今晚的休息与专业节奏，但冲动可能凉掉。",
        outcomes: [
          {
            id: "fresh-ears-tomorrow",
            weight: 1,
            tone: "positive",
            title: "清醒的耳朵听得更准",
            text: "睡饱后的排练效率意外很高，大家顺手把节奏型也理顺了。",
            effects: [
              {
                type: "status",
                target: "leader",
                direction: "improve",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
            ],
          },
          {
            id: "nothing-happens",
            weight: 1,
            tone: "neutral",
            title: "普通的一晚",
            text: "没有额外波澜。大家都需要自己的睡眠时间。",
            effects: [],
          },
          {
            id: "message-sinks",
            weight: 1,
            tone: "negative",
            title: "消息沉在了群聊里",
            text: "第二天群里聊起了别的事情，那段旋律也没有人再提。",
            effects: [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "broken-cable",
    pool: "equipment",
    title: "接触不良的线材",
    text: "排练时音箱突然安静下来。检查一圈后，问题出在那根用了很久的主连接线。",
    minMonth: 3,
    choices: [
      {
        id: "replace",
        label: "换一套可靠的线材",
        hint: "花钱买稳定，确保排练和演出不再掉链子。",
        outcomes: [
          {
            id: "clean-signal",
            weight: 1,
            tone: "positive",
            title: "声音重新干净利落",
            text: "花掉一笔耗材费后，底噪彻底消失，大家能专心打磨细节了。",
            effects: [
              { type: "funds", amount: -500 },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
            ],
          },
        ],
      },
      {
        id: "repair",
        label: "先自己焊修继续用",
        hint: "省下一笔开支，但可能搭进去半晚精力。",
        outcomes: [
          {
            id: "repair-success",
            weight: 2,
            tone: "positive",
            title: "临时修好还顺手练了手艺",
            text: "胶带和焊点意外地撑住了整场排练，省下的钱留在了账上。",
            effects: [
              {
                type: "memberStat",
                target: "leader",
                stat: "professional",
                amount: 1,
              },
            ],
          },
          {
            id: "repair-drains",
            weight: 1,
            tone: "negative",
            title: "半天全耗在线材上",
            text: "最终还是修好了，只是你已经彻底没心情再弹一遍。",
            effects: [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
            ],
          },
          {
            id: "ordinary-spare-cable",
            weight: 1,
            tone: "neutral",
            title: "翻出了一根备用旧线",
            text: "焊枪没派上用场，设备箱底的旧备用线先解了燃眉之急。",
            effects: [],
          },
        ],
      },
    ],
  },
  {
    id: "short-video-comment",
    pool: "publicOpinion",
    title: "突然变多的评论",
    text: "一段排练片段被陌生账号转发。播放量不算夸张，但评论区第一次挤满了完全不认识的人，赞美和挑刺混在一起。",
    minMonth: 3,
    choices: [
      {
        id: "reply",
        label: "逐条回复并顺势引流主页",
        hint: "花精力接住这波偶然曝光，但也可能说错话。",
        outcomes: [
          {
            id: "new-listeners",
            weight: 2,
            tone: "positive",
            title: "有人记住了乐队名",
            text: "熬夜回完几十条留言后，几名陌生听众顺着主页听完了其他片段，还有主办方私信打招呼。",
            effects: [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 4,
              },
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
            ],
          },
          {
            id: "comment-backfire",
            weight: 1,
            tone: "negative",
            title: "一句急着解释的话被截了图",
            text: "本来只是想澄清录音条件，却被营销号断章取义成了“玻璃心”，徒增一阵口舌。",
            effects: [
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          },
        ],
      },
      {
        id: "leave-it",
        label: "冷处理，把精力留回排练室",
        hint: "不被评论区牵着走，专心写歌，但可能错过曝光窗口。",
        outcomes: [
          {
            id: "focused-rehearsal",
            weight: 1,
            tone: "positive",
            title: "关掉手机后写了段好词",
            text: "远离噪音的一晚反而让你们找回了创作心流，新歌的过渡段顺手成形。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
            ],
          },
          {
            id: "no-follow-up",
            weight: 1,
            tone: "neutral",
            title: "一阵短暂的涟漪",
            text: "几天后，推荐页又被新的内容覆盖。",
            effects: [],
          },
          {
            id: "missed-comment-window",
            weight: 1,
            tone: "negative",
            title: "误解留在了评论区",
            text: "一条明显的错误信息没有得到回应，后来的人把它当成了乐队自己的说法。",
            effects: [
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "rainy-rehearsal",
    pool: "life",
    title: "暴雨中的排练日",
    text: "整座城市都在下暴雨，积水没过脚踝。群里有人问，今天还去不去排练室。",
    minMonth: 3,
    choices: [
      {
        id: "go",
        label: "照常集合",
        hint: "冒雨守约能拉高默契，但全员可能淋透着凉、耗尽状态。",
        outcomes: [
          {
            id: "five-arrive",
            weight: 1,
            tone: "positive",
            title: "五个人都到了",
            text: "湿透的鞋摆在门口，这次排练却比平时更专注，大家走出门时满身热气。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          },
          {
            id: "drained",
            weight: 1,
            tone: "negative",
            title: "路途和湿气耗干了精力",
            text: "所有人都到了，还额外打了车、换了受潮琴弦，整晚排练却昏沉无力。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              { type: "funds", amount: -300 },
            ],
          },
        ],
      },
      {
        id: "cancel",
        label: "取消这次集合",
        hint: "安全第一，零风险保留现有状态，也不指望额外收获。",
        outcomes: [
          {
            id: "safe-night",
            weight: 1,
            tone: "neutral",
            title: "各自在家听雨",
            text: "没有数值变化。不是每个空下来的晚上都必须发生故事。",
            effects: [],
          },
        ],
      },
    ],
  },
  {
    id: "album-opinion-gap",
    pool: "album",
    title: "关于专辑方向的分歧",
    text: "反复听完当前版本后，两名成员对专辑下一阶段的编排给出了截然不同的意见。民主慢磨还是队长拍板，各有代价。",
    minMonth: 3,
    requiresActiveAlbum: true,
    choices: [
      {
        id: "full-discussion",
        label: "把今晚留给坦诚讨论",
        hint: "保护团队信任与共同创作，但耗时伤神，折中方案也可能不够锋利。",
        outcomes: [
          {
            id: "shared-language",
            weight: 2,
            tone: "positive",
            title: "熬夜找到了共同语言",
            text: "方案没有偏向任何一方，五个人都愿意把名字写在这张唱片上，只是累得几乎说不出话。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
            ],
          },
          {
            id: "long-discussion",
            weight: 1,
            tone: "neutral",
            title: "人人各退一步的妥协版",
            text: "气氛缓和了，但被削平棱角的编排也让作品少了几分惊艳。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "albumQuality",
                delta: -0.5,
              },
            ],
          },
        ],
      },
      {
        id: "leader-decides",
        label: "由队长直接拍板主方向",
        hint: "迅速统一作品气质以博更高品质，但可能寒了队友的心。",
        outcomes: [
          {
            id: "decisive-focus",
            weight: 2,
            tone: "positive",
            title: "统一视角拉高了专辑成色",
            text: "果断取舍让专辑线条一下子清晰锐利起来，只是被否决方案的队友沉默了一整晚。",
            effects: [
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "memberStat",
                target: "leader",
                stat: "creation",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          },
          {
            id: "member-disappointed",
            weight: 1,
            tone: "negative",
            title: "有人彻底不再说话",
            text: "决定执行了，但那名成员在之后的讨论里始终冷着脸，队内裂痕开始积累。",
            effects: [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧",
                target: "randomBandmate",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "empty-stage-photo",
    pool: "performance",
    title: "空舞台的照片",
    text: "曾经合作过的场地方发来一张刚搭好的空舞台照片，问你们最近有没有准备好的新现场，临时缺一支顶班乐队。",
    minMonth: 3,
    choices: [
      {
        id: "say-yes",
        label: "立刻接话，说随时能上",
        hint: "抓住人脉与舞台机会，但赶鸭子上架可能拉爆排练压力。",
        outcomes: [
          {
            id: "remembered",
            weight: 2,
            tone: "positive",
            title: "名字留在了排期表最前面",
            text: "对方记住了你们的爽快，把优先联系权留给了你们，大家也立刻燃起备战劲头。",
            effects: [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 6,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "场地联系人",
                target: "leader",
              },
            ],
          },
          {
            id: "overpromised-rush",
            weight: 1,
            tone: "negative",
            title: "话放出去太满，排练全乱了",
            text: "新歌根本没熟，大家连夜加练赶进度，人累垮了还互相埋怨。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          },
        ],
      },
      {
        id: "honest",
        label: "如实说还在打磨新歌",
        hint: "稳住内部创作节奏，但场地方可能会先找别的乐队。",
        outcomes: [
          {
            id: "quiet-refinement",
            weight: 1,
            tone: "positive",
            title: "换来一段不被打扰的写歌期",
            text: "拒绝匆忙登台后，你们踏实地把两首半成品打磨出了完整轮廓。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
            ],
          },
          {
            id: "no-pressure",
            weight: 1,
            tone: "neutral",
            title: "一次礼貌的问候",
            text: "对方回了句“准备好再来”，事情平淡地停在这里。",
            effects: [],
          },
          {
            id: "venue-contact-cools",
            weight: 1,
            tone: "negative",
            title: "场地方转头找了别人",
            text: "对方没有继续追问，之后好几场拼盘排期都没再主动问你们。",
            effects: [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
            ],
          },
        ],
      },
    ],
  },
] as const satisfies readonly EventContent[];

type SeedOutcome = readonly [
  tone: EventOutcome["tone"],
  weight: number,
  title: string,
  text: string,
  effects?: readonly EventEffect[],
];

interface TradeoffChoiceSeed {
  idSuffix: string;
  label: string;
  hint: string;
  outcomes: readonly [SeedOutcome, ...SeedOutcome[]];
}

interface TradeoffEventSeed {
  id: string;
  pool: EventPool;
  title: string;
  text: string;
  weight?: number;
  genres?: readonly GenreId[];
  minMonth?: number;
  maxMonth?: number;
  minPopularity?: number;
  maxPopularity?: number;
  minReleasedAlbums?: number;
  minVenueLevel?: 1 | 2 | 3 | 4 | 5;
  requiresMemberIds?: readonly string[];
  requiresTags?: readonly string[];
  excludesTags?: readonly string[];
  requiresActiveAlbum?: boolean;
  once?: boolean;
  cooldownMonths?: number;
  choices: readonly [TradeoffChoiceSeed, TradeoffChoiceSeed];
}

function createOutcome(id: string, seed: SeedOutcome): EventOutcome {
  return {
    id,
    tone: seed[0],
    weight: seed[1],
    title: seed[2],
    text: seed[3],
    effects: seed[4] ?? [],
  };
}

function createTradeoffEvent(seed: TradeoffEventSeed): EventContent {
  const [choiceA, choiceB] = seed.choices;

  return {
    id: seed.id,
    pool: seed.pool,
    title: seed.title,
    text: seed.text,
    ...(seed.weight !== undefined ? { weight: seed.weight } : {}),
    ...(seed.genres ? { genres: seed.genres } : {}),
    ...(seed.minMonth !== undefined ? { minMonth: seed.minMonth } : {}),
    ...(seed.maxMonth !== undefined ? { maxMonth: seed.maxMonth } : {}),
    ...(seed.minPopularity !== undefined
      ? { minPopularity: seed.minPopularity }
      : {}),
    ...(seed.maxPopularity !== undefined
      ? { maxPopularity: seed.maxPopularity }
      : {}),
    ...(seed.minReleasedAlbums !== undefined
      ? { minReleasedAlbums: seed.minReleasedAlbums }
      : {}),
    ...(seed.minVenueLevel !== undefined
      ? { minVenueLevel: seed.minVenueLevel }
      : {}),
    ...(seed.requiresMemberIds
      ? { requiresMemberIds: seed.requiresMemberIds }
      : {}),
    ...(seed.requiresTags ? { requiresTags: seed.requiresTags } : {}),
    ...(seed.excludesTags ? { excludesTags: seed.excludesTags } : {}),
    ...(seed.requiresActiveAlbum !== undefined
      ? { requiresActiveAlbum: seed.requiresActiveAlbum }
      : {}),
    ...(seed.once !== undefined ? { once: seed.once } : {}),
    ...(seed.cooldownMonths !== undefined
      ? { cooldownMonths: seed.cooldownMonths }
      : {}),
    choices: [
      {
        id: `${seed.id}-${choiceA.idSuffix}`,
        label: choiceA.label,
        hint: choiceA.hint,
        outcomes: choiceA.outcomes.map((outcome, index) =>
          createOutcome(`${seed.id}-${choiceA.idSuffix}-${index + 1}`, outcome),
        ),
      },
      {
        id: `${seed.id}-${choiceB.idSuffix}`,
        label: choiceB.label,
        hint: choiceB.hint,
        outcomes: choiceB.outcomes.map((outcome, index) =>
          createOutcome(`${seed.id}-${choiceB.idSuffix}-${index + 1}`, outcome),
        ),
      },
    ],
  };
}

const EVENT_SEEDS = [
  {
    id: "extra-take-at-midnight",
    pool: "member",
    title: "最后一遍之后",
    text: "已经过了零点，主音吉他手听完小样后仍坚持重录一处极小的拍点瑕疵。继续磨会耗尽全员体力，叫停又怕挫伤他的认真。",
    minMonth: 4,
    choices: [
      {
        idSuffix: "grind-take",
        label: "陪他把最后一轨磨到完美",
        hint: "回应完美主义换取专业与归属，但全员都要透支睡眠。",
        outcomes: [
          [
            "positive",
            2,
            "最后一遍真的更准",
            "每个重音都落在了最锋利的位置，主音吉他手眼里重新亮起光，只是大家散场时腿都发软。",
            [
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "professional",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "越录越僵，气氛绷断",
            "连录六遍反而不如最初那版自然，疲惫的抱怨让主音吉他手干脆拔掉了线。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "call-it-a-night",
        label: "强制收工，留到明天再听",
        hint: "保护全员状态和整体效率，但主音可能觉得你在敷衍。",
        outcomes: [
          [
            "positive",
            1,
            "睡醒后大家都松了口气",
            "次日重听时连主音也承认原版足够生动，大家带着饱满体力开始了新排练。",
            [
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "问题留到了下次排练",
            "大家按时回家休息，那处小瑕疵暂时保留在工程里。",
          ],
          [
            "negative",
            1,
            "认真被当成了挑剔",
            "主音吉他手没有争辩，只是独自把设备收得比平时更慢。",
            [
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "front-row-dare",
    pool: "member",
    title: "写在排练单上的冒险",
    text: "鼓手提议在下一次现场加入一段不设固定小节数的即兴互动。放手去赌能炸翻全场，提前上保险又怕磨掉野气。",
    minMonth: 5,
    choices: [
      {
        idSuffix: "pure-improv",
        label: "不设框框，到现场凭感觉炸",
        hint: "赌上肾上腺素搏高额表现力与团魂，失败则会直接乱拍。",
        outcomes: [
          [
            "positive",
            1,
            "即兴火花把排练室点着了",
            "完全放开后的一遍竟默契得惊人，五个人笑到鼓棒差点脱手。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "现场默契",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "排练先乱成了一团",
            "每个人都在等不同的眼神信号，最后只能尴尬停下重数拍子。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "rehearse-cues",
        label: "先磨一套安全暗号再上台",
        hint: "耗费额外体力和排练时间换稳妥默契，少几分纯粹野生感。",
        outcomes: [
          [
            "positive",
            2,
            "冒险有了共同暗号",
            "几轮苦练后，大家从一次抬手就能同时切回主歌，只是排练完浑身湿透。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "performance",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "drums",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "现场默契",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "规矩多了一点，冲劲少了一点",
            "暗号虽然稳妥，鼓手却觉得少了点原本想玩的那股危险味。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "drums",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "bass-keeps-the-room",
    pool: "member",
    title: "始终没有停下的低音",
    text: "一次编排争吵差点让排练散场，贝斯手却一直用最稳的根音拖着速度。顺着低音把歌接着弹完，还是先叫停把矛盾摊开？",
    minMonth: 4,
    choices: [
      {
        idSuffix: "play-through",
        label: "跟着贝斯把歌接完，用音乐翻篇",
        hint: "迅速救回团魂与归属感，但真正的问题可能被暂时盖住。",
        outcomes: [
          [
            "positive",
            2,
            "五个人重新接上了同一拍",
            "没人再追究刚才谁先说重了话，贝斯手稳稳托住了整间屋子的情绪。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "现场默契",
                target: "bass",
              },
            ],
          ],
          [
            "negative",
            1,
            "面子圆回去了，心结还在",
            "歌是演完了，但原本的分歧被按进水下，后面两首越弹越别扭。",
            [
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "pause-and-talk",
        label: "先叫停排练，把争论彻底说透",
        hint: "从根子上厘清专业标准，但会打断好不容易稳住的节奏。",
        outcomes: [
          [
            "positive",
            1,
            "吵完反而定下了新规矩",
            "摊开讲清分工后，大家在专业判断上终于对齐了同一把尺子。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: -1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "今晚到此为止",
            "大家按时离开，没有继续争吵，也没有彻底解开结。",
          ],
          [
            "negative",
            1,
            "守着节拍的人最先失望",
            "贝斯声停下后，排练室一下子安静得发冷，贝斯手觉得自己的努力白费了。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "belonging",
                amount: -2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "synth-color-dispute",
    pool: "member",
    title: "两种完全不同的音色",
    text: "键盘手为同一段桥段准备了两个版本：一版克制耐听，一版先锋张扬。全员试完两版太耗棚时，直接拍板又容易伤感情。",
    minMonth: 5,
    choices: [
      {
        idSuffix: "pick-safe-fast",
        label: "直接选更贴合歌单的稳妥版",
        hint: "省钱高效保进度，但可能压抑键盘手的表达欲。",
        outcomes: [
          [
            "positive",
            1,
            "提前收工，编排干净利落",
            "省下的时间用来打磨整首歌的过渡，全队配合紧实了不少。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "另一个版本被无声关闭",
            "键盘手关掉工程文件后再没发言，之后也很少主动分享新音色。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧",
                target: "keyboard",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "共同创作",
                target: "all",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "test-both-full",
        label: "加时租棚把两版完整合奏完",
        hint: "掏额外棚费换创作突破与键盘归属感。",
        outcomes: [
          [
            "positive",
            2,
            "第三种颜色出现了",
            "多花一笔超时棚费，两套音色拆开重组后意外碰撞出令人拍案的层次。",
            [
              { type: "funds", amount: -800 },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "creation",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
            ],
          ],
          [
            "neutral",
            1,
            "各有千秋，钱包先瘦了一圈",
            "超时费交了，两版都留进了工程夹，具体用哪个只能下次再定。",
            [{ type: "funds", amount: -600 }],
          ],
        ],
      },
    ],
  },
  {
    id: "melodic-bass-rewrite",
    pool: "album",
    title: "低音线不想只做背景",
    text: "贝斯手发来一版重写的旋律低音线，几乎把原曲骨架整个推翻。围绕它重编可能让专辑焕然一新，也可能拖垮当前录音档期。",
    minMonth: 4,
    requiresActiveAlbum: true,
    choices: [
      {
        idSuffix: "rebuild-around-bass",
        label: "推翻旧编曲，围绕新低音重排",
        hint: "追加棚费与精力赌专辑品质跃升，失手则会白白烧钱。",
        outcomes: [
          [
            "positive",
            2,
            "歌曲换了一种走路方式",
            "重新搭轨虽然多花了一笔录音费，整张专辑的听感层次却一下子提了半档。",
            [
              { type: "funds", amount: -1_000 },
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "memberStat",
                target: "bass",
                stat: "creation",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "主旋律和低音打成一团",
            "重录花掉预算，最后还是发现两条线互相抢戏，全员白熬了一通宵。",
            [
              { type: "funds", amount: -800 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "keep-original-groove",
        label: "维持原版稳步推进档期",
        hint: "零额外成本且保住全员体力，但作品可能显得偏保守。",
        outcomes: [
          [
            "positive",
            1,
            "按期收工，体力充沛",
            "稳健的节奏省下了大量返工时间，全员留出精力去打磨后续曲目。",
            [
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          ],
          [
            "neutral",
            1,
            "新低音留进备选文件夹",
            "原版继续推进，贝斯手把新旋律存下来留给下一张唱片。",
          ],
          [
            "negative",
            1,
            "保守选择磨平了亮点",
            "贝斯手删掉了试听链接，专辑这首歌听起来也少了一记记忆点。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "albumQuality",
                delta: -0.5,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "click-track-debate",
    pool: "album",
    title: "节拍器该不该留下",
    text: "进棚前，鼓手主张全程贴着节拍器逐小节死磕精度，另一派则觉得拔掉节拍器才能录出活生生的呼吸感。",
    minMonth: 5,
    requiresActiveAlbum: true,
    choices: [
      {
        idSuffix: "free-breathing",
        label: "关掉节拍器，靠五人同步录",
        hint: "激发团魂与音乐呼吸感，但一旦走拍就得贴钱返工。",
        outcomes: [
          [
            "positive",
            2,
            "活生生的推拉感留进了母带",
            "副歌自然加速的那半秒让整首歌彻底活了过来，大家在控制室里抱作一团。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "现场默契",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "速度漂移拖累了成品",
            "进棚后才发现几处段落完全对不齐，混音补救花掉额外预算还没完全救回。",
            [
              { type: "funds", amount: -1_000 },
              {
                type: "albumQuality",
                delta: -0.5,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "strict-click",
        label: "严格卡节拍器逐轨精修",
        hint: "拉高制作精细度与品质，但机械重复容易磨光体力与情绪。",
        outcomes: [
          [
            "positive",
            2,
            "精准度托起了整张混音",
            "乐器声场干净得像手术刀，后期混音师连连称赞，代价是大家耳朵嗡嗡作响。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "professional",
                amount: 1,
              },
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "工整却略显紧绷",
            "拍子一丝不差，只是队内有人抱怨录得太像流水线。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "synth-layer-ledger",
    pool: "album",
    title: "写满音色参数的清单",
    text: "键盘手提议停工一天，把整张专辑的所有轨、音色参数与备份路径做成标准清单；其他人却觉得手感正热，趁势连录更划算。",
    minMonth: 6,
    requiresActiveAlbum: true,
    choices: [
      {
        idSuffix: "build-ledger",
        label: "停工整理全轨制作清单",
        hint: "牺牲当下手感与精力，换取极低失误率与品质提升。",
        outcomes: [
          [
            "positive",
            2,
            "清单揪出了三处致命频段冲突",
            "熬夜核对完几十条音轨后，混音空间立刻豁然开朗，团队也迈入了职业制作流程。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "professional",
                amount: 1,
              },
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "status",
                target: "keyboard",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "文件整齐了，情绪也凉了半截",
            "所有命名终于统一，只是大伙原本沸腾的创作劲头散了不少。",
            [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "professional",
                amount: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "record-while-hot",
        label: "趁手感滚烫直接连录",
        hint: "乘胜追击收割大量创作灵感，但工程混乱有覆盖翻车风险。",
        outcomes: [
          [
            "positive",
            2,
            "一口气录下三段神来之笔",
            "没人被表格打断，即兴叠出的几层和声成了整张专辑最灵的亮点。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
            ],
          ],
          [
            "negative",
            1,
            "旧工程覆盖了新音色",
            "没标版本号的文件误覆盖了半天心血，只能仓促拿粗糙备轨顶上。",
            [
              {
                type: "status",
                target: "keyboard",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "albumQuality",
                delta: -0.5,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "old-chorus-rewrite",
    pool: "album",
    title: "旧副歌里的毕业夏天",
    text: "整理素材时翻出乐队刚成立那年写下的副歌。全员按当下的心境重写可能脱胎换骨，原样保留则最能击中老乐迷的怀旧泪点。",
    minMonth: 12,
    requiresActiveAlbum: true,
    choices: [
      {
        idSuffix: "rewrite-present",
        label: "每个人写进当下的答案",
        hint: "冲刺更高作品厚度，但拆改旧经典容易陷入争执与内耗。",
        outcomes: [
          [
            "positive",
            2,
            "旧旋律装进了新的生活",
            "熟悉的动机长出了成年人的重量，大家都觉得这是专辑里最耐听的一首。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "创作分歧",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "越改越找不到最初的直觉",
            "五个人对“现在”的理解各不相同，争论一夜后反而把副歌改散了。",
            [
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "keep-nostalgia",
        label: "原封不动保留那年夏天的原稿",
        hint: "用纯粹情怀稳赚人气与归属，但可能被批评停在原地。",
        outcomes: [
          [
            "positive",
            1,
            "一响起就让人想起起点",
            "试听片段放出后老乐迷纷纷留言破防，队友们也在排练室笑出眼泪。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "旧副歌安稳落位",
            "它像一枚时间胶囊静静躺在曲目表里，不惊艳也不出错。",
          ],
          [
            "negative",
            1,
            "回忆没能替代当下",
            "有人唱着青涩的词却觉得自己被迫扮演过去，整张专辑的气质也被拉旧了半截。",
            [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "albumQuality",
                delta: -0.5,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "compressed-soundcheck",
    pool: "performance",
    title: "只剩十分钟的调音",
    text: "前一支乐队延误了换场，留给你们的调音只剩十分钟。砍掉非核心环节能保准时开演，死磕全流程则可能和主办方起摩擦。",
    minMonth: 6,
    choices: [
      {
        idSuffix: "priority-check",
        label: "只校准核心声部，准点开场",
        hint: "建立高效口碑与专业流程，但细枝末节只能靠临场硬扛。",
        outcomes: [
          [
            "positive",
            2,
            "十分钟足够稳住核心",
            "底鼓、贝斯和人声清晰利落，主办方竖起大拇指，你们也练出了硬核换场纪律。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 4,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "没测到的效果器临时啸叫",
            "第一首歌吉他高音区突兀刺耳，只能一边演一边手忙脚乱降增益。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "insist-full-check",
        label: "顶住催促，走完完整调音流程",
        hint: "为完美舞台效果据理力争，但极易消耗状态、得罪主办方。",
        outcomes: [
          [
            "positive",
            1,
            "硬气换来了全场最佳音质",
            "拖后五分钟开演换来了通透饱满的声场，台下观众第一拍就被震住。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -2,
              },
            ],
          ],
          [
            "neutral",
            1,
            "主办方勉强多给了三分钟",
            "流程走完大半，代价只是全员来不及喝口水就被推上台。",
          ],
          [
            "negative",
            1,
            "后台争执压坏了开场情绪",
            "最后几项还是被强行掐断，大家带着一肚子憋闷冲上舞台。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "encore-without-rehearsal",
    pool: "performance",
    title: "没有排练过的返场",
    text: "有了之前的舞台默契后，鼓手提议准备一首平时不公开、只在观众真正喊破嗓子时才演的神秘返场。加练安全版还是留给纯粹即兴？",
    minMonth: 8,
    requiresTags: ["现场默契"],
    choices: [
      {
        idSuffix: "keep-pure-spontaneous",
        label: "省下排练体力，真到那时直接即兴",
        hint: "赌上全部舞台野性换高额热度与气势，演砸则口碑反噬。",
        outcomes: [
          [
            "positive",
            1,
            "失控边缘燃出最野的一夜",
            "完全没排过的即兴结尾反倒点燃了整场肾上腺素，连乐评人都夸够胆。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 3,
              },
            ],
          ],
          [
            "negative",
            1,
            "最后一个重拍没对齐",
            "想象中的大爆发变成台上互相观望，尴尬的尾音拖垮了整晚余韵。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: -1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "rehearse-short-encore",
        label: "加班排一个紧凑秘密返场版",
        hint: "耗费精力提前上锁，让返场稳健又炸裂。",
        outcomes: [
          [
            "positive",
            2,
            "返场成了隐藏杀手锏",
            "多加的晚班没有白费，两分钟短版把爆发力和收尾控制得滴水不漏。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "performance",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "返场写进了备用清单",
            "大家练完后已筋疲力尽，这个版本先封存等真正的大场子。",
            [
              {
                type: "status",
                target: "drums",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "failed-click-rehearsal",
    pool: "performance",
    title: "耳返里的节拍突然消失",
    text: "连排最复杂的一首歌时，耳返节拍器突然静音。趁机苦练“盲打”应急方案，还是花钱换一套更稳定的硬件备份？",
    minMonth: 7,
    choices: [
      {
        idSuffix: "drill-unplugged",
        label: "拔掉耳返苦练肉耳应急版",
        hint: "不花钱且练就硬实力，但反复磨合会累垮全员。",
        outcomes: [
          [
            "positive",
            2,
            "呼吸代替了电子节拍",
            "连啃三小时后，五个人靠眼神和脚底鼓声就能死死咬合，全员累瘫却底气十足。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "盲打越练越乱，士气受挫",
            "复杂变拍没了节拍器彻底散架，折腾一晚反而让演出前信心大跌。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: -2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "buy-redundant-rig",
        label: "掏钱添置双机热备耳返发射器",
        hint: "直接用预算买断技术隐患、轻松保状态。",
        outcomes: [
          [
            "positive",
            2,
            "双线路彻底杜绝掉链子",
            "花钱买安心后排练一气呵成，大家可以把全部精力留在情绪表达上。",
            [
              { type: "funds", amount: -1_500 },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "其实只是接口虚焊",
            "备用件已经下单，修好旧接口后多出的设备先躺在工具箱里吃灰。",
            [{ type: "funds", amount: -800 }],
          ],
        ],
      },
    ],
  },
  {
    id: "silent-front-row",
    pool: "performance",
    title: "安静得过分的第一排",
    text: "演出复盘时，大家注意到第一排有几位观众全程抱臂面无表情。是稳住心态相信整场录像，还是立刻大刀阔斧把慢歌全换掉？",
    minMonth: 8,
    choices: [
      {
        idSuffix: "trust-full-tape",
        label: "沉住气看完整场录像再判断",
        hint: "保护慢歌气质与归属感，但也可能无视真实冷场信号。",
        outcomes: [
          [
            "positive",
            2,
            "安静原来是听入了迷",
            "录像里那几个人从头到尾在拍歌单，散场后还写了长评安利你们。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "basePopularity",
                amount: 1,
                countsAsPublicActivity: true,
              },
            ],
          ],
          [
            "negative",
            1,
            "慢歌段确实让后半场散了神",
            "录像诚实地显示后排观众开始刷手机，固守原歌单错过了提振现场的机会。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "cut-slow-tracks",
        label: "果断砍掉慢歌，拉满全场节奏",
        hint: "用高能歌单搏更热烈的现场反响，但可能伤了创作者的心。",
        outcomes: [
          [
            "positive",
            1,
            "紧凑歌单立刻点爆下一次排练",
            "去掉拖沓段落后整场起伏干脆利落，舞台冲击力明显涨了一截。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "歌单只微调了前后顺序",
            "慢歌挪到了中段过渡，没有激化情绪，也没彻底解决冷场顾虑。",
          ],
          [
            "negative",
            1,
            "复盘变成了自我否定",
            "凭一个片面猜测全盘推翻歌单，写慢歌的队友整周都提不起劲。",
            [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "pedalboard-labels",
    pool: "equipment",
    title: "贴满编号的效果器板",
    text: "排练后有人建议花钱买标签机、魔术贴和定制短线，把全队效果器板彻底标准化；也有人觉得折腾这些太花钱，不如省下时间直接练歌。",
    minMonth: 5,
    excludesTags: ["职业舞台流程"],
    choices: [
      {
        idSuffix: "standardize-board",
        label: "掏钱整理编号并拍下接线图",
        hint: "付出耗材费用换取长期职业舞台流程，减少日后设备翻车。",
        outcomes: [
          [
            "positive",
            2,
            "故障点一眼就能定位",
            "标准接线图发进群里后，换场组装速度直接减半，团队正式告别草台班子。",
            [
              { type: "funds", amount: -600 },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "板子整齐了，账面瘦了一点",
            "花钱买了一堆配件，暂时还没遇上复杂舞台验证效果。",
            [{ type: "funds", amount: -400 }],
          ],
        ],
      },
      {
        idSuffix: "keep-familiar-mess",
        label: "省下耗材费，把晚上留给加练",
        hint: "不花钱还能多练两遍新歌，但乱线随时可能暗算你们。",
        outcomes: [
          [
            "positive",
            1,
            "多出来的两小时练熟了难段",
            "凭着肌肉记忆没出纰漏，省下的时间和预算全反哺给了新歌排练。",
            [
              {
                type: "memberStat",
                target: "leader",
                stat: "performance",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "一根电源线插错口烧了保险",
            "下次开场前折腾半天找无声原因，大家急出一头冷汗。",
            [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              { type: "funds", amount: -400 },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "borrowed-vintage-amp",
    pool: "equipment",
    title: "借来的老电子管音箱",
    text: "前辈愿意借给你们一台脾气古怪的八十年代老电子管音箱。先花时间在排练室摸透它，还是直接扛上演出舞台博一把独一无二的颗粒感？",
    minMonth: 8,
    choices: [
      {
        idSuffix: "stage-gamble",
        label: "零预算直接扛上下一场现场",
        hint: "不花检修费直接赌现场奇效，风险是台上突然掉链子。",
        outcomes: [
          [
            "positive",
            1,
            "失真边缘炸出满场欢呼",
            "老音箱在满负荷下咆哮出滚烫音墙，散场后好几个乐手跑来打听型号。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "leader",
                stat: "performance",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "电子管过热，音量瞬间衰减",
            "高潮段落突然哑火，只能靠队友硬撑收场，连累整晚情绪低落。",
            [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: -2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "studio-test-first",
        label: "先付检修费在排练室仔细试用",
        hint: "小成本换取可控创作灵感与独立质感。",
        outcomes: [
          [
            "positive",
            2,
            "旧机器给出迷人的暖噪颗粒",
            "换完老电容后音色惊艳得不像话，你们顺势写出了两段极有辨识度的吉他动机。",
            [
              { type: "funds", amount: -500 },
              {
                type: "memberStat",
                target: "leader",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "leader",
              },
            ],
          ],
          [
            "neutral",
            1,
            "修好了却不太契合当前曲风",
            "付了检测费、试了一整晚，最后还是稳妥换回熟悉设备。",
            [{ type: "funds", amount: -400 }],
          ],
        ],
      },
    ],
  },
  {
    id: "backup-synth-patches",
    pool: "equipment",
    title: "消失过一次的音色",
    text: "键盘重启后，一组常用音色莫名消失。立刻花钱配专用备份卡把旧音色死死锁住，还是趁此机会从零重捏一套更锋利的新音色？",
    minMonth: 6,
    excludesTags: ["职业舞台流程"],
    choices: [
      {
        idSuffix: "restore-and-backup",
        label: "掏钱买冗余存储，先彻底备份旧音色",
        hint: "小额支出换取稳健可靠性与职业习惯。",
        outcomes: [
          [
            "positive",
            2,
            "所有音色有了第二份生命",
            "双卡备份加上纸质参数表，以后哪怕换台琴也能三分钟复活全部音色。",
            [
              { type: "funds", amount: -500 },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "professional",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "只是虚惊一场",
            "旧音色在二级菜单里找回来了，备份卡顺手买好留作保险。",
            [{ type: "funds", amount: -300 }],
          ],
        ],
      },
      {
        idSuffix: "rebuild-from-scratch",
        label: "干脆从零重捏一套全新音色库",
        hint: "不花钱博一次创作突破，但赶不上排练就会拖垮全队。",
        outcomes: [
          [
            "positive",
            1,
            "破而后立调出标志性音色",
            "摆脱旧习惯后，键盘手捏出的冷冽合成器音色直接拔高了新歌辨识度。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "新旧音色都没赶上排练",
            "参数越调越远，原版又忘了记数值，键盘手熬到崩溃还耽误了合奏。",
            [
              {
                type: "status",
                target: "keyboard",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "bass-strap-failure",
    pool: "equipment",
    title: "松动的背带扣",
    text: "排练时贝斯背带扣突然弹开，差点摔碎琴颈。给全队配齐安全锁扣要花一笔小钱，用舞台胶带凑合则能保住当下预算。",
    minMonth: 5,
    excludesTags: ["职业舞台流程"],
    choices: [
      {
        idSuffix: "gaffer-tape-fix",
        label: "先用舞台胶带缠紧省下这笔钱",
        hint: "保住现金流且立刻继续排练，但可能让台上束手束脚。",
        outcomes: [
          [
            "positive",
            1,
            "老胶带意外扛住了整轮排练",
            "一分没花，贝斯手甚至练出了一套更稳的重心站姿。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "professional",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "整晚注意力全在肩膀上",
            "背带虽没再掉，贝斯手却僵在原地不敢动弹，舞台气场弱了一大截。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "performance",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "upgrade-locks",
        label: "给全员统一更换金属安全锁扣",
        hint: "花钱消除隐患，让贝斯手在台上彻底放开动作。",
        outcomes: [
          [
            "positive",
            2,
            "隐患在上台前被彻底清掉",
            "全员背带和支架都换了加固锁扣，贝斯手放开甩头时再也不用分心扶琴。",
            [
              { type: "funds", amount: -600 },
              {
                type: "memberStat",
                target: "bass",
                stat: "performance",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "花钱买了个踏实",
            "锁扣装好了，至少短期内不用再提心吊胆。",
            [{ type: "funds", amount: -600 }],
          ],
        ],
      },
    ],
  },
  {
    id: "wrong-genre-label",
    pool: "publicOpinion",
    title: "被贴错的风格标签",
    text: "一个粉丝不少的本地乐评号把你们归进了完全不沾边的风格。温和私信纠偏稳重体面，公开硬刚则可能靠火药味瞬间出圈。",
    minMonth: 6,
    choices: [
      {
        idSuffix: "public-clapback",
        label: "公开发文犀利反驳，抢回定义权",
        hint: "用态度与话题性搏高额热度，代价是极易引来舆论风波。",
        outcomes: [
          [
            "positive",
            1,
            "硬核表态意外圈了一波铁粉",
            "不少反感贴标签的乐迷疯狂转发你们的发言，顺带把歌单刷上本地热榜。",
            [
              {
                type: "basePopularity",
                amount: 3,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
            ],
          ],
          [
            "negative",
            1,
            "口水战盖过了音乐本身",
            "围观者只记得两边的互相讽刺，几个本来想联系的媒体也悄悄退了步。",
            [
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "独立口碑",
                target: "leader",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "calm-clarify",
        label: "温和私信补充自述，不掀口水战",
        hint: "稳住独立口碑与体面，但传播量远不如争吵吸睛。",
        outcomes: [
          [
            "positive",
            2,
            "纠正变成了一次体面的介绍",
            "对方诚恳改了文案，还把你们的乐队理念置顶，引来一批真正懂音乐的听众。",
            [
              {
                type: "basePopularity",
                amount: 1,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 4,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "leader",
              },
            ],
          ],
          [
            "neutral",
            1,
            "私信石沉大海",
            "对方悄无声息改了一个字，连转发都没再给，错失了二次曝光。",
            [
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "fan-cover-video",
    pool: "publicOpinion",
    title: "陌生人的翻奏视频",
    text: "有乐迷上传了你们代表作的翻弹视频，热情满满但有两处和弦扒错了。转发夸赞能迅速圈粉，认真写份吉他谱纠错则更显专业诚意。",
    minMonth: 10,
    choices: [
      {
        idSuffix: "boost-warmly",
        label: "直接转发致谢并顺手送周边",
        hint: "掏少量预算宠粉换高人气和好口碑，还能冲淡旧日争议。",
        outcomes: [
          [
            "positive",
            2,
            "一次翻奏带起了一波二创潮",
            "寄出签名贴纸和拨片后，评论区开始自发交流扒谱，连之前的负面议论都被压了下去。",
            [
              { type: "funds", amount: -400 },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "heat",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "舆论风波",
                target: "leader",
              },
            ],
          ],
          [
            "neutral",
            1,
            "收获一名死忠观众",
            "传播没有破圈，但那名听众承诺下次巡演一定带朋友买票。",
            [{ type: "funds", amount: -300 }],
          ],
        ],
      },
      {
        idSuffix: "share-correct-tab",
        label: "手写原版乐谱回复，顺便指出错音",
        hint: "零花销树立专业形象，但语气拿捏不好容易浇灭对方热情。",
        outcomes: [
          [
            "positive",
            1,
            "原版手写谱赢得圈内一致点赞",
            "乐迷不仅没介意，还把你们的纠错做成教学二次爆火，乐手圈口碑大涨。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "basePopularity",
                amount: 1,
                countsAsPublicActivity: true,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "leader",
              },
            ],
          ],
          [
            "negative",
            1,
            "热情被一句挑错浇了冷水",
            "路人觉得你们太爱说教，原视频很快被设成私密，评论区也冷了下来。",
            [
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "one-star-review",
    pool: "publicOpinion",
    title: "只有一颗星的长评",
    text: "一篇一星长评把你们从编曲到唱腔批得体无完肤。低头吸取技术意见憋屈却扎实，公开硬怼则能捍卫乐队尊严、搏一波流量。",
    minMonth: 12,
    choices: [
      {
        idSuffix: "defend-publicly",
        label: "公开长文逐条回击，护住全队尊严",
        hint: "替队友出头提振团魂与话题度，但极易演变成持久骂战。",
        outcomes: [
          [
            "positive",
            1,
            "护短发言让队友和乐迷齐齐叫好",
            "你的坦荡回应引来大批乐迷声援，五个人反倒被这场风波拧得更紧了。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "一颗星滚成了连日骂战",
            "围观路人越涌越多，全员熬夜刷评论精疲力竭，还落下了舆论风波。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "extract-notes",
        label: "忍住情绪，只拆解能验证的技术批评",
        hint: "吞下委屈换取专业进步，但压抑情绪可能伤到个别队友。",
        outcomes: [
          [
            "positive",
            2,
            "刺耳文字里藏着真药方",
            "大家冷静标出两处确实松散的编排，消化完后全队功底扎实了一步。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "归档封存，各自消化",
            "长评读完后没改排练计划，只是几个敏感的夜晚心里仍有点硌应。",
            [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "club-room-reunion",
    pool: "life",
    title: "旧社团活动室的钥匙",
    text: "大学吉他社要腾退旧活动室，老师问你们要不要回去拍张告别照。全员停工奔波一趟情怀满满，自己抽空去则能省出整天排练。",
    minMonth: 12,
    once: true,
    choices: [
      {
        idSuffix: "bring-whole-band",
        label: "带上现在的五个人一起回去",
        hint: "花差旅费与体力把过去和现在接上，铸就深厚老友根基。",
        outcomes: [
          [
            "positive",
            2,
            "旧房间认识了新的五个人",
            "墙上褪色的海报旁拍下了新合影，全员归属感暴涨，代价是奔波一天耗掉不少精力。",
            [
              { type: "funds", amount: -600 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "老友根基",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "取回几件旧物，来去匆匆",
            "路上堵车花掉半天时间，合照拍完大家便赶回排练室。",
            [{ type: "funds", amount: -500 }],
          ],
        ],
      },
      {
        idSuffix: "go-solo",
        label: "主角独自回去，让队友安心休息",
        hint: "保住大家的状态与乐队预算，但可能让非校友队友生出隔阂。",
        outcomes: [
          [
            "positive",
            1,
            "安静告别，写下了怀旧新词",
            "独自锁好门的那一刻情绪翻涌，回头既没折腾队友，又带回一段动人歌词。",
            [
              {
                type: "memberStat",
                target: "leader",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "群里的照片显得有点遥远",
            "没人责怪你，但有队友第一次觉得自己只是后来加入的外人。",
            [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "moving-day",
    pool: "life",
    title: "堆满纸箱的周末",
    text: "一名队友搬家遇上货车临时改期，偏偏今天还是排练室黄金档期。全员停排帮忙够仗义却伤体力，按计划排练又显得不近人情。",
    minMonth: 7,
    choices: [
      {
        idSuffix: "help-move",
        label: "退掉排练档期，全员去扛箱子",
        hint: "耗体力和少量档期违约金换取深厚情谊与团队根基。",
        outcomes: [
          [
            "positive",
            2,
            "纸箱在笑声里搬上了六楼",
            "退棚扣了点定金、大家腰酸背痛，但新屋冰箱上第一时间贴上了下周排练表。",
            [
              { type: "funds", amount: -400 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "老友根基",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "轮班搭了把手",
            "箱子按时搬完，人累得够呛，排练只能顺延到下周。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "keep-rehearsal-or-pay",
        label: "合资请搬家师傅，其余人照常排练",
        hint: "保住乐队进度与全员体力，但少了几分人情温度。",
        outcomes: [
          [
            "positive",
            1,
            "效率与进度双双保住",
            "花小钱找专业师傅解决了麻烦，其余人顺手把新歌过门排熟了。",
            [
              { type: "funds", amount: -500 },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "公事公办显得有些生分",
            "队友嘴上说谢谢，第二天照常出现时却显得格外疲惫和拘谨。",
            [
              {
                type: "status",
                target: "randomBandmate",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "overtime-week",
    pool: "life",
    title: "连续加班的一周",
    text: "一名队友的主业进入疯狂加班周，每次排练都迟到半小时。缩减排练时长迁就他会拖慢全队手感，坚持原强度则可能把人逼垮。",
    minMonth: 9,
    choices: [
      {
        idSuffix: "short-focused-sessions",
        label: "改成四十分钟高压浓缩排练",
        hint: "体谅队友保住归属感，但压缩排练可能让演出状态打折。",
        outcomes: [
          [
            "positive",
            2,
            "四十分钟也能打出高水准",
            "清晰的排练清单让每个人格外珍惜共同时间，那名队友也终于不再反复道歉。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "没热开身就得收琴",
            "大家总觉得练得不痛快，新歌衔接反而生疏了不少。",
            [
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: -2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "hold-full-schedule",
        label: "维持原排练量，迟到部分先用替轨练",
        hint: "守住全队高强度手感与舞台准备，代价是那名队友承压过重。",
        outcomes: [
          [
            "positive",
            1,
            "纪律守住了即将到来的演出",
            "其他人没被拖慢节奏，整套歌单练得密不透风，只留那名队友眼下发青。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "randomBandmate",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "忙季比预想早结束两天",
            "原计划没有被打乱，风波擦肩而过。",
          ],
          [
            "negative",
            1,
            "迟到变成了持续内疚与透支",
            "那名队友勉强赶到每次排练，状态急转直下，险些在排练室睡着。",
            [
              {
                type: "status",
                target: "randomBandmate",
                direction: "worsen",
                steps: 2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "compilation-invitation",
    pool: "industry",
    title: "本地独立合辑的邀请",
    text: "一家小厂牌筹备本地地下合辑，要求你们出一首歌并分摊部分母带压盘成本。掏钱精做能结识同城同行，白嫖免费席位则要让出宽松授权。",
    minMonth: 10,
    choices: [
      {
        idSuffix: "free-slot-loose-rights",
        label: "免分摊费入驻，接受厂牌打包授权",
        hint: "不花钱还有机会蹭一笔分成，但模糊条款可能惹出纠纷。",
        outcomes: [
          [
            "positive",
            1,
            "零成本蹭上了一波精选歌单",
            "厂牌卖力推广合辑，你们不仅没掏钱还分到一笔版权预付款。",
            [
              { type: "funds", amount: 1_500 },
              {
                type: "basePopularity",
                amount: 1,
                countsAsPublicActivity: true,
              },
            ],
          ],
          [
            "negative",
            1,
            "霸王附加条款浮出水面",
            "上线前对方才通知宣传与发行杂费从乐队结算里倒扣，闹得一地鸡毛。",
            [
              { type: "funds", amount: -2_000 },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "co-fund-clean-rights",
        label: "自掏分摊费，但死守完整版权条款",
        hint: "花钱换人脉、人气与干净口碑。",
        outcomes: [
          [
            "positive",
            2,
            "合辑带来了真正同路的伙伴",
            "压盘费花得值，几支合辑里的乐队与场地主理人主动加了你们好友。",
            [
              { type: "funds", amount: -1_200 },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 6,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "场地联系人",
                target: "leader",
              },
            ],
          ],
          [
            "neutral",
            1,
            "小圈子悄然上线",
            "版权干净利落，只是合辑销量平平，分摊成本没能收回。",
            [{ type: "funds", amount: -1_000 }],
          ],
        ],
      },
    ],
  },
  {
    id: "promoter-payment-delay",
    pool: "industry",
    title: "迟迟没有到账的演出款",
    text: "一笔演出尾款拖了半个月仍未到账。私下耐心催款走流程慢却留情面，公开点名施压则可能迅速要回钱，也会在圈内落个难合作的印象。",
    minMonth: 8,
    choices: [
      {
        idSuffix: "formal-invoice",
        label: "私下发正式对账函，给对方台阶",
        hint: "保住行业人脉与体面，但可能继续耗费心力或被折价。",
        outcomes: [
          [
            "positive",
            2,
            "款项与道歉一起到账",
            "清晰的对账记录让对方无法推诿，还爽快许诺下次黄金档优先联系你们。",
            [
              { type: "funds", amount: 2_500 },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 5,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "场地联系人",
                target: "leader",
              },
            ],
          ],
          [
            "neutral",
            1,
            "款项拖着打了个折扣",
            "磨了两周终于收回大半，剩下的被对方拿“抵场租”糊弄过去，令人憋屈。",
            [
              { type: "funds", amount: 1_200 },
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "public-callout",
        label: "在公开平台直接点名讨薪",
        hint: "用舆论施压搏全额违约金与乐迷声援，但会得罪不少主办方。",
        outcomes: [
          [
            "positive",
            1,
            "当天全额到账，还补了误期费",
            "舆论发酵后主办方连夜打款求和，同行私下也称赞你们有骨气，只是人脉圈绷紧了不少。",
            [
              { type: "funds", amount: 4_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -4,
              },
            ],
          ],
          [
            "negative",
            1,
            "讨薪演变成难看的行业口角",
            "对方反咬你们不配合宣传，钱没立刻拿回，几个潜在合作方还先敬而远之。",
            [
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -5,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "场地联系人",
                target: "leader",
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "producer-listening-session",
    pool: "industry",
    title: "制作人的试听时段",
    text: "你们共同创作的口碑传进了一位知名制作人耳朵里，他愿意留出半小时听歌。精选两首成熟歌稳稳拿反馈，还是把最野的未完成实验全倒出来赌一把？",
    minMonth: 12,
    requiresTags: ["共同创作"],
    choices: [
      {
        idSuffix: "two-focused-songs",
        label: "付棚费精剪两首成熟歌请教",
        hint: "花小钱换可执行专业建议与人脉，但很难让对方看到你们最激进的一面。",
        outcomes: [
          [
            "positive",
            2,
            "半小时留下了精准药方",
            "制作人三句话点破了编排瓶颈，还顺手把你们推荐给了熟识的混音棚。",
            [
              { type: "funds", amount: -800 },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 6,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "客气而克制的半小时",
            "前期准备花掉一笔棚费，对方只夸“很工整”，没有给出更深入的合作意向。",
            [{ type: "funds", amount: -600 }],
          ],
        ],
      },
      {
        idSuffix: "show-wild-demos",
        label: "把所有未完成实验段落全端上桌",
        hint: "零成本赌制作人被你们的野心击中，失败则会显得混乱业余。",
        outcomes: [
          [
            "positive",
            1,
            "一段粗糙草稿意外击中了制作人",
            "他跳过成品，死死盯住那段三分钟的实验噪音说“这才是别的乐队写不出来的东西”。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 4,
              },
            ],
          ],
          [
            "negative",
            1,
            "试听在混乱切歌中草草收场",
            "太多零碎片段挤在半小时里，制作人皱眉起身，临走只留下一句“先理清自己想做什么”。",
            [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "playlist-editor-meeting",
    pool: "industry",
    title: "平台编辑的十五分钟",
    text: "靠着此前攒下的场地联系人引荐，音乐平台编辑给你们留了十五分钟推介时间。讲真诚故事打动编辑，还是拿硬核传播数据冲商业推荐位？",
    minMonth: 14,
    requiresTags: ["场地联系人"],
    choices: [
      {
        idSuffix: "pitch-metrics",
        label: "摊开传播曲线和翻唱数据冲大推荐位",
        hint: "直击平台 KPI 搏大流量与高人气，但也可能显得功利、失掉作品温度。",
        outcomes: [
          [
            "positive",
            1,
            "数据漂亮，直接拿下一周大横幅",
            "运营团队看中了你们的完播率与互动潜力，一口气给了醒目推荐位。",
            [
              {
                type: "basePopularity",
                amount: 4,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "heat",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "音乐被淹没在报表截图里",
            "编辑盯着屏幕记了一堆数字，出门时却怎么也想不起你们刚才播的那首歌叫什么。",
            [
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "pitch-story",
        label: "用排练室里的真实故事推介一首歌",
        hint: "赢取独立口碑与高质量乐迷，但可能打动不了考核流量的运营。",
        outcomes: [
          [
            "positive",
            2,
            "编辑记住了故事和歌名",
            "作品进了编辑精选歌单，顺带洗淡了外界浮躁的议论，只是整体曝光节奏偏慢。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "leader",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "舆论风波",
                target: "leader",
              },
            ],
          ],
          [
            "neutral",
            1,
            "故事动听，但没进首页",
            "编辑很喜欢你们的诚意，却坦言数据量不够，暂时只能放进候补池。",
            [
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "pop-chorus-challenge",
    pool: "genre",
    title: "十五秒副歌挑战",
    text: "一个流行音乐大号发起十五秒副歌挑战。花时间精编一版完整短歌体面却慢热，直接切最洗脑的钩子砸投流则能瞬间引爆热度。",
    genres: ["pop"],
    minMonth: 6,
    weight: 1.2,
    choices: [
      {
        idSuffix: "viral-hook-cut",
        label: "只切最炸耳的一句，全力冲算法",
        hint: "搏一波快速爆火与高热度，但容易伤创作口碑甚至贴上妥协标签。",
        outcomes: [
          [
            "positive",
            2,
            "神曲片段瞬间刷屏同城",
            "洗脑钩子带起上千条合拍，商演询价明显多了起来，虽然队友对这种剪法颇有微词。",
            [
              {
                type: "basePopularity",
                amount: 3,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "heat",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "只记住了魔性一句，没人记住乐队",
            "评论区全是玩梗，完整作品无人问津，老听众也质疑你们开始迎合流量。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: -1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "crafted-short",
        label: "熬夜重编一个起承转合的精致短版",
        hint: "耗精力保住作品完整度与长期乐迷，但算法不一定买账。",
        outcomes: [
          [
            "positive",
            2,
            "十五秒让人忍不住点开整首歌",
            "精致改编圈来一批真听完整张专辑的新粉，只是剪片重录累得大家直打哈欠。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "叫好不叫座的精致短片",
            "同行都夸编排高级，但在信息流里滑得太快，没冲起大水花。",
            [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "pop-dance-remix",
    pool: "genre",
    title: "舞蹈版混音提案",
    text: "知名编舞团队想把你们的副歌做成电子舞曲版混音。深度共创费钱费时却保质感，全权外包则能速赚一笔版权费与大曝光。",
    genres: ["pop"],
    minMonth: 10,
    weight: 1.2,
    choices: [
      {
        idSuffix: "co-produce-remix",
        label: "自贴制作费，进棚与编舞一起打磨",
        hint: "花钱花精力保住旋律灵魂，同时打开跨界人气。",
        outcomes: [
          [
            "positive",
            2,
            "旋律长出了全新的身体语言",
            "自掏的混音预算换来双赢爆款，作品既有情绪又让全场跟着律动。",
            [
              { type: "funds", amount: -1_000 },
              {
                type: "basePopularity",
                amount: 3,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "磨合出了一版试验半成品",
            "棚费花了、状态也耗了，双方决定先留作巡演彩蛋暂不发行。",
            [
              { type: "funds", amount: -600 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "license-out-fast",
        label: "直接打包授权给对方，拿快钱上线",
        hint: "零精力投入稳赚授权费，但歌曲可能被改得面目全非。",
        outcomes: [
          [
            "positive",
            1,
            "舞曲版意外带火原曲",
            "授权费很快入账，夜店和短视频顺手给原曲导来一波新听众。",
            [
              { type: "funds", amount: 3_500 },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "最珍贵的情绪被剪成了鼓点素材",
            "钱是拿到手了，可听着被切碎的人声，五个人心里都觉得像卖掉了自己的歌。",
            [
              { type: "funds", amount: 2_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "indie-zine-interview",
    pool: "genre",
    title: "复印纸做成的小志",
    text: "一本印数只有五百册的独立音乐小志发来十个极深的采访问题。五人熬夜认真作答回报慢却纯粹，直接发公关通稿则省时省力。",
    genres: ["indie"],
    minMonth: 6,
    weight: 1.2,
    choices: [
      {
        idSuffix: "handwrite-together",
        label: "五人熬夜把十个问题写透，还赞助印刷",
        hint: "掏少量印刷支持与熬夜心力，换取极硬的独立口碑与归属感。",
        outcomes: [
          [
            "positive",
            2,
            "一篇采访留下了真实坐标",
            "真诚的回答在独立乐迷间口口相传，甚至洗去了先前的商业质疑，代价是大家都熬黑了眼圈。",
            [
              { type: "funds", amount: -400 },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "五本样刊静静留在排练室",
            "发行范围实在太小，除了自己人没掀起多少浪花，但至少问心无愧。",
            [{ type: "funds", amount: -300 }],
          ],
        ],
      },
      {
        idSuffix: "send-press-kit",
        label: "用现成宣传通稿快速回复",
        hint: "保住排练时间与精力，但可能被毒舌编辑嫌敷衍。",
        outcomes: [
          [
            "positive",
            1,
            "省出一整晚打磨好了新歌",
            "小志照常刊出了基础介绍，你们把省下来的时间全投进了创作。",
            [
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "编辑在编者按里暗讽“像标准公关”",
            "太整齐的套话激怒了较真的独立编辑，原本的核心读者群也冷了脸。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "heat",
                amount: -1,
              },
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "indie-room-take",
    pool: "genre",
    title: "保留房间声音的一遍",
    text: "一轨极动人的排练录音混进了窗外公交刹车和木椅吱呀声。多租一天录音棚精修对比要烧预算，直接把房间直录放进专辑则豪赌生猛真实感。",
    genres: ["indie"],
    minMonth: 8,
    requiresActiveAlbum: true,
    weight: 1.2,
    choices: [
      {
        idSuffix: "ab-compare-studio",
        label: "多租一天棚做 AB 精修，克制保留环境音",
        hint: "花钱买精准审美，稳博专辑品质提升与独立口碑。",
        outcomes: [
          [
            "positive",
            2,
            "杂音成了无法复制的空间余韵",
            "多付的一天棚费让背景声恰到好处地托住了人声，专辑质感陡然拔高。",
            [
              { type: "funds", amount: -1_200 },
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "最后还是选了干净棚录版",
            "花钱试完确认房间声太抢戏，好在结果稳妥。",
            [{ type: "funds", amount: -1_000 }],
          ],
        ],
      },
      {
        idSuffix: "raw-room-commit",
        label: "一分不花，直接把原始房间版压进母带",
        hint: "省预算且燃起生猛团魂，但噪声盖住歌词就会拖垮整专评分。",
        outcomes: [
          [
            "positive",
            1,
            "粗糙直录反成乐迷最爱",
            "省下的预算留在了账上，那声真实的窗外车响竟成了整张唱片最催泪的瞬间。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "刹车声恰好盖住了最关键那句歌词",
            "压盘试听时才追悔莫及，乐评人直言混音失职，拖累了专辑评价。",
            [
              {
                type: "albumQuality",
                delta: -0.5,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "punk-benefit-show",
    pool: "genre",
    title: "没有大舞台的义演",
    text: "一场草根社区义演邀请你们压阵，没出场费还要倒贴设备和油费。不计报酬扛箱子冲进去很朋克，提出按成本结算又怕被说变了味。",
    genres: ["punk"],
    minMonth: 6,
    weight: 1.2,
    choices: [
      {
        idSuffix: "all-in-diy",
        label: "倒贴路费和音箱，全员帮忙搭台义演",
        hint: "烧钱又耗体力，换取硬核地下人气、归属感与独立口碑。",
        outcomes: [
          [
            "positive",
            2,
            "简陋地下室挤满了大合唱的人",
            "没有护栏和追光，观众从头吼到尾，你们倒贴的油费和嗓子全都值回票价。",
            [
              { type: "funds", amount: -1_000 },
              {
                type: "basePopularity",
                amount: 3,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "义演平安落幕，钱包瘪了些",
            "人不算多，但筹到了目标善款，大伙拖着音箱回家时已经累瘫。",
            [
              { type: "funds", amount: -800 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "ask-cost-cover",
        label: "先谈妥报销车马与设备损耗费",
        hint: "保护乐队脆弱的现金流，但极易引发地下圈子的立场争议。",
        outcomes: [
          [
            "positive",
            1,
            "合理结算让双方合作更持久",
            "主办方体谅乐队也要吃饭，爽快结了车马费，演出也顺利落地。",
            [
              { type: "funds", amount: 1_200 },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "名字从义演海报上悄然消失",
            "组织者掏不出预算，其他乐队还私下议论你们“开始算账了”。",
            [
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "punk-stage-barrier",
    pool: "genre",
    title: "舞台前该不该有护栏",
    text: "场地方坚持在舞台前加装铁护栏防踩踏。妥协加护栏能保安全与合作，硬逼对方撤掉护栏则能换来最贴脸的朋克燥感，但出事后果自负。",
    genres: ["punk"],
    minMonth: 9,
    weight: 1.2,
    choices: [
      {
        idSuffix: "no-barrier-pit",
        label: "坚持彻底撤掉护栏，贴脸开躁",
        hint: "赌一场零距离传奇朋克夜，代价是高碰撞风险与场地拉黑。",
        outcomes: [
          [
            "positive",
            1,
            "汗水直接甩上了话筒架",
            "观众与乐队融成一片，那晚的冲撞录像成了地下圈疯狂转发的名场面。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 2,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
            ],
          ],
          [
            "negative",
            1,
            "前冲撞翻了效果器和监听箱",
            "演出被迫中断清场，不仅赔了维修费，场地方还直接中止了后续合作。",
            [
              { type: "funds", amount: -1_500 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "场地联系人",
                target: "leader",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "safe-pit-design",
        label: "接受护栏，与场地共设缓冲互动区",
        hint: "稳住场地方关系与专业流程，但老朋克观众可能嫌不够野。",
        outcomes: [
          [
            "positive",
            2,
            "边界清晰，全场照样翻江倒海",
            "安保与乐迷各得其所，场地方对你们的职业素养赞不绝口。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 5,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "护栏拉开了两米距离",
            "整场安全演完，台下却有人喊“朋克什么时候也怕冲撞了”，气氛略受影响。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "metal-double-kick-clinic",
    pool: "genre",
    title: "双踩速度诊所",
    text: "一位资深金属巡演鼓手开办短期高阶课。掏学费从慢速基本功重塑肌肉记忆见效慢却稳健，直接硬顶极限速度则省钱且有机会一鸣惊人。",
    genres: ["metal"],
    minMonth: 6,
    weight: 1.2,
    choices: [
      {
        idSuffix: "pay-slow-method",
        label: "交学费跟课，从慢速动作逐级重构",
        hint: "花钱换取扎实无伤的专业突破与稳定力量控制。",
        outcomes: [
          [
            "positive",
            2,
            "速度从放松和控制里长了出来",
            "鼓手第一次在整首七分钟曲目里保持同样狠劲，全队金属底座稳如磐石。",
            [
              { type: "funds", amount: -1_200 },
              {
                type: "memberStat",
                target: "drums",
                stat: "professional",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "动作还在重塑适应期",
            "学费交了，旧习惯一时没完全改过来，只能先记好笔记慢慢磨。",
            [{ type: "funds", amount: -800 }],
          ],
        ],
      },
      {
        idSuffix: "push-max-bpm",
        label: "省下学费，在排练室直接冲极限速度",
        hint: "不花钱赌一次肾上腺素爆发突破，失控则会严重拉伤体力。",
        outcomes: [
          [
            "positive",
            1,
            "硬生生踩穿了速度天花板",
            "咬牙逼出极限后，鼓手突然摸到了脚踝反弹的窍门，整首歌压迫感倍增。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "performance",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "强提速换来了小腿抽筋僵硬",
            "几轮硬扛后鼓手双脚彻底发麻，只能被迫停练冰敷休养。",
            [
              {
                type: "status",
                target: "drums",
                direction: "worsen",
                steps: 2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "metal-night-festival",
    pool: "genre",
    title: "通宵金属专场的名单",
    text: "一场硬核地下通宵金属专场邀你们凌晨两点登台，换场卡得极死。提前租车雇技师能完美炸场，自己扛箱临场调音则能保住全部出场费。",
    genres: ["metal"],
    minMonth: 10,
    weight: 1.2,
    choices: [
      {
        idSuffix: "diy-midnight-rig",
        label: "省下技师费，自己扛箱临场快调",
        hint: "保住全部出场费收益，但调试超时就会被砍歌扣口碑。",
        outcomes: [
          [
            "positive",
            1,
            "自带箱头一次过关，净落一笔演出款",
            "全员凭经验默契接线，既拿稳现金又省下开销，只是凌晨散场时困得东倒西歪。",
            [
              { type: "funds", amount: 2_500 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "换场时间全被调旋钮吃掉了",
            "主办方忍无可忍掐掉最后一首压轴曲，全员灰头土脸地撤下台。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "hire-tech-prep",
        label: "花钱雇临时技师，提前演练五分钟换场",
        hint: "压缩净收入换取无懈可击的重型现场表现。",
        outcomes: [
          [
            "positive",
            2,
            "第一声失真响起就掀翻了深夜场",
            "五分钟闪电接台让铁杆金属迷高声呼喊你们的名字，口碑和表现力双双丰收。",
            [
              { type: "funds", amount: -1_500 },
              {
                type: "basePopularity",
                amount: 3,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "顺滑演完，只赚了吆喝",
            "技师费吃掉了大部分预算，演出平稳推进没有意外。",
            [{ type: "funds", amount: -1_000 }],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-gu-yanchuan-annotated-score",
    pool: "member",
    title: "顾言川留下的修改痕迹",
    text: "顾言川翻出大学毕业演出那本写满批注的双吉他旧谱，想花一整晚和你重演重改。陪他死磕旧谱耗时耗力，跳过怀旧专攻新歌又怕冷落他的认真。",
    minMonth: 6,
    requiresMemberIds: ["gu-yanchuan"],
    once: true,
    cooldownMonths: 24,
    weight: 1.4,
    choices: [
      {
        idSuffix: "rework-old-score",
        label: "陪他通宵重演并改写这本旧谱",
        hint: "消耗精力回应他的完美主义与情谊，换来专业跃升与老友根基。",
        outcomes: [
          [
            "positive",
            2,
            "旧谱长出了成熟的双吉他对话",
            "熬到天微亮时，顾言川写出了令全队惊艳的新分工，代价是两人第二天都嗓干眼涩。",
            [
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "professional",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "老友根基",
                target: "leadGuitar",
              },
            ],
          ],
          [
            "neutral",
            1,
            "重温一遍，各自累得说不出话",
            "旧编排确实已经不合时宜，但至少两个人把当年的执念安稳放下了。",
            [
              {
                type: "status",
                target: "leadGuitar",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "focus-new-repertoire",
        label: "收起旧谱，把精力全留给当下新歌",
        hint: "保持高效创作产出与体力，但顾言川可能会失落。",
        outcomes: [
          [
            "positive",
            1,
            "把目光投向前面，新歌推进飞快",
            "没有沉溺过去的一晚效率奇高，新专辑的吉他副歌很快成形。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "认真被轻描淡写地合上了",
            "顾言川默不作声把旧谱塞回箱底，之后好一阵不再主动提双吉他编排。",
            [
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: -2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-lin-jianxia-first-bend",
    pool: "performance",
    title: "林见夏想要的第一个推弦",
    text: "林见夏提议砍掉前奏铺垫，像你们初遇那晚一样用她的一记长推弦直接撕开全场。加练全队合拍稳妥却耗体力，放她临场自由发挥则刺激又危险。",
    minMonth: 5,
    requiresMemberIds: ["lin-jianxia"],
    once: true,
    cooldownMonths: 18,
    weight: 1.4,
    choices: [
      {
        idSuffix: "unleash-solo-instinct",
        label: "不练死板套路，上台全听她临场带",
        hint: "省力且赌一次狂野破圈高光，失误则会拉乱整队节奏。",
        outcomes: [
          [
            "positive",
            1,
            "孤注一掷的独奏炸上本地热搜",
            "林见夏踩着音箱拉满情绪，台下手机灯光齐刷刷亮起，她笑得像个赢家。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "其余四人没跟上她的入拍信号",
            "林见夏已经冲进主歌，贝斯和鼓却卡在半空，后台气氛尴尬到冰点。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "drill-opening-drop",
        label: "加练十遍，让全队死死接住她的推弦",
        hint: "耗全员体力把野气锻造成可靠必杀技。",
        outcomes: [
          [
            "positive",
            2,
            "第一秒就把空气点燃了",
            "推弦落下瞬间其余四人同拍炸进，张扬没变混乱，只是反复重来累得人人手酸。",
            [
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "performance",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "现场默契",
                target: "leadGuitar",
              },
            ],
          ],
          [
            "neutral",
            1,
            "新开场暂存进大场馆方案",
            "练得大汗淋漓后，大家决定等音响够顶的舞台再亮这张底牌。",
            [
              {
                type: "status",
                target: "leadGuitar",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-zhou-jibai-two-guitar-letter",
    pool: "album",
    title: "周既白写给另一把吉他的回信",
    text: "周既白把你的零散动机拆成两条交织缠绕的吉他织体，想用整夜录音把每处留白填出对话感。深挖艺术细节可能超支拖进度，大刀删繁则更容易抓耳上口。",
    minMonth: 7,
    requiresMemberIds: ["zhou-jibai"],
    once: true,
    cooldownMonths: 24,
    weight: 1.4,
    choices: [
      {
        idSuffix: "deep-dual-texture",
        label: "加订棚时，陪他完整打磨双吉他对话",
        hint: "花额外预算保护细腻创作脑，换取创作突破与共同创作默契。",
        outcomes: [
          [
            "positive",
            2,
            "两把吉他真的说起了悄悄话",
            "多付一晚棚费后，细腻的吉他织体成了你们最迷人的招牌，周既白彻底敞开了心扉。",
            [
              { type: "funds", amount: -800 },
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "creation",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "精致版先存进母带档案",
            "棚费花了，层次太密暂时塞不进现曲目，留待以后专辑发光。",
            [{ type: "funds", amount: -600 }],
          ],
        ],
      },
      {
        idSuffix: "trim-to-catchy-hook",
        label: "删繁就简，只保留最抓耳的主旋律",
        hint: "省预算且更容易抓听众耳朵，但会让细腻的周既白感到失落。",
        outcomes: [
          [
            "positive",
            1,
            "清爽副歌试听反响极好",
            "简化后的版本极易传唱，连很少听独立乐的朋友都跟着哼了起来。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "heat",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "没说出口的话全被剪掉了",
            "周既白照做了，却从此把最私人的动机锁进了自己的硬盘。",
            [
              {
                type: "memberStat",
                target: "leadGuitar",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧",
                target: "leadGuitar",
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-xu-zhiyao-warehouse-key",
    pool: "life",
    title: "许知遥保留的仓库钥匙牌",
    text: "许知遥翻出大学社团仓库的旧钥匙牌，想请大家吃顿夜宵重温毕业那晚。借机团建暖心却花钱耗精力，轻装往前看则利落干脆。",
    minMonth: 8,
    requiresMemberIds: ["xu-zhiyao"],
    once: true,
    cooldownMonths: 30,
    weight: 1.4,
    choices: [
      {
        idSuffix: "hang-key-and-feast",
        label: "把钥匙牌挂上主设备箱，请大家吃顿热饭",
        hint: "掏一笔团建费换取全员超高归属感与老友根基。",
        outcomes: [
          [
            "positive",
            2,
            "旧钥匙牌成了乐队护身符",
            "一顿深夜小烧烤花掉公账零钱，却把五个人的距离拉近了一大截，许知遥笑得眉眼弯弯。",
            [
              { type: "funds", amount: -800 },
              {
                type: "memberStat",
                target: "bass",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "老友根基",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "吃饱喝足，旧物收进纪念盒",
            "钱花了，大家安安静静聊了会儿从前，没多煽情也很舒服。",
            [{ type: "funds", amount: -500 }],
          ],
        ],
      },
      {
        idSuffix: "travel-light",
        label: "轻装上阵，把时间钱袋留给下一场演出",
        hint: "省预算专注职业备战，但念旧的许知遥可能觉得心里空了一块。",
        outcomes: [
          [
            "positive",
            1,
            "专注备战让下场状态拉满",
            "理性的节奏帮全队省下钱和力气，排练效率肉眼可见地提高。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "被珍藏的过去显得有些多余",
            "许知遥悄悄把钥匙牌放回兜里，之后很久都没再提大学社团。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "belonging",
                amount: -2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-tang-wenzhou-four-beats",
    pool: "performance",
    title: "唐闻舟坚持的四个拍点",
    text: "彩排时间紧迫，唐闻舟仍坚持先花半小时按 Livehouse 声场重新摆音箱、单听四个贝斯拍点。听他的会压缩整场连排，跳过则能多跑一遍全歌单。",
    minMonth: 6,
    requiresMemberIds: ["tang-wenzhou"],
    once: true,
    cooldownMonths: 24,
    weight: 1.4,
    choices: [
      {
        idSuffix: "tune-room-acoustics",
        label: "按他的声场方案搬箱校低频",
        hint: "体力耗在搬设备与缩减连排上，换来顶级专业度与舞台纪律。",
        outcomes: [
          [
            "positive",
            2,
            "四个拍点让全场瞬间对齐",
            "搬箱累出一身汗，但调顺低频后每个人都听清了底鼓与贝斯，连复杂段落都稳如泰山。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "professional",
                amount: 2,
              },
              {
                type: "status",
                target: "bass",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "原摆位其实已经够用",
            "搬了一通音箱没太大差别，连排时间倒被挤掉两首歌。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "full-setlist-run",
        label: "跳过声场微调，直接连排完整歌单",
        hint: "把有限场时全留给舞台情绪与连贯度，风险是低频浑浊翻车。",
        outcomes: [
          [
            "positive",
            1,
            "一气呵成跑完全场，台风火热",
            "场地音响意外给力，完整连排让全队把互动和转场练得行云流水。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "低频在角落里糊成一团",
            "连排开场就听不清拍点，唐闻舟反复停手调整，专业水准和心情一起受挫。",
            [
              {
                type: "status",
                target: "bass",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-shen-anning-fifteen-seconds",
    pool: "publicOpinion",
    title: "沈安宁把十五秒做成完整故事",
    text: "沈安宁剪好一段惊艳的十五秒贝斯改编，正纠结是连夜录完完整版做长视频，还是趁今晚热搜话题立刻单发十五秒冲流量。",
    minMonth: 6,
    requiresMemberIds: ["shen-anning"],
    once: true,
    cooldownMonths: 18,
    weight: 1.4,
    choices: [
      {
        idSuffix: "drop-clip-tonight",
        label: "趁热点立刻单发十五秒抢推荐",
        hint: "零成本蹭最大流量窗口，但容易只赚点赞不留乐迷。",
        outcomes: [
          [
            "positive",
            1,
            "短片一夜破十万播放",
            "精准踩中热搜红利，沈安宁个人涨粉飞快，连带品牌也发来问询。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "heat",
                amount: 3,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "bass",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "数字热闹，乐队名没人记住",
            "评论全在问效果器型号，没人点进乐队主页，沈安宁自己也有点泄气。",
            [
              {
                type: "memberStat",
                target: "bass",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "memberStat",
                target: "bass",
                stat: "heat",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "full-story-video",
        label: "全员配合她连夜录完完整版",
        hint: "耗费拍摄精力与少量布景费，换取高粘性作品粉与创作增长。",
        outcomes: [
          [
            "positive",
            2,
            "十五秒真的通向了整首歌",
            "观众顺着悬念听完四分钟完整版，热评全在夸那条会唱歌的贝斯线，就是全员熬得不轻。",
            [
              { type: "funds", amount: -500 },
              {
                type: "memberStat",
                target: "bass",
                stat: "creation",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "bass",
                stat: "heat",
                amount: 2,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "status",
                target: "bass",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "错过了热搜峰值",
            "完整版质感很好，只是发布时话题已凉，播放量不温不火。",
            [{ type: "funds", amount: -400 }],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-wei-xingzhi-tempo-log",
    pool: "member",
    title: "魏行之的速度记录表",
    text: "魏行之整理了几个月来的全曲速度漂移表，想带大家按表做枯燥的分段变速矫正。配合魔鬼训练能大幅拔高功底，拒绝表格则能留住排练松弛感。",
    minMonth: 5,
    requiresMemberIds: ["wei-xingzhi"],
    once: true,
    cooldownMonths: 24,
    weight: 1.4,
    choices: [
      {
        idSuffix: "tempo-bootcamp",
        label: "照表执行魔鬼分段速度训练",
        hint: "严苛训练极耗全员状态，换取全队专业飙升与职业纪律。",
        outcomes: [
          [
            "positive",
            2,
            "速度不再只靠鼓手一个人死拽",
            "练到人人手臂发酸后，每名成员终于看清自己在哪一拍会抢，整队稳了一整个档次。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "professional",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "表格成了常备参考，大家累坏了",
            "几轮下来确实抓出些小毛病，只是高强重复让气氛有点沉闷。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "keep-organic-tempo",
        label: "收起表格，让排练保持情绪律动",
        hint: "保住全员轻松状态与即兴活力，但魏行之会觉得不被理解。",
        outcomes: [
          [
            "positive",
            1,
            "松弛氛围激发了一段自然高潮",
            "没被数字框住的排练格外顺畅，大家状态回满，还顺手聊出新编排。",
            [
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "自律被当成了过度较真",
            "魏行之合上笔记本没再吭声，之后依旧默默帮大家拉速度，心却远了些。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "belonging",
                amount: -2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-su-tang-one-listen-rescue",
    pool: "performance",
    title: "苏棠只听一遍的救场方案",
    text: "临时拼盘急招顶班，彩排时间只有十五分钟。苏棠摩拳擦掌想凭直觉带队直接冲，让你决定是花时间先立死暗号，还是全权放她即兴领航。",
    minMonth: 7,
    requiresMemberIds: ["su-tang"],
    once: true,
    cooldownMonths: 18,
    weight: 1.4,
    choices: [
      {
        idSuffix: "full-trust-improv",
        label: "彻底放权，让苏棠凭临场感觉带飞",
        hint: "省去紧绷彩排搏顶班奇袭大赚人脉，失控则会拖垮全队。",
        outcomes: [
          [
            "positive",
            1,
            "疯狂救场成了拼盘最大黑马",
            "苏棠一路把速度推向沸点，主办方现场加了红包，观众嗨翻屋顶。",
            [
              { type: "funds", amount: 1_500 },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 3,
              },
            ],
          ],
          [
            "negative",
            1,
            "不是人人都能只听一遍就接住",
            "苏棠已经冲进尾奏，键盘和贝斯还在找段落，散场后大家满脸挫败。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "drums",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "minimal-signals",
        label: "先抠出三个死暗号，再上台冲",
        hint: "耗神反复确认收尾，换取苏棠表现与归属双丰收。",
        outcomes: [
          [
            "positive",
            2,
            "一次抬手让全队同时砸落",
            "紧张死抠的十五分钟值了，苏棠的野性与团队配合合二为一，只是全员肾上腺素耗尽。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "performance",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "drums",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "现场默契",
                target: "drums",
              },
            ],
          ],
          [
            "neutral",
            1,
            "稳稳守住了结尾",
            "演出不算惊艳，但至少没有在临时顶班里露怯，汗流了一背。",
            [
              {
                type: "status",
                target: "drums",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-han-zimo-three-endings",
    pool: "publicOpinion",
    title: "韩子墨做出的三个结尾",
    text: "韩子墨一晚做出三个不同情绪的鼓点结尾，还顺手拍了拆解视频。关起门来队内盲听保创作纯粹，丢到网上让网友投票则能轻松收割话题热度。",
    minMonth: 6,
    requiresMemberIds: ["han-zimo"],
    once: true,
    cooldownMonths: 20,
    weight: 1.4,
    choices: [
      {
        idSuffix: "band-blind-pick",
        label: "队内反复盲听磨出第四版，暂压视频",
        hint: "牺牲当下流量与排练精力，换取扎实的创作跃升。",
        outcomes: [
          [
            "positive",
            2,
            "三个答案催生了完美的第四版",
            "通宵对比后，韩子墨融合三家之长打出惊艳尾奏，代价是眼皮直打架。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
              {
                type: "status",
                target: "drums",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "三个版本难分伯仲",
            "盲听了一整晚没拍板，视频也错过了最佳发布节奏。",
            [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "public-vote-stunt",
        label: "直接发网投票，让听众决定正式结尾",
        hint: "零消耗撬动大互动与人气，但可能动摇队内创作主权。",
        outcomes: [
          [
            "positive",
            1,
            "全民参与投票把新歌顶上热门",
            "几千名网友热情辩论一二三号结尾，未发先火拉来一大批预约听众。",
            [
              {
                type: "basePopularity",
                amount: 3,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "drums",
                stat: "heat",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "大家只吵编号，没人认真听歌",
            "评论区沦为粉圈式拉票，韩子墨也开始懊恼不该把创作权交给算法。",
            [
              {
                type: "memberStat",
                target: "drums",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "status",
                target: "drums",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-chen-xingyao-breathing-chords",
    pool: "album",
    title: "陈星遥问这首歌想说什么",
    text: "陈星遥弹出一组留白极多的合成器和弦，轻声问大家这首歌到底想说什么。放慢脚步谈心留白怕显得单薄，直接铺满厚重音墙则更有商业安全感。",
    minMonth: 8,
    requiresMemberIds: ["chen-xingyao"],
    once: true,
    cooldownMonths: 24,
    weight: 1.4,
    choices: [
      {
        idSuffix: "embrace-space",
        label: "停下编曲，先让每个人说出心里话",
        hint: "花整晚心神建立深度共同创作与独立质感，但可能错过紧凑排期。",
        outcomes: [
          [
            "positive",
            2,
            "空白处长出了最真挚的旋律",
            "聊到深夜后，陈星遥只用极简和弦就串起了五个人的故事，虽然累得眼眶发红。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "creation",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "话说开了，歌还没成形",
            "大家心里舒服了些，只是这晚一个音符都没录进去，进度略滞后。",
            [
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "dense-arrangement",
        label: "按成熟配器思路把和声铺满",
        hint: "迅速出成品保听感丰满与人气，但可能闷死歌曲的呼吸与陈星遥的灵气。",
        outcomes: [
          [
            "positive",
            1,
            "丰满音墙一听就像大片",
            "高频饱满的成品很讨主流耳朵喜欢，试听留存率立竿见影地升高。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "厚重铺底盖住了原本的灵魂",
            "工程听起来很满却毫无记忆点，陈星遥默默合上了琴盖。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-song-qinghe-backup-routing",
    pool: "equipment",
    title: "宋清和的第二套接线方案",
    text: "宋清和画好一整套冗余切换接线图，提议买几根备用转接线做一次实战拔线演练。做演练要花钱耗排练时间，跳过则能把整晚留给音乐本身。",
    minMonth: 5,
    requiresMemberIds: ["song-qinghe"],
    once: true,
    cooldownMonths: 30,
    weight: 1.4,
    choices: [
      {
        idSuffix: "run-failover-drill",
        label: "掏钱配齐备用线，做全队拔线演练",
        hint: "小额投入换取极高专业水准与全队职业舞台流程。",
        outcomes: [
          [
            "positive",
            2,
            "设备失灵不再等于演出中断",
            "宋清和随机拔线测试，全队三分钟内全部切回备轨，台前幕后都稳如老狗。",
            [
              { type: "funds", amount: -600 },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "professional",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "全套设备都健康得很",
            "备线买了、演练跑了一遍，至少把图塞进了两个不同的箱子。",
            [{ type: "funds", amount: -400 }],
          ],
        ],
      },
      {
        idSuffix: "focus-music-only",
        label: "暂不买备线，今晚专心磨合新歌情绪",
        hint: "省预算多出音乐状态，但宋清和可能觉得没人重视他的细致。",
        outcomes: [
          [
            "positive",
            1,
            "不被琐事打断的排练灵感涌现",
            "少折腾线材的一晚大家越弹越顺，新歌副歌情绪瞬间拉满。",
            [
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "安全方案成了一个人的孤军奋战",
            "宋清和收起接线图没再多说，只是默默把所有备用活揽回了自己肩上。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: -2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "candidate-lu-sixian-night-road-intro",
    pool: "album",
    title: "陆思弦延伸出的夜路前奏",
    text: "陆思弦把排练录音编成一段足足一分半的夜路合成器前奏，极具氛围却会拉长进唱时间。完整保留赌高级艺术性，砍短进副歌则更符合流媒体完播规律。",
    minMonth: 7,
    requiresMemberIds: ["lu-sixian"],
    once: true,
    cooldownMonths: 24,
    weight: 1.4,
    choices: [
      {
        idSuffix: "trim-for-streaming",
        label: "压缩成十五秒常规铺底，抢前奏完播率",
        hint: "迎合流媒体听歌节奏涨人气，但可能严重伤害陆思弦的独立主见。",
        outcomes: [
          [
            "positive",
            1,
            "快速进唱让新听众留存大涨",
            "精简后的结构在平台上完播率漂亮，给乐队带来一波新鲜关注。",
            [
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "heat",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
          [
            "negative",
            1,
            "房间褪回了普通的颜色",
            "陆思弦交出一个标准无错的版本，却从此不再解释音色背后的想象。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧",
                target: "keyboard",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "keep-long-intro",
        label: "完整保留她的夜路长前奏",
        hint: "守住独立美学与创作归属，但流媒体前三十秒可能流失急躁听众。",
        outcomes: [
          [
            "positive",
            2,
            "整间房的颜色真的变了",
            "键盘像深夜车灯一样铺开，懂这首歌的人反复单曲循环，陆思弦眼里闪着笃定的光。",
            [
              {
                type: "memberStat",
                target: "keyboard",
                stat: "creation",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "keyboard",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "长版留在专辑，现场另剪短版",
            "她接受了双版本安排，只是排练两套切换多耗了些心力。",
            [
              {
                type: "status",
                target: "keyboard",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
] as const satisfies readonly TradeoffEventSeed[];

const EVENT_CHAINS = [
  {
    id: "creative-split-session",
    pool: "album",
    title: "两套互不相让的副歌",
    text: "当前专辑的副歌裂成了两套方向：一版克制耐听，一版情绪爆裂。摊开在桌上连夜硬聊费神伤身，各做各的成品比拼则可能激化竞争。",
    minMonth: 8,
    requiresActiveAlbum: true,
    once: true,
    chainId: "creative-disagreement-repair",
    choices: [
      {
        id: "creative-split-session-open-table",
        label: "把两套方案拆开连夜讨论",
        hint: "用耐心和体力守住团队信任，再看下个月如何落地。",
        outcomes: [
          {
            id: "creative-split-session-shared-core",
            weight: 2,
            tone: "positive",
            title: "争论里出现了共同核心",
            text: "熬到半夜大家才发现，彼此舍不得的其实是同一种情绪，只是全都精疲力竭。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
            nextEventId: "creative-split-follow-up",
            nextEventDelayMonths: 1,
          },
          {
            id: "creative-split-session-partial-notes",
            weight: 1,
            tone: "neutral",
            title: "熬夜只换来一页未定笔记",
            text: "今晚没有定稿，每个人都带着困倦回家等下一次摊牌。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
            nextEventId: "creative-split-follow-up",
            nextEventDelayMonths: 1,
          },
        ],
      },
      {
        id: "creative-split-session-separate-demos",
        label: "让两派各自做出完整成品说话",
        hint: "用良性竞争逼出更高创作水准，但可能埋下队内暗战。",
        outcomes: [
          {
            id: "creative-split-session-two-complete-versions",
            weight: 2,
            tone: "positive",
            title: "两套高质量成品同时交卷",
            text: "暗自较劲反而逼出了两边最狠的编曲，只是排练室气氛微妙得像两支队伍。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
            nextEventId: "creative-split-follow-up",
            nextEventDelayMonths: 2,
          },
          {
            id: "creative-split-session-private-race",
            weight: 1,
            tone: "negative",
            title: "创作彻底变成了私下竞赛",
            text: "两版都在推进，群聊里却开始互相防备，没人再愿意提前分享半成品。",
            effects: [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
            nextEventId: "creative-split-follow-up",
            nextEventDelayMonths: 2,
          },
        ],
      },
    ],
  },
  {
    id: "creative-split-follow-up",
    pool: "album",
    title: "把分歧放回扬声器里",
    text: "两套副歌终于放进了同一对监听音箱。租棚重混融合第三版要多掏预算，每人只守一条底线快速表决则更利落却冒着撕裂风险。",
    minMonth: 9,
    requiresActiveAlbum: true,
    requiresTags: ["创作分歧待复盘"],
    once: true,
    chainId: "creative-disagreement-repair",
    choices: [
      {
        id: "creative-split-follow-up-blind-listen",
        label: "加订混音棚，匿名盲听融合第三版",
        hint: "花钱修复关系并博取专辑品质飞跃。",
        outcomes: [
          {
            id: "creative-split-follow-up-new-arrangement",
            weight: 2,
            tone: "positive",
            title: "第三个版本惊艳了所有人",
            text: "多花一笔棚费把两边最动人的段落焊在了一起，裂痕随声波一扫而空。",
            effects: [
              { type: "funds", amount: -1_500 },
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "创作分歧",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
          },
          {
            id: "creative-split-follow-up-one-version-chosen",
            weight: 1,
            tone: "neutral",
            title: "最终仍只选了其中一版",
            text: "混音棚费花了，但至少理由透明服众，专辑能继续往前走。",
            effects: [
              { type: "funds", amount: -1_000 },
              {
                type: "storyTag",
                operation: "remove",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
          },
        ],
      },
      {
        id: "creative-split-follow-up-nonnegotiables",
        label: "不花冤枉钱，每人只留一条底线速定",
        hint: "省预算练就干脆职业决策，失手则会把某位队友逼退。",
        outcomes: [
          {
            id: "creative-split-follow-up-workable-boundary",
            weight: 2,
            tone: "positive",
            title: "清晰的边界反而提速了制作",
            text: "不兜圈子的职业规则省下大笔棚费，大家迅速把精力拉回了整体编排。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
          },
          {
            id: "creative-split-follow-up-one-person-withdraws",
            weight: 1,
            tone: "negative",
            title: "底线谈成了意兴阑珊的退场",
            text: "拼凑出来的方案失了魂，一名成员主动退出后续编曲讨论。",
            effects: [
              {
                type: "status",
                target: "randomBandmate",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "albumQuality",
                delta: -0.5,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "创作分歧待复盘",
                target: "all",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "old-venue-message",
    pool: "performance",
    title: "旧场地装修前的消息",
    text: "最早接纳过乐队的小场地即将闭店改造，老板翻出旧海报问你们愿不愿意清场前回来演一场。贴钱筹备纪念场情义满满，送箱旧物寄思则更轻松稳妥。",
    minMonth: 10,
    minPopularity: 10,
    minVenueLevel: 2,
    once: true,
    chainId: "old-venue-reunion",
    choices: [
      {
        id: "old-venue-message-return",
        label: "自掏印海报与设备费，答应回去演",
        hint: "贴预算和精力接下这份人情，为告别夜埋下温暖伏笔。",
        outcomes: [
          {
            id: "old-venue-message-old-poster-found",
            weight: 2,
            tone: "positive",
            title: "旧海报重新贴回了门口",
            text: "你们主动包办了新海报印制，老板感动得在后台留出整面墙给乐队签名。",
            effects: [
              { type: "funds", amount: -1_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 5,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
            nextEventId: "old-venue-return-night",
            nextEventDelayMonths: 1,
          },
          {
            id: "old-venue-message-date-pending",
            weight: 1,
            tone: "neutral",
            title: "硬挤排期让全员略显疲惫",
            text: "意愿定下了，可来回协调档期折腾掉不少精神。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
            nextEventId: "old-venue-return-night",
            nextEventDelayMonths: 1,
          },
        ],
      },
      {
        id: "old-venue-message-send-memory",
        label: "暂不承诺加演，先寄去旧票根和母带",
        hint: "省预算保状态且激发创作怀想，但可能让老老板感到些许遗憾。",
        outcomes: [
          {
            id: "old-venue-message-box-delivered",
            weight: 2,
            tone: "positive",
            title: "整理旧带意外唤醒新灵感",
            text: "重听早期排练录音没耽误正经排期，还顺手翻出两段好动机。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
            nextEventId: "old-venue-return-night",
            nextEventDelayMonths: 2,
          },
          {
            id: "old-venue-message-damaged-tape",
            weight: 1,
            tone: "negative",
            title: "唯一的旧录音磁带受潮损坏",
            text: "熬夜抢救失败，老老板也因为你们没答应演出略显落寞。",
            effects: [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
            nextEventId: "old-venue-return-night",
            nextEventDelayMonths: 2,
          },
        ],
      },
    ],
  },
  {
    id: "old-venue-return-night",
    pool: "performance",
    title: "门牌拆下前的最后一晚",
    text: "清场前夜，旧场地终究还是为你们留出了灯。自费请老客喝一杯重演早期歌单温暖动人，坚持只演最新作品则更显锋芒却冒着冷场风险。",
    minMonth: 11,
    minVenueLevel: 2,
    requiresTags: ["旧场地回访待定"],
    once: true,
    chainId: "old-venue-reunion",
    choices: [
      {
        id: "old-venue-return-night-old-set",
        label: "自费请酒，重新演完最初的歌单",
        hint: "花小钱换来满场泪目、归属感与稳固场地人脉。",
        outcomes: [
          {
            id: "old-venue-return-night-room-sings",
            weight: 2,
            tone: "positive",
            title: "旧房间还记得每一句词",
            text: "台下老面孔齐声接唱，新队友也真正走进了乐队的起点，老板拍胸脯说新店开张首场留给你们。",
            effects: [
              { type: "funds", amount: -800 },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "现场默契",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "场地联系人",
                target: "leader",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
          },
          {
            id: "old-venue-return-night-small-crowd",
            weight: 1,
            tone: "neutral",
            title: "只有十几位老熟人留下",
            text: "酒钱花掉了，散场合照却把过去和现在温柔地收进同一张相框。",
            effects: [
              { type: "funds", amount: -800 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
          },
        ],
      },
      {
        id: "old-venue-return-night-new-material",
        label: "拒绝沉溺怀旧，全程只演最新作品",
        hint: "零额外花销展示进化锋芒，但可能让期待老歌的观众措手不及。",
        outcomes: [
          {
            id: "old-venue-return-night-new-chapter",
            weight: 2,
            tone: "positive",
            title: "告别没有停在原地",
            text: "最后一首新歌落下，老板红着眼说这间房终于听见你们走了多远。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
          },
          {
            id: "old-venue-return-night-room-resists",
            weight: 1,
            tone: "negative",
            title: "回忆和新歌没接上头",
            text: "台下等了一整晚的旧歌没出现，前半场尴尬的安静耗干了大家心气。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "旧场地回访待定",
                target: "leader",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "sponsor-revision-request",
    pool: "industry",
    title: "合作方发来的修改清单",
    text: "一笔丰厚商业合作进入终审，甲方要求微调歌词、视觉和节奏。请顾问划清艺术底线要花钱还可能惹恼甲方，爽快全盘接受则立刻能拿预付款。",
    minMonth: 14,
    minPopularity: 30,
    minReleasedAlbums: 1,
    once: true,
    chainId: "commercial-pressure",
    choices: [
      {
        id: "sponsor-revision-request-boundary-meeting",
        label: "自费请法务拟底线清单，坚决谈判",
        hint: "付出成本与谈判消耗，换取创作自主权与独立口碑。",
        outcomes: [
          {
            id: "sponsor-revision-request-mutual-list",
            weight: 2,
            tone: "positive",
            title: "双方各自划掉了几条过界要求",
            text: "虽然先垫了一笔法务咨询费，核心歌词与独立署名总算保住了。",
            effects: [
              { type: "funds", amount: -1_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
            nextEventId: "sponsor-release-review",
            nextEventDelayMonths: 1,
          },
          {
            id: "sponsor-revision-request-more-documents",
            weight: 1,
            tone: "neutral",
            title: "拉锯战拖成一沓补充文件",
            text: "甲方口风明显变冷，你也耗掉好几个晚上反复审合同。",
            effects: [
              {
                type: "status",
                target: "leader",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
            nextEventId: "sponsor-release-review",
            nextEventDelayMonths: 2,
          },
        ],
      },
      {
        id: "sponsor-revision-request-accept-all",
        label: "全盘配合修改，先落袋一笔预付款",
        hint: "立刻拿到现金与商业好感，但队内归属感必然承压。",
        outcomes: [
          {
            id: "sponsor-revision-request-light-touch",
            weight: 2,
            tone: "positive",
            title: "预付款秒到账，修改比想象温和",
            text: "甲方对你们的配合度大为赞赏，只是队内仍有成员对过快妥协心里别扭。",
            effects: [
              { type: "funds", amount: 3_000 },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
            nextEventId: "sponsor-release-review",
            nextEventDelayMonths: 1,
          },
          {
            id: "sponsor-revision-request-band-silence",
            weight: 1,
            tone: "negative",
            title: "妥协太快，群里一片死寂",
            text: "定金进了账，有人却冷冷问这首歌最后还剩多少自己的血肉。",
            effects: [
              { type: "funds", amount: 2_000 },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
            nextEventId: "sponsor-release-review",
            nextEventDelayMonths: 1,
          },
        ],
      },
    ],
  },
  {
    id: "sponsor-release-review",
    pool: "industry",
    title: "公开前的最后一个版本",
    text: "上线倒计时最后一天，甲方送来终版物料。拉全员逐条把关签字可能错过首波加推奖金，立刻签字按时上线则能拿到最丰厚的尾款。",
    minMonth: 15,
    minPopularity: 35,
    requiresTags: ["商业边界待确认"],
    once: true,
    chainId: "commercial-pressure",
    choices: [
      {
        id: "sponsor-release-review-band-signoff",
        label: "宁可少拿加推奖，也要全员逐项把关",
        hint: "牺牲部分商业奖金与熬夜精力，守住体面与团魂。",
        outcomes: [
          {
            id: "sponsor-release-review-clean-launch",
            weight: 2,
            tone: "positive",
            title: "按五人认可的干净版本上线",
            text: "通宵核对完所有署名与音频后顺利上线，钱少拿了些，但人人都挺直了腰板。",
            effects: [
              { type: "funds", amount: 4_000 },
              {
                type: "basePopularity",
                amount: 1,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
          },
          {
            id: "sponsor-release-review-small-delay",
            weight: 1,
            tone: "neutral",
            title: "延期上线扣除了准时奖金",
            text: "反复核对拖晚了两天，甲方按合同扣减了激励款并记了笔账。",
            effects: [
              { type: "funds", amount: 2_000 },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
          },
        ],
      },
      {
        id: "sponsor-release-review-deadline-first",
        label: "卡死截止时间直接签字，拿下全额奖金",
        hint: "换取翻倍尾款与渠道人脉，但可能背上商业妥协的骂名。",
        outcomes: [
          {
            id: "sponsor-release-review-ordinary-launch",
            weight: 2,
            tone: "positive",
            title: "准点大推，巨额尾款顺利入账",
            text: "合作踩中最大宣推窗口，钱和渠道资源全拿到手，只是乐队内部略有一丝违和感。",
            effects: [
              { type: "funds", amount: 9_000 },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 5,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
          },
          {
            id: "sponsor-release-review-visible-compromise",
            weight: 1,
            tone: "negative",
            title: "妥协被老乐迷一眼听了出来",
            text: "大笔尾款到账的同时，评论区刷满了“变味了”的质疑，队内怨气陡升。",
            effects: [
              { type: "funds", amount: 7_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业妥协",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "独立口碑",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业边界待确认",
                target: "all",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "bandmate-relocation-offer",
    pool: "life",
    title: "队友收到的外地机会",
    text: "一名队友收到外地高薪邀约，通勤距离将彻底打乱现有排练节奏。补贴交通先听他把顾虑说完花钱慢热，当场要求表态则能立刻锁死演出排期。",
    minMonth: 16,
    minPopularity: 15,
    once: true,
    chainId: "member-life-choice",
    choices: [
      {
        id: "bandmate-relocation-offer-listen",
        label: "先承诺分担差旅，耐心听完对方打算",
        hint: "掏出善意预算稳住人心，但排期悬而未决会拖慢乐队势头。",
        outcomes: [
          {
            id: "bandmate-relocation-offer-honest-plan",
            weight: 2,
            tone: "positive",
            title: "顾虑被完整摊开在桌上",
            text: "预留了一笔高铁差旅补贴后，对方坦诚拿出时间表，决定尽全力两头兼顾。",
            effects: [
              { type: "funds", amount: -1_000 },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
            nextEventId: "bandmate-schedule-decision",
            nextEventDelayMonths: 2,
          },
          {
            id: "bandmate-relocation-offer-needs-time",
            weight: 1,
            tone: "neutral",
            title: "悬而未决拖慢了节奏",
            text: "谈话很有温度却没给准信，接下来两个月的排期推进明显慢了下来。",
            effects: [
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
            nextEventId: "bandmate-schedule-decision",
            nextEventDelayMonths: 2,
          },
        ],
      },
      {
        id: "bandmate-relocation-offer-demand-answer",
        label: "要求当场确认能否继续履约留队",
        hint: "零花销迅速明确巡演纪律，但冷硬姿态容易戳痛对方。",
        outcomes: [
          {
            id: "bandmate-relocation-offer-stays-for-now",
            weight: 2,
            tone: "positive",
            title: "短期排期立刻敲定",
            text: "直截了当换来了未来几个月的清晰承诺，团队执行力更紧，只是那名队友心里略发凉。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
            nextEventId: "bandmate-schedule-decision",
            nextEventDelayMonths: 1,
          },
          {
            id: "bandmate-relocation-offer-cornered",
            weight: 1,
            tone: "negative",
            title: "追问听起来像最后通牒",
            text: "对方没有立刻退出，却把原本想倾诉的生活压力全都咽了回去。",
            effects: [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "status",
                target: "randomBandmate",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
            nextEventId: "bandmate-schedule-decision",
            nextEventDelayMonths: 1,
          },
        ],
      },
    ],
  },
  {
    id: "bandmate-schedule-decision",
    pool: "life",
    title: "写在日历上的新安排",
    text: "队友带回了确切的异地工作日期。花公账建远程录音与集中排练方案稳妥专业，把全员放一起民主投票共担牺牲则不花钱却考验人心。",
    minMonth: 17,
    minPopularity: 20,
    requiresTags: ["成员生活安排待定"],
    once: true,
    chainId: "member-life-choice",
    choices: [
      {
        id: "bandmate-schedule-decision-three-month-plan",
        label: "公账配远程录音装备，重排三个月节奏",
        hint: "用预算解决距离摩擦，建立职业异地协作模式。",
        outcomes: [
          {
            id: "bandmate-schedule-decision-new-rhythm",
            weight: 2,
            tone: "positive",
            title: "乐队找到了新的跨城节奏",
            text: "添置统一声卡与共享工程后，见面少了效率反高，队友也不用再愧疚。",
            effects: [
              { type: "funds", amount: -2_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
          },
          {
            id: "bandmate-schedule-decision-workable-calendar",
            weight: 1,
            tone: "neutral",
            title: "日历勉强卡上了，磨合仍吃力",
            text: "器材买好了，只是异地对轨远比想象耗神。",
            effects: [
              { type: "funds", amount: -1_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
          },
        ],
      },
      {
        id: "bandmate-schedule-decision-band-vote",
        label: "不额外花钱，全员公开投票分摊牺牲",
        hint: "省预算且有机会凝聚同舟共济的团魂，谈崩则会让少数人寒心。",
        outcomes: [
          {
            id: "bandmate-schedule-decision-shared-tradeoff",
            weight: 2,
            tone: "positive",
            title: "五个人各自让出了一半周末",
            text: "累是更累了，但取舍不再只压在那名队友一个人肩上，乐队反而更像一家人。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
          },
          {
            id: "bandmate-schedule-decision-unheard-minority",
            weight: 1,
            tone: "negative",
            title: "多数决定碾过了现实困难",
            text: "高票通过的排期压得那名队友喘不过气，怨气在沉默里悄悄滋长。",
            effects: [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "成员生活安排待定",
                target: "all",
              },
            ],
          },
        ],
      },
    ],
  },
] as const satisfies readonly EventContent[];

const MID_LATE_CAREER_SEEDS = [
  // ===== 转折期 (Years 6–10, months 60–120) =====
  {
    id: "turning-point-marriage-mortgage",
    pool: "life",
    title: "婚期与房贷压上日程表",
    text: "乐队迈入第六个年头，一名主力队友摊开了现实账本：婚期、首付与月供同时逼近，靠乐队波动的分红很难给家人一个交代。排练室头一回安静得像在算一道人生题。",
    minMonth: 66,
    maxMonth: 132,
    once: true,
    weight: 1.5,
    choices: [
      {
        idSuffix: "subsidize-teammate",
        label: "从公账拨出高额安家预支保住核心",
        hint: "砸真金白银帮老友渡过难关，但公账骤紧且考验其他队友的平衡感。",
        outcomes: [
          [
            "positive",
            2,
            "公账薄了，人心却更重了",
            "这笔雪中送炭的预支让那名队友眼眶发红，大家也彻底明白彼此是能托付后背的伙伴。",
            [
              { type: "funds", amount: -8_000 },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: -2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "老友根基",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "签了无息借条，账面绷紧",
            "人留了下来，只是接下来几个月大家花每一笔排练费都得精打细算。",
            [
              { type: "funds", amount: -6_000 },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "大额支出引发了隐隐不平",
            "钱拨出去了，其他同样背着房租的队友嘴上不说，心里却开始重新计较分工。",
            [
              { type: "funds", amount: -8_000 },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "compress-rehearsal-pace",
        label: "压缩排练节奏，腾出兼职与家庭时间",
        hint: "保住乐队资金与全员身心状态，但排练锐度和默契会有所退坡。",
        outcomes: [
          [
            "positive",
            2,
            "节奏慢下来，生活重新站稳了",
            "省下的棚费与差旅留在账上，所有人都有了喘息空间，现实压力不再把乐队逼到墙角。",
            [
              { type: "funds", amount: 2_000 },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "聚得少了，舞台手感明显生锈",
            "两周才碰一次面，连最熟的过门都开始出现犹疑，那名队友也愈发疏离。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: -1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: -2,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "turning-point-viral-typecast",
    pool: "publicOpinion",
    title: "爆款单曲后的风格绑架",
    text: "你们一首旋律轻快的旧歌突然在全网翻红，品牌方和商演清一色指名“再写三首一模一样的”。顺势收割红利能赚得盆满钵满，坚持转向实验则可能直面数据腰斩。",
    minMonth: 72,
    maxMonth: 144,
    minPopularity: 25,
    once: true,
    weight: 1.5,
    choices: [
      {
        idSuffix: "ride-commercial-wave",
        label: "顺势吃满商业红利，乘热放大爆款公式",
        hint: "换取可观现金、人气与人脉，但会透支原创口碑甚至埋下内部分歧。",
        outcomes: [
          [
            "positive",
            2,
            "账户和演出邀约一起暴涨",
            "顺着热度连跑几场大单，乐队头一回不用为运营费发愁，只是有人偷偷叹气说像在演自己的翻唱团。",
            [
              { type: "funds", amount: 12_000 },
              {
                type: "basePopularity",
                amount: 4,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 6,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "套路重复遭群嘲，队内爆发争执",
            "钱进账了一半，乐评却狠批你们江郎才尽，队里的创作派气得摔门而出。",
            [
              { type: "funds", amount: 6_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: -1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业妥协",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "共同创作",
                target: "all",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "insist-experiment",
        label: "拒绝自我复制，把新阶段留给实验表达",
        hint: "放弃眼前的快钱，守住独立口碑与丰沛创作灵感，代价是退单与流量回落。",
        outcomes: [
          [
            "positive",
            2,
            "新方向惊艳了真正懂行的人",
            "推掉跟风商演后，你们卸下包袱写出了野心勃勃的新段落，独立口碑空前响亮。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "退掉快钱，换回一片清净",
            "损失了一笔预期商演分成，但真正爱听歌的人留了下来。",
            [
              { type: "funds", amount: -2_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "跟风观众散场，退单接踵而至",
            "平台流量一夜退潮，前期垫付的视觉筹备费也打了水漂。",
            [
              { type: "funds", amount: -3_000 },
              {
                type: "basePopularity",
                amount: -2,
                countsAsPublicActivity: true,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "turning-point-variety-show",
    pool: "industry",
    title: "头部音综的跨界邀约",
    text: "一档国民级音乐综艺抛出正赛合约：通告费丰厚、曝光能瞬间破圈，但节目组要求配合主题翻唱与真人秀冲突剪辑。上电视大干一场，还是留在地下现场？",
    minMonth: 84,
    maxMonth: 156,
    minPopularity: 35,
    once: true,
    weight: 1.5,
    choices: [
      {
        idSuffix: "join-variety",
        label: "签约录影，借大平台换大钱与国民度",
        hint: "丰厚通告费与人气飙升，但要承受高压录影与剪辑舆论风险。",
        outcomes: [
          [
            "positive",
            2,
            "一首竞演舞台冲上热搜前列",
            "丰厚通告费让账面一下充裕起来，无数路人第一次记住你们，代价是连轴录影榨干了全员体力。",
            [
              { type: "funds", amount: 18_000 },
              {
                type: "basePopularity",
                amount: 6,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 8,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "恶意剪辑把排练拌嘴放大成“内讧”",
            "通告费进了账，可断章取义的真人秀片段把你们送上风口浪尖，队友之间也生出猜忌。",
            [
              { type: "funds", amount: 10_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: -2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "decline-stay-underground",
        label: "婉拒脚本综艺，守住地下口碑与团魂",
        hint: "放弃天价通告与大平台流量，换取极高归属感与独立尊重。",
        outcomes: [
          [
            "positive",
            2,
            "拒绝的消息反倒在圈内传成佳话",
            "五个人把门关上排练新歌，地下乐迷和同行纷纷竖起大拇指，团魂比任何时候都稳。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 3,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "安静回到属于自己的现场",
            "没掀波澜，小圈子乐迷对你们的克制报以会心一笑。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "basePopularity",
                amount: 1,
                countsAsPublicActivity: true,
              },
            ],
          ],
          [
            "negative",
            1,
            "错失破圈窗口，队里泛起一丝惋惜",
            "看着替补乐队借节目身价翻倍，连平时最淡定的队友也忍不住算起了现实账。",
            [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -4,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "turning-point-album-overhaul",
    pool: "album",
    title: "混音台前的推翻重录抉择",
    text: "在制专辑眼看就要杀青，重听母带时大家却都沉默了：核心三首歌技术挑不出毛病，却少了一口能代表这个十年的狠劲。现在推翻重录会烧钱耗命，按期交付又可能留下遗憾。",
    minMonth: 90,
    requiresActiveAlbum: true,
    once: true,
    weight: 1.6,
    choices: [
      {
        idSuffix: "overhaul-tracks",
        label: "砸钱延期，推翻重录核心三首歌",
        hint: "重金投入与透支精力博专辑品质 +0.5 飞跃，失手则会人财两伤。",
        outcomes: [
          [
            "positive",
            2,
            "推翻重来的三首歌封神了",
            "顶着高额棚费与红肿双眼，你们逼出了生涯最锋利的三条音轨，整张专辑脱胎换骨。",
            [
              { type: "funds", amount: -6_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "albumQuality",
                delta: 0.5,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "共同创作",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "连轴熬夜让创作滑进失控边缘",
            "重录花光了预算，全员嗓子和神经同时崩溃，争执险些把棚拆了。",
            [
              { type: "funds", amount: -6_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 3,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "deliver-on-time",
        label: "按原排期稳妥混音交付",
        hint: "省下棚费、保住全员状态与渠道信誉，但要承担专辑平庸 -0.5 的风险。",
        outcomes: [
          [
            "positive",
            2,
            "准时交付赢得发行方嘉奖",
            "省下的预算结余回流账面，发行方对你们的履约能力赞赏有加，全员也睡了个好觉。",
            [
              { type: "funds", amount: 3_000 },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 4,
              },
            ],
          ],
          [
            "neutral",
            1,
            "稳健收官，不功不过",
            "专辑按点进厂压盘，没有意外，也没有让人心跳漏拍的奇迹。",
            [
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "过早妥协拉低了作品成色",
            "听着安全到乏味的三首核心曲，乐队自己最先叹了口气。",
            [
              {
                type: "albumQuality",
                delta: -0.5,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },

  // ===== 成熟期 (Years 11–15, months 121–180) =====
  {
    id: "mature-debut-ten-year-reissue",
    pool: "album",
    title: "首专十周年纪念重制",
    text: "距离你们第一张专辑发行刚好过去整整十年。实体厂牌力推高价限量彩胶典藏版，队友中也有人提议把当年的原始分轨母带免费开源送给陪了十年的老粉。",
    minMonth: 126,
    minReleasedAlbums: 1,
    once: true,
    weight: 1.6,
    choices: [
      {
        idSuffix: "deluxe-vinyl",
        label: "发行限量彩胶重制版与十周年周边",
        hint: "变现十年情怀赚大钱涨人气，但高溢价可能遭老粉反感。",
        outcomes: [
          [
            "positive",
            2,
            "两千张限量彩胶十分钟售罄",
            "沉甸甸的版税与回潮热度涌入乐队，签售会排起长龙，就是连续签名累得手腕酸胀。",
            [
              { type: "funds", amount: 15_000 },
              {
                type: "basePopularity",
                amount: 4,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 5,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "高定价引发“吃老本”争议",
            "卖是卖了不少，可社区里吐槽情怀变现的帖子也刷了屏，队内气氛有些尴尬。",
            [
              { type: "funds", amount: 8_000 },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "商业妥协",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "open-source-masters",
        label: "自费修复并免费开源十周年母带与手稿",
        hint: "贴钱回馈老乐迷，换来极高归属、传奇口碑，并洗去旧日商业妥协。",
        outcomes: [
          [
            "positive",
            2,
            "无数老乐迷和年轻乐手在评论区泪目",
            "倒贴了一笔母带修复费，却换来十年难遇的真诚回响，你们甚至从旧分轨里找回新创作冲动。",
            [
              { type: "funds", amount: -3_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 3,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "温暖留在懂它的小圈子里",
            "钱花出去了，声量不算铺天盖地，但五个人心里无比踏实。",
            [
              { type: "funds", amount: -2_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "抢修旧硬盘耗尽了心力与预算",
            "十年前的备份损坏严重，数据恢复费用远超预期，折腾得全员疲惫不堪。",
            [
              { type: "funds", amount: -4_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "mature-festival-headliner-tribute",
    pool: "performance",
    title: "音乐节压轴夜的致敬邀请",
    text: "大型音乐节把压轴黄金时段交给你们，但主办方提议返场前加演两首致敬摇滚前辈的经典翻唱以制造万人大合唱。配合加练致敬曲，还是坚持全原创压轴？",
    minMonth: 132,
    minVenueLevel: 3,
    once: true,
    weight: 1.5,
    choices: [
      {
        idSuffix: "tribute-medley",
        label: "加练致敬串烧，把压轴夜做成时代合唱",
        hint: "换取主办方加薪、破圈人气与核心人脉，但高强加练极耗状态。",
        outcomes: [
          [
            "positive",
            2,
            "万人手机灯海照亮了整片夜空",
            "前奏一响全场沸腾，主办方爽快追加了特别演出奖金，你们的名字彻夜刷屏。",
            [
              { type: "funds", amount: 8_000 },
              {
                type: "basePopularity",
                amount: 5,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 8,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "场地联系人",
                target: "leader",
              },
            ],
          ],
          [
            "negative",
            1,
            "赶排翻唱挤干了本队状态",
            "为了贴合原曲耗光体力，自己的原创曲目反倒演得有些气短，队友心里不是滋味。",
            [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "pure-original-set",
        label: "婉拒翻唱，坚持全原创歌单压轴",
        hint: "赌上十年原创作品的重量赢取绝对尊重，但可能拂了主办方面子。",
        outcomes: [
          [
            "positive",
            2,
            "属于你们自己的歌也能万人合唱",
            "没借任何前辈的光，最后三首原创同样把草坪唱到震动，你们真正立住了压轴旗帜。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "商业妥协",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "稳健演完原创专场",
            "乐迷很买账，只是主办方把原定的特别宣传位转给了别的舞台。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 1,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
            ],
          ],
          [
            "negative",
            1,
            "非核心观众在后半段陆续离场",
            "主办方对不配合大合唱安排颇有微词，现场氛围也比预想冷静了许多。",
            [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -4,
              },
              {
                type: "basePopularity",
                amount: -1,
                countsAsPublicActivity: true,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "mature-young-band-cover",
    pool: "publicOpinion",
    title: "新生代乐队翻唱你们的旧作爆火",
    text: "一支二十出头的新乐队在巡演里翻唱了你们早年的一首冷门歌，切片一夜破百万。他们兴奋地私信邀请你们空降专场同台；你们也可以礼貌祝贺，把时间留给自己的新专辑。",
    minMonth: 140,
    minReleasedAlbums: 2,
    once: true,
    weight: 1.5,
    choices: [
      {
        idSuffix: "guest-on-stage",
        label: "自掏差旅空降同台，把旧歌递给下一代",
        hint: "花钱跑行程换取跨代破圈、人脉与薪火相传口碑，但可能被酸“蹭新人热度”。",
        outcomes: [
          [
            "positive",
            2,
            "两代人在同一段副歌里撞了肩",
            "台下全是新面孔，散场后你们的老专辑播放量集体回暖，连往日舆论阴霾都被一扫而光。",
            [
              { type: "funds", amount: -3_000 },
              {
                type: "basePopularity",
                amount: 4,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 8,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "薪火相传",
                target: "all",
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "舆论风波",
                target: "leader",
              },
            ],
          ],
          [
            "negative",
            1,
            "奔波一场还遭黑粉酸“蹭流量”",
            "自掏的机酒费没少花，网上偏偏冒出几条阴阳怪气的剪辑，搞得人精疲力竭。",
            [
              { type: "funds", amount: -3_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "leader",
                stat: "heat",
                amount: -1,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "focus-own-album",
        label: "线上大方祝贺，专心打磨自己的新作品",
        hint: "不花钱不折腾，把感动转化成自身创作燃料，但会错失触达年轻群体的良机。",
        outcomes: [
          [
            "positive",
            2,
            "被年轻人的冲劲重新点燃创作欲",
            "关在排练室里听完翻唱，你们像被激将了一样一口气写出三段全新编曲。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 4,
              },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "一段得体的隔空致意",
            "双方在线上互相转发了链接，你们按部就班继续排练。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "热度全部留在了翻唱者身上",
            "等热潮过去，年轻听众甚至以为那是新乐队的原创，你们错过了最佳认领窗口。",
            [
              {
                type: "basePopularity",
                amount: -1,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -3,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "mature-studio-upgrade-bet",
    pool: "equipment",
    title: "老录音师转让的复古模拟台",
    text: "一位退休老录音师准备关棚，愿把一套保养极佳的复古模拟调音台与话放折价转给你们。这笔重资产投入能让声音彻底脱胎换骨，也会直接抽走一大截现金流。",
    minMonth: 150,
    once: true,
    weight: 1.5,
    choices: [
      {
        idSuffix: "buy-analog-console",
        label: "咬牙掏重金接手模拟台，武装自家排练棚",
        hint: "高额资金豪赌，成功则专业、创作与专辑灵感全面暴涨，失手则维护拖垮现金流。",
        outcomes: [
          [
            "positive",
            2,
            "模拟温润声场成了你们的独家招牌",
            "通电试音那刻全员起了一身鸡皮疙瘩，这笔巨款买下了未来十年的声音底气。",
            [
              { type: "funds", amount: -18_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 5,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "职业舞台流程",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "老元件连环报错，维修费雪上加霜",
            "巨款刚付完就撞上电源老化与布线返工，账面骤紧让队内埋怨不断。",
            [
              { type: "funds", amount: -18_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "stay-liquid-rent",
        label: "守住现金流底牌，顺手帮老师牵线买家",
        hint: "稳健赚人情、保资金与状态，但负责音色的队友会遗憾错失梦中情机。",
        outcomes: [
          [
            "positive",
            2,
            "牵线成交拿到感谢费与免费棚时",
            "你们把机器介绍给了熟识的大棚，既保住流动资金又收获满满人脉与体面回礼。",
            [
              { type: "funds", amount: 4_000 },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 6,
              },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "neutral",
            1,
            "喝了顿告别酒，稳稳握紧现金",
            "没有冲动背上重资产，乐队的月度周转依然从容。",
            [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 3,
              },
            ],
          ],
          [
            "negative",
            1,
            "眼看梦中情机落入商业棚手里",
            "后来听说新东家只拿它拍网红打卡照，队里最痴迷音色的队友失落了一整周。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: -1,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "mature-member-burnout-talk",
    pool: "member",
    title: "十年老友的深夜倦怠长谈",
    text: "庆功宴散场后，陪你走了十多年的老队友独自坐在路沿，低声说最近一背起琴就觉得心被掏空了。主动减档休整会掉热度赔违约，立个更野的巡演目标又像在豪赌肾上腺素。",
    minMonth: 162,
    once: true,
    weight: 1.6,
    choices: [
      {
        idSuffix: "rest-and-heal",
        label: "果断减档休整，把喘息还给五个人",
        hint: "主动承受人气下滑与推演损失，彻底疗愈倦怠与队内积怨。",
        outcomes: [
          [
            "positive",
            2,
            "停下来一个月，找回了十年最初的笑声",
            "外界声音小了些，但五个老友彻底放空充饱电，所有积攒的裂痕都在海风里化开了。",
            [
              {
                type: "basePopularity",
                amount: -2,
              },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 3,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: -3,
              },
              {
                type: "storyTag",
                operation: "remove",
                tag: "创作分歧",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "安静放空，稳住了底盘",
            "掉了一点热度，好在大家终于能睡几个不用设闹钟的整觉。",
            [
              {
                type: "basePopularity",
                amount: -2,
              },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "推掉拼盘赔了一笔违约成本",
            "休整期间经济压力回头敲门，虽然缓了口气，公账却实打实挨了一刀。",
            [
              { type: "funds", amount: -4_000 },
              {
                type: "basePopularity",
                amount: -3,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "ignite-new-tour-goal",
        label: "定下更有野心的新巡演主题重燃斗志",
        hint: "不掉势头地向前冲刺，赌一次热血自救，失手则会把老友彻底推向崩盘。",
        outcomes: [
          [
            "positive",
            2,
            "新舞台蓝图重新点亮了他的眼睛",
            "说到从未去过的几座城市，老友掐灭烟头笑出声来，全队斗志瞬间昂扬。",
            [
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 2,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "鸡血打在疲惫上，倦怠彻底爆发",
            "强行往前冲让那名老友彻底沉默，归属感与体力双双跌至谷底。",
            [
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -3,
              },
              {
                type: "status",
                target: "randomBandmate",
                direction: "worsen",
                steps: 2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 3,
              },
            ],
          ],
        ],
      },
    ],
  },

  // ===== 后期生涯 (Years 16–20, months 181–240) =====
  {
    id: "late-career-body-and-tour",
    pool: "life",
    title: "四十岁前夜的体力账单",
    text: "乐队走到第十六个年头，护腰、耳鸣与连夜高铁成了巡演后台的常态。秋季还有六城排期，医生劝你们砍掉一半，经纪人则盯着满座票房不忍放手。",
    minMonth: 186,
    once: true,
    weight: 1.6,
    choices: [
      {
        idSuffix: "trim-to-boutique",
        label: "缩减巡演场次，改成高质量精选专场",
        hint: "承担退票沟通与少赚票房的成本，换取全员长久健康与更稳的晚年演奏力。",
        outcomes: [
          [
            "positive",
            2,
            "不再靠止痛贴上台后，声音反而更厚了",
            "退掉外地站虽花了一笔善后费，但精选专场从容饱满，大家明白这样才能唱满二十年。",
            [
              { type: "funds", amount: -6_000 },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
            ],
          ],
          [
            "neutral",
            1,
            "退票沟通平稳，钱包紧了点",
            "大部分乐迷体谅年龄与身体，你们换回了一段轻松节奏。",
            [
              { type: "funds", amount: -5_000 },
              {
                type: "status",
                target: "all",
                direction: "improve",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "取消外地站引发退票差旅风波",
            "已订好机酒的跨城乐迷情绪激动，你们不得不加倍补偿并承受一波掉粉。",
            [
              { type: "funds", amount: -8_000 },
              {
                type: "basePopularity",
                amount: -2,
                countsAsPublicActivity: true,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "push-full-six-cities",
        label: "咬牙演完收官六城，不辜负每张门票",
        hint: "拿下丰厚票房与铁血口碑，但全员身体与队内耐心都要付出惨重代价。",
        outcomes: [
          [
            "positive",
            2,
            "六城全勤，老伙计们依然能打",
            "丰厚票房入账、台下热泪盈眶，五个人互相搀着走出后台时笑得像二十岁，代价是全身散架。",
            [
              { type: "funds", amount: 16_000 },
              {
                type: "basePopularity",
                amount: 4,
                countsAsPublicActivity: true,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 4,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "最后两站全员嗓子与手腕同时报警",
            "硬撑着演完拿了部分尾款，可高强度透支把后台情绪磨到了爆发边缘。",
            [
              { type: "funds", amount: 8_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 2,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "late-career-era-shift",
    pool: "publicOpinion",
    title: "听歌习惯彻底改写的那一年",
    text: "算法短音频、空间视觉切片与 AI 混音成了时代主流，愿意完整听完四十分钟专辑的人越来越少。砸预算拥抱新媒介实验，还是死守完整唱片的聆听仪式感？",
    minMonth: 192,
    once: true,
    weight: 1.6,
    choices: [
      {
        idSuffix: "embrace-new-media",
        label: "砸预算投入新媒介与跨界视觉实验",
        hint: "花钱搏一次跨时代破圈涨粉，但可能招致老乐迷反感。",
        outcomes: [
          [
            "positive",
            2,
            "老乐队玩出了最前沿的视听现场",
            "大笔制作费换来了惊艳的交互视觉切片，新世代听众惊叹你们依然走在最前面。",
            [
              { type: "funds", amount: -5_000 },
              {
                type: "basePopularity",
                amount: 5,
                countsAsPublicActivity: true,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "heat",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 6,
              },
            ],
          ],
          [
            "negative",
            1,
            "水土不服，两边都不讨好",
            "花钱折腾出的新形式显得生硬刻意，老粉惋惜、新粉无感，还惹来一阵争议。",
            [
              { type: "funds", amount: -5_000 },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "舆论风波",
                target: "leader",
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "guard-album-ritual",
        label: "守住完整专辑与实体唱片的聆听仪式",
        hint: "放弃算法快车，把全部心血押给时间与经典口碑，但曝光会自然收窄。",
        outcomes: [
          [
            "positive",
            2,
            "越喧嚣的时代，完整作品越像灯塔",
            "不追风口的定力让乐队写出极具厚度的后期乐章，媒体称你们守住了唱片的尊严。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "独立口碑",
                target: "all",
              },
            ],
          ],
          [
            "neutral",
            1,
            "小而笃定的听众始终在场",
            "算法不推也没关系，懂完整专辑的那群人依然会按下第一首的播放键。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "professional",
                amount: 1,
              },
            ],
          ],
          [
            "negative",
            1,
            "在推荐池里彻底沉了底",
            "新听众增长近乎停滞，偶尔也会怀疑是不是已经被这个时代甩在了身后。",
            [
              {
                type: "basePopularity",
                amount: -2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "heat",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
  {
    id: "late-career-mentor-offer",
    pool: "industry",
    title: "音乐学院与青训营的客座邀约",
    text: "凭着清白口碑与多年代表作，一所音乐学院和独立乐队青训营联合聘请你们担任客座导师。接下讲席体面高薪涨人脉，婉拒则能把最后几年全留给乐队终章作品。",
    minMonth: 198,
    minReleasedAlbums: 2,
    excludesTags: ["舆论风波"],
    once: true,
    weight: 1.6,
    choices: [
      {
        idSuffix: "accept-mentor",
        label: "接下客座导师，把二十年经验传下去",
        hint: "赚取丰厚讲课费、行业人脉与薪火相传口碑，但备课授课会严重占用创作精力。",
        outcomes: [
          [
            "positive",
            2,
            "讲台下的眼睛像极了二十年前的你们",
            "丰厚课酬与人脉一并落袋，一批年轻乐队把你们的排练方法带回了各自地下室，只是备课耗掉不少体力。",
            [
              { type: "funds", amount: 10_000 },
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 10,
              },
              {
                type: "basePopularity",
                amount: 3,
                countsAsPublicActivity: true,
              },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "薪火相传",
                target: "all",
              },
            ],
          ],
          [
            "negative",
            1,
            "讲义和点评掏空了自身的创作情绪",
            "虽然赚了一笔课酬，天天分析别人作品反而让你们自己写不出新歌、全员疲惫。",
            [
              { type: "funds", amount: 5_000 },
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: -2,
              },
            ],
          ],
        ],
      },
      {
        idSuffix: "reserve-final-years",
        label: "婉拒头衔，把最后几年全留给乐队作品",
        hint: "放弃体面退路与高薪人脉，孤注一掷冲刺终章专辑与现场。",
        outcomes: [
          [
            "positive",
            2,
            "关上门，写给自己的最后一章",
            "婉拒光环后五个人反而像刚毕业时一样纯粹，创作力与舞台锋芒迎来晚年爆发。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "performance",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 4,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
            ],
          ],
          [
            "neutral",
            1,
            "客气婉拒，回到排练室",
            "学院表示大门随时敞开，你们安安静静地继续准备下一场演出。",
            [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 2,
              },
            ],
          ],
          [
            "negative",
            1,
            "少了条体面退路，现实焦虑抬头",
            "推掉学院资源让行业联系降温，也有队友暗暗担心二十年后的生计。",
            [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: -4,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
            ],
          ],
        ],
      },
    ],
  },
] as const satisfies readonly TradeoffEventSeed[];

const SPECIAL_STORY_EVENTS = [
  {
    id: "special-farewell-encore-proposal",
    pool: "performance",
    title: "巅峰之夜的谢幕提议",
    text: "万人场馆的余音还未散尽，一位拍过无数摇滚经典的纪录片导演走进后台。他提议用一场全球同步放映的告别巡演，把你们最耀眼、毫无磨损的此刻定格为传奇：“最懂分寸的乐队，会在最亮的那一秒亲手拉下帷幕。”",
    minMonth: 144,
    minPopularity: 75,
    minVenueLevel: 4,
    once: true,
    weight: 2.2,
    choices: [
      {
        id: "special-farewell-encore-proposal-accept",
        label: "接受提议，在巅峰之夜画下传奇句点",
        hint: "【特殊结局】立即以“巅峰谢幕”结束本次乐队生涯，将荣光定格在最高点。",
        outcomes: [
          {
            id: "special-farewell-encore-proposal-ending",
            weight: 1,
            tone: "positive",
            title: "灯海未暗，传奇定格",
            text: "最后一声返场延音落下，五个人同时放下乐器向台下鞠躬。镜头留住了万人合唱的泪光，也把这支乐队永远封存在最滚烫的年代。",
            effects: [
              {
                type: "triggerSpecialEnding",
                title: "巅峰谢幕",
                summary:
                  "在人气与舞台都抵达最高峰的夜晚，五个人选择主动拉下帷幕。告别巡演纪录片成为一代乐迷反复重温的坐标，他们没有被时间磨损，而是把最滚烫的一次返场永远留在了时代记忆里。",
              },
            ],
          },
        ],
      },
      {
        id: "special-farewell-encore-proposal-decline",
        label: "婉拒谢幕，把琴继续背到第二十年",
        hint: "不结束生涯，带着燃起的团魂继续长跑，也要直面后半程更沉重的现实消耗。",
        outcomes: [
          {
            id: "special-farewell-encore-proposal-stay-strong",
            weight: 2,
            tone: "positive",
            title: "传奇不该停在半山腰",
            text: "你们笑着对导演说“我们还有没写完的歌”，拒绝被供进博物馆的决定反而让五个人爆发出惊人凝聚力。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "temporaryTeamBonus",
                amount: 4,
              },
              {
                type: "basePopularity",
                amount: 2,
                countsAsPublicActivity: true,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "拒绝谢幕",
                target: "all",
              },
            ],
          },
          {
            id: "special-farewell-encore-proposal-half-film",
            weight: 1,
            tone: "neutral",
            title: "未完待续的半部纪录片",
            text: "导演遗憾撤机，你们把乐器重新装进航空箱，奔赴下一座普通的城市。",
            effects: [
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 1,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "拒绝谢幕",
                target: "all",
              },
            ],
          },
          {
            id: "special-farewell-encore-proposal-heavy-road",
            weight: 1,
            tone: "negative",
            title: "推掉体面退场后的长跑重压",
            text: "放弃天价纪录片合同后，现实的巡演奔波和体力疲劳很快卷土重来。",
            effects: [
              {
                type: "status",
                target: "all",
                direction: "worsen",
                steps: 1,
              },
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "拒绝谢幕",
                target: "all",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "special-indie-label-founding",
    pool: "industry",
    title: "把排练室变成独立厂牌",
    text: "多年发行代表作积累下的版权口碑、录音棚盟友与行业人脉终于汇成了一个更大的契机：几家信任你们的独立伙伴提议共同出资，请你们以主理人身份创立一家独立音乐厂牌，从台上走向幕后，替下一代乐队撑起舞台。",
    minMonth: 156,
    minReleasedAlbums: 3,
    once: true,
    weight: 2.2,
    choices: [
      {
        id: "special-indie-label-founding-accept",
        label: "签下厂牌章程，转型独立厂牌主理人",
        hint: "【特殊结局】立即以“独立厂牌主理人”结束本次乐队生涯，把排练室的火种做成厂牌。",
        outcomes: [
          {
            id: "special-indie-label-founding-ending",
            weight: 1,
            tone: "positive",
            title: "从五个人到一整代声音",
            text: "旧排练室门口挂上了崭新的厂牌铜牌。你们自己的巡演告一段落，而你们签下的第一批年轻乐队，正在同一盏钨丝灯下调试音箱。",
            effects: [
              {
                type: "triggerSpecialEnding",
                title: "独立厂牌主理人",
                summary:
                  "凭借多年代表作积累的口碑与人脉，五个人把最初的地下排练室扩建成了独立音乐厂牌。他们从台上走向幕后，用自己的版税与经验托举起一代又一代年轻乐队，让独立的声音以另一种方式永远回响。",
              },
            ],
          },
        ],
      },
      {
        id: "special-indie-label-founding-decline",
        label: "先不做老板，把最后几年留给台上的乐队",
        hint: "不结束生涯，把合作意向转化为丰厚行业人脉与创作火力，但会错过现成的转型退路。",
        outcomes: [
          {
            id: "special-indie-label-founding-stay-band",
            weight: 2,
            tone: "positive",
            title: "先把属于五个人的唱片写完",
            text: "合作方对你们的纯粹肃然起敬，虽未成立厂牌，却把最顶级的发行与录音资源全部向你们敞开。",
            effects: [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 12,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "belonging",
                amount: 2,
              },
              {
                type: "bandModifier",
                field: "albumInspirationBonus",
                amount: 3,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "守住排练室",
                target: "all",
              },
            ],
          },
          {
            id: "special-indie-label-founding-postpone",
            weight: 1,
            tone: "neutral",
            title: "把厂牌蓝图留到二十年以后",
            text: "大家约定先走完这二十年再谈幕后，这轮深谈为乐队拓展了不少靠谱盟友。",
            effects: [
              {
                type: "bandModifier",
                field: "socialContacts",
                amount: 6,
              },
              {
                type: "memberStat",
                target: "all",
                stat: "creation",
                amount: 1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "守住排练室",
                target: "all",
              },
            ],
          },
          {
            id: "special-indie-label-founding-missed-equity",
            weight: 1,
            tone: "negative",
            title: "推掉股权后泛起一丝现实不安",
            text: "看着这么稳妥的长期退路从手边划过，队内有人忍不住开始忧虑未来。",
            effects: [
              {
                type: "bandModifier",
                field: "conflictPenalty",
                amount: 2,
              },
              {
                type: "memberStat",
                target: "randomBandmate",
                stat: "belonging",
                amount: -1,
              },
              {
                type: "storyTag",
                operation: "add",
                tag: "守住排练室",
                target: "all",
              },
            ],
          },
        ],
      },
    ],
  },
] as const satisfies readonly EventContent[];

export { ERA_REALISM_EVENTS };

type EraEvent = (typeof ERA_REALISM_EVENTS)[number];
type EraEffect = EraEvent["choices"][number]["outcomes"][number]["effects"][number];

// 保留时代事件的独立数据格式，只在装入现有事件目录时转换结算单位。
function toCatalogEffect(effect: EraEffect): EventEffect {
  switch (effect.type) {
    case "funds":
    case "storyTag":
      return effect;
    case "bond":
      return {
        type: "memberStat",
        target: effect.target,
        stat: "belonging",
        amount: effect.amount,
      };
    case "dropInspiration":
      return {
        type: "bandModifier",
        field: "albumInspirationBonus",
        amount: { common: 1, rare: 2, epic: 3 }[effect.rarity],
      };
    case "coreStat": {
      const { stat, amount } = effect;
      switch (stat) {
        case "creativity":
        case "musicianship":
          return {
            type: "memberStat",
            target: "all",
            stat: stat === "creativity" ? "creation" : "professional",
            amount,
          };
        case "popularity":
          return { type: "basePopularity", amount, countsAsPublicActivity: true };
        case "socialContacts":
          return { type: "bandModifier", field: "socialContacts", amount };
        case "energy":
          return {
            type: "status",
            target: "all",
            direction: amount > 0 ? "improve" : "worsen",
            steps: Math.abs(amount) > 10 ? 2 : 1,
          };
      }
    }
  }
}

function toCatalogEvent(event: EraEvent): EventContent {
  return {
    ...event,
    choices: event.choices.map((choice) => ({
      ...choice,
      outcomes: choice.outcomes.map((outcome) => ({
        ...outcome,
        effects: outcome.effects.map(toCatalogEffect),
      })),
    })),
  };
}

export const EVENTS = [
  ...BASE_EVENTS,
  ...EVENT_SEEDS.map(createTradeoffEvent),
  ...EVENT_CHAINS,
  ...MID_LATE_CAREER_SEEDS.map(createTradeoffEvent),
  ...SPECIAL_STORY_EVENTS,
  ...ERA_REALISM_EVENTS.map(toCatalogEvent),
] as const satisfies readonly EventContent[];
