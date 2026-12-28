import {
  ChatCircleDotsIcon,
  CrownSimpleIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
  SparkleIcon,
  VinylRecordIcon,
  WaveformIcon,
} from "@phosphor-icons/react";
import { playSound } from "../../audio/soundEngine";
import { ArtworkImage, PortraitPlaceholder, StatusBadge } from "../../components";
import {
  ERA_ARTWORK,
  OPENING_ARTWORK,
  VENUE_ARTWORK,
} from "../../data/artwork";
import { CAREER_VENUE_LEVELS } from "../../data/career";
import { GENRES } from "../../data/genres";
import {
  calculateBandChemistry,
  operatingCostForRankLevel,
  selectAbsoluteMonth,
  selectBandRank,
  selectCurrentEra,
  type GameState,
  type Member,
  type MusicEraId,
  type VenueLevel,
} from "../../domain";
import {
  ALBUM_DIRECTION_LABELS,
  formatCurrency,
  GROUP_CHAT_CATEGORY_LABELS,
  MOOD_LABELS,
  moodTone,
  resolveMemberPortraitArtwork,
  resolveMemberPortraitResource,
  ROLE_SHORT_LABELS,
  WORK_KIND_LABELS,
} from "./workstationHelpers";
import "./band-stage-banner.css";

export interface BandStageBannerProps {
  game: GameState;
  onSelectMember?: (memberId: string) => void;
}

export type BannerSpeechSituation =
  | "groupChat"
  | "financialCrisis"
  | "belongingCrisis"
  | "workReady"
  | "recentAward"
  | "recentHit"
  | "lowEnergy"
  | "anniversary"
  | "workProduction"
  | "eraFlavor"
  | "calmRehearsal";

export interface BannerSpeech {
  situation: BannerSpeechSituation;
  situationLabel: string;
  speaker: Member;
  line: string;
}

const VENUE_SHORT_NAMES: Readonly<Record<VenueLevel, string>> = {
  1: "地下排练室 / 小型现场",
  2: "Livehouse",
  3: "中型专场与音乐节",
  4: "大型剧场与体育馆",
  5: "万人巡演主舞台",
};

const GENRE_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  GENRES.map((item) => [item.id, item.label]),
);

const MILESTONE_ANNIVERSARY_YEARS = new Set([5, 10, 15, 19, 20]);

const ERA_FLAVOR_LINES: Readonly<Record<MusicEraId, readonly string[]>> = {
  indieLivehouse: [
    "豆瓣同城那条拼盘活动底下已经有十几个想参加了，今晚把节奏抠严实点，别辜负买票来站一晚上的听众。",
    "地下排练室虽然闷热，但推开 Livehouse 铁门听见第一声反馈时，还是觉得这行当值得拿青春换。",
    "小站试听的播放量又悄悄涨了一截，有陌生人在留言里问咱们什么时候发第一支正式单曲。",
  ],
  shortVideoBoom: [
    "刷短视频发现好多乐队都在剪十五秒副歌钩子，咱们既要借这波流量破圈，也别把自己的根给剪没了。",
    "音综后台和甲方电话越来越密了——热点来得快去得也快，趁手热赶紧把最抓耳的歌推上榜！",
    "最近算法推歌简直玄学，但好旋律永远是硬通货，先把副歌那四小节练到听一遍就忘不掉。",
  ],
  festivalRevival: [
    "各地户外音乐节一轮接一轮官宣，草坪灯海和万人大合唱的时代回来了，现场功底就是最硬的通行证。",
    "夏天黄昏在主舞台试音的风一吹过来，浑身鸡皮疙瘩都起来了——咱们要演就演成全场最燃的压轴！",
    "越来越多老乐迷带着当年的旧周边来现场打卡，真现场的厚度，是任何修音棚都替代不了的。",
  ],
  aiAndLegacy: [
    "最近满大街都是 AI 十秒生成的精致罐头歌，可真正让听众红眼眶的，还是咱们五个真人错半拍也要硬顶上去的呼吸。",
    "二十年长跑来到最后阶段，老专辑的版税还在源源不断回流——趁这股厚重手感，再留一张传世之作吧。",
    "母带棚里数字波形闪得发蓝，老管箱依然发着烫。算法学得会和弦，却学不会咱们一起扛过的这些年。",
  ],
};

function deterministicHash(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function pickDeterministic<T>(items: readonly T[], seed: string): T {
  const index = deterministicHash(seed) % items.length;
  return items[index];
}

function resolveBandmates(game: GameState): Member[] {
  const teammates = game.members.filter((member) => !member.isPlayer);
  return teammates.length > 0 ? teammates : game.members;
}

function findRecentLegendaryShow(game: GameState) {
  const currentMonth = selectAbsoluteMonth(game);
  return [...game.performanceRecords]
    .reverse()
    .find(
      (record) =>
        record.rating === "legendary" &&
        currentMonth - record.month >= 0 &&
        currentMonth - record.month <= 2,
    );
}

function findRecentHitWork(game: GameState) {
  const currentMonth = selectAbsoluteMonth(game);
  return [...game.releasedWorks]
    .reverse()
    .find(
      (work) =>
        work.criticScore >= 8.0 &&
        currentMonth - work.releasedInMonth >= 0 &&
        currentMonth - work.releasedInMonth <= 2,
    );
}

function findRecentAward(game: GameState) {
  if (game.calendar.month > 3) return null;
  const previousYear = game.calendar.year - 1;
  if (previousYear < 1) return null;
  const record = game.band.awardsHistory.find(
    (entry) => entry.year === previousYear && entry.awardWon !== null,
  );
  return record?.awardWon ? record : null;
}

export function selectBannerSpeech(game: GameState): BannerSpeech {
  const bandmates = resolveBandmates(game);
  const seedBase = `${game.band.name}|${game.calendar.completedMonths}|${game.band.genre}|${game.band.rankLevel}|${game.band.currentEraId}`;
  const defaultSpeaker = pickDeterministic(bandmates, `${seedBase}|speaker`);

  // 1. Live group chat message this month takes priority
  if (game.month.groupChatMessage) {
    const chat = game.month.groupChatMessage;
    const speaker =
      game.members.find((member) => member.id === chat.memberId) ??
      defaultSpeaker;
    return {
      situation: "groupChat",
      situationLabel: `群聊 · ${GROUP_CHAT_CATEGORY_LABELS[chat.category]}`,
      speaker,
      line: chat.text,
    };
  }

  // 2. Financial crisis / negative funds
  if (game.financialCrisis.active || game.band.funds < 0) {
    const loyalSpeaker =
      [...bandmates].sort((a, b) => b.bond - a.bond)[0] ?? defaultSpeaker;
    const speaker =
      deterministicHash(`${seedBase}|fin-who`) % 2 === 0
        ? loyalSpeaker
        : defaultSpeaker;
    const lines = [
      "账上见底也没关系，器材一台都不能卖——咱们去接个外快或者跑场小演出，把房租凑出来。",
      "泡面我多买了一箱放在音箱后面。咬牙顶过这两个月，现金流很快就能拉回正数。",
      "最难的时候更不能散架，把歌排稳了，接两单活儿就能重新把账本翻红。",
      "账单我帮你一起盯着。只要排练室的灯还亮着，这支乐队就还有翻盘的底气。",
    ];
    return {
      situation: "financialCrisis",
      situationLabel: "共渡难关",
      speaker,
      line: pickDeterministic(lines, `${seedBase}|financial`),
    };
  }

  // 3. Belonging / bond crisis
  const lowestTeammate = [...bandmates].sort((a, b) => a.bond - b.bond)[0];
  const crisisMember =
    game.belongingCrises.length > 0
      ? (game.members.find((m) => m.id === game.belongingCrises[0].memberId) ??
        lowestTeammate)
      : lowestTeammate && lowestTeammate.bond < 25
        ? lowestTeammate
        : undefined;

  if (game.belongingCrises.length > 0 || crisisMember !== undefined) {
    const speaker = crisisMember ?? defaultSpeaker;
    const lines = [
      "排练结束后先别急着走，咱们去老地方吃顿宵夜吧……有些心里话憋太久，对乐队反而不好。",
      "我不是不想继续弹下去，只是最近总觉得咱们快听不见彼此的声音了。抽空聚一顿好好聊聊行吗？",
      "说实话，我这阵子有点绷不住了。但只要大家还肯把真心摊开讲，我愿意再把步调对齐。",
      "别只盯着行程表和账本了，今晚去喝两杯把话说开吧，咱们很久没像刚组队时那样笑过了。",
    ];
    return {
      situation: "belongingCrisis",
      situationLabel: "深夜长谈",
      speaker,
      line: pickDeterministic(lines, `${seedBase}|belonging`),
    };
  }

  // 4. Active work ready to release (0 AP blind-box!)
  if (
    game.activeWork &&
    game.activeWork.stepsCompleted >= game.activeWork.totalSteps
  ) {
    const work = game.activeWork;
    const kindLabel = WORK_KIND_LABELS[work.kind];
    const leadSpeaker =
      game.members.find((member) => member.id === work.leadWriterMemberId) ??
      defaultSpeaker;
    const lines = [
      `${kindLabel}《${work.workingTitle}》母带彻底过审了！不耗行动点，就等你点发行开盲盒看热评了！`,
      `昨晚又把《${work.workingTitle}》从头到尾听了两遍，最后一轨收尾起了一身鸡皮疙瘩——今晚就上线吧！`,
      `封面样张和分轨都打包好了，${kindLabel}《${work.workingTitle}》随时可以推上台面，看看听众怎么夸！`,
    ];
    return {
      situation: "workReady",
      situationLabel: "0 AP 待发",
      speaker: leadSpeaker,
      line: pickDeterministic(
        lines,
        `${seedBase}|workReady|${work.workingTitle}`,
      ),
    };
  }

  // 5. Recent annual award won
  const recentAward = findRecentAward(game);
  if (recentAward && recentAward.awardWon) {
    const speaker =
      game.members.find(
        (member) => member.id === recentAward.teammateGroupQuote.memberId,
      ) ?? defaultSpeaker;
    return {
      situation: "recentAward",
      situationLabel: "金曲折桂",
      speaker,
      line: `「${recentAward.awardWon.title}」的奖杯摆在排练室音箱顶上越看越带劲——今年咱们继续把野心放大一点！`,
    };
  }

  // 6. Recent hit release or legendary performance
  const recentHit = findRecentHitWork(game);
  const recentLegendary = findRecentLegendaryShow(game);
  if (recentHit) {
    const leadSpeaker =
      game.members.find(
        (member) => member.id === recentHit.leadWriterMemberId,
      ) ?? defaultSpeaker;
    const kindLabel = WORK_KIND_LABELS[recentHit.kind];
    return {
      situation: "recentHit",
      situationLabel: `热评 ${recentHit.criticScore.toFixed(1)}`,
      speaker: leadSpeaker,
      line: `${kindLabel}《${recentHit.title}》评论区还在疯狂盖楼，评分冲到了 ${recentHit.criticScore.toFixed(
        1,
      )}${recentHit.chartPeak ? `（最高 #${recentHit.chartPeak}）` : ""}！趁这波热度别停脚！`,
    };
  }
  if (recentLegendary) {
    return {
      situation: "recentHit",
      situationLabel: "余温未散",
      speaker: defaultSpeaker,
      line: `「${recentLegendary.title}」那晚全场大合唱的回响，我现在摘下耳机都还能听见！手感正烫，赶紧趁热出新歌！`,
    };
  }

  // 7. Low team energy
  if (game.band.energy < 35) {
    const tiredMember =
      bandmates.find((m) => m.mood === "burnt" || m.mood === "strained") ??
      defaultSpeaker;
    const lines = [
      "队长，大家黑眼圈都快掉到效果器上了……全队精力见底了，要不要安排一顿聚餐休整回回血？",
      "刚才合奏连拍子都开始漂了，不是手生，是真太累了。歇一轮或者吃顿好的，回来效率翻倍。",
    ];
    return {
      situation: "lowEnergy",
      situationLabel: "体力告急",
      speaker: tiredMember,
      line: pickDeterministic(lines, `${seedBase}|lowEnergy`),
    };
  }

  // 8. Milestone anniversaries (Year 5 / 10 / 15 / 19-20)
  const year = game.calendar.year;
  if (MILESTONE_ANNIVERSARY_YEARS.has(year)) {
    const veteranSpeaker =
      [...bandmates].sort((a, b) => b.bond - a.bond)[0] ?? defaultSpeaker;
    const milestoneLines: Record<number, readonly string[]> = {
      5: [
        "一转眼竟然第五年了。当年挤在地下室调音箱的样子，总觉得还是上周的事。",
        "五年下来，琴盒上贴满了各城演出通行证，好在回头看时，身边还是你们四个。",
      ],
      10: [
        "十年了啊。一起熬过那么多场大雪和通宵，能把一支乐队守到第十年，本身就像一场奇迹。",
        "翻出十年前第一卷排练室录音带，虽然稚嫩得要命，但那股不服输的劲儿咱们一点没丢。",
      ],
      15: [
        "第十五年，台下开始出现带着旧黑胶来签名的年轻乐迷——原来我们的歌真的陪人长大了。",
        "十五年过去，手上的老茧越来越厚，但只要一倒数四拍，我们还是当年那五个不怕吵的年轻人。",
      ],
      19: [
        "已经第十九年了，离二十周年只差最后一道弯。剩下的每一场排练和演出，我都想认真记下来。",
        "十九年风风雨雨都走过来了，最后这一年别留遗憾，把最想唱的歌都搬上舞台吧。",
      ],
      20: [
        "第二十年了……谢谢你当年没有放开琴颈，也谢谢我们五个人，真的陪彼此走到了这一刻。",
        "二十周年就在眼前。灯光暗下来再亮起的时候，咱们最后再一起数一次四拍吧。",
      ],
    };
    const lines = milestoneLines[year] ?? milestoneLines[10];
    return {
      situation: "anniversary",
      situationLabel: `${year} 周年节点`,
      speaker: veteranSpeaker,
      line: pickDeterministic(lines, `${seedBase}|anniversary|${year}`),
    };
  }

  // 9. Active work in production
  if (game.activeWork) {
    const work = game.activeWork;
    const kindLabel = WORK_KIND_LABELS[work.kind];
    const leadSpeaker =
      game.members.find((member) => member.id === work.leadWriterMemberId) ??
      defaultSpeaker;
    const lines = [
      `${kindLabel}《${work.workingTitle}》推进到 ${work.stepsCompleted}/${work.totalSteps} 步了，把剩下的段落一鼓作气录完吧！`,
      `《${work.workingTitle}》的编曲质感越来越对了，再推进 ${
        work.totalSteps - work.stepsCompleted
      } 步就能直接开盲盒上线！`,
    ];
    return {
      situation: "workProduction",
      situationLabel: `${kindLabel}制作中`,
      speaker: leadSpeaker,
      line: pickDeterministic(
        lines,
        `${seedBase}|workProd|${work.workingTitle}|${work.stepsCompleted}`,
      ),
    };
  }

  // 10. Month 1 opening banter or current Music Era flavor
  if (
    game.calendar.completedMonths === 0 &&
    game.performanceRecords.length === 0
  ) {
    const firstDayLines = [
      `音箱刚预热好，这就是「${game.band.name}」第一次五个人站在一起排练。先捡几条灵感，咱们早点把首支单曲发出去！`,
      "排练房虽然小了点，但混响听着意外地顺耳。先排练攒灵感或者直接立项单曲，让外面听见咱们的声音！",
      "线材都接稳了，节拍器也对好了。队长，给个起手势，看看咱们五个撞在一起会是什么声音。",
    ];
    return {
      situation: "calmRehearsal",
      situationLabel: "初次排练",
      speaker: defaultSpeaker,
      line: pickDeterministic(firstDayLines, `${seedBase}|firstDay`),
    };
  }

  const eraLines = ERA_FLAVOR_LINES[game.band.currentEraId];
  return {
    situation: "eraFlavor",
    situationLabel: selectCurrentEra(game).yearRangeLabel,
    speaker: defaultSpeaker,
    line: pickDeterministic(eraLines, `${seedBase}|eraFlavor`),
  };
}

function bannerHeadline(game: GameState): string {
  if (game.activeWork) {
    const kindLabel = WORK_KIND_LABELS[game.activeWork.kind];
    if (game.activeWork.stepsCompleted >= game.activeWork.totalSteps) {
      return `${kindLabel}《${game.activeWork.workingTitle}》已完工，0 AP 即可发行开盲盒`;
    }
    return `正在打磨${kindLabel}《${game.activeWork.workingTitle}》（${game.activeWork.stepsCompleted}/${game.activeWork.totalSteps} 步）`;
  }
  if (game.financialCrisis.active || game.band.funds < 0) {
    return "资金吃紧，先接活或登台稳住现金流";
  }
  if (game.belongingCrises.length > 0) {
    return "队内羁绊亮起红灯，抽空聚餐聊聊真心话";
  }
  if (game.band.energy < 35) {
    return "全队精力偏低，适时聚餐休整能让发挥更稳";
  }
  if (game.releasedWorks.length === 0) {
    return "排练室灯光亮起，抓紧灵感发出第一支单曲吧";
  }
  const rank = selectBandRank(game);
  if (rank.level >= 6) {
    return "已登顶「时代传奇」，继续用新作与现场写下二十年篇章";
  }
  return `${rank.title}阶段稳步向前，迎着时代浪潮冲击更高咖位`;
}

export function BandStageBanner({
  game,
  onSelectMember,
}: BandStageBannerProps) {
  const isFirstRehearsal =
    game.calendar.completedMonths === 0 &&
    game.performanceRecords.length === 0 &&
    game.band.unlockedVenueLevel === 1;

  const backdropArtwork = isFirstRehearsal
    ? OPENING_ARTWORK.firstRehearsal
    : VENUE_ARTWORK[game.band.unlockedVenueLevel];

  const currentEra = selectCurrentEra(game);
  const eraArtwork = ERA_ARTWORK[game.band.currentEraId];
  const bandRank = selectBandRank(game);
  const operatingTier = operatingCostForRankLevel(game.band.rankLevel);
  const chemistryTraits = calculateBandChemistry(game.members);
  const speech = selectBannerSpeech(game);
  const activeRoyaltyStreams = game.releasedWorks.filter(
    (work) => work.royaltyMonthsRemaining > 0,
  ).length;
  const genreInfo = GENRES.find((item) => item.id === game.band.genre);
  const venueInfo = CAREER_VENUE_LEVELS.find(
    (item) => item.level === game.band.unlockedVenueLevel,
  );
  const hotGenreNames = currentEra.hotGenres
    .map((id) => GENRE_LABELS[id] ?? id)
    .join(" / ");
  const hotDirectionLabel = ALBUM_DIRECTION_LABELS[currentEra.hotDirection];

  const venueTierBadgeLabel = isFirstRehearsal
    ? "1 级 · 初次排练室"
    : `${game.band.unlockedVenueLevel} 级 · ${VENUE_SHORT_NAMES[game.band.unlockedVenueLevel]}`;

  return (
    <section
      className="stage-banner"
      data-genre={game.band.genre}
      data-era={game.band.currentEraId}
      data-venue-level={game.band.unlockedVenueLevel}
      data-scene-mode={isFirstRehearsal ? "rehearsal" : "stage"}
      aria-label={`${game.band.name}排练室与舞台场景窗`}
    >
      <ArtworkImage
        artwork={backdropArtwork}
        className="stage-banner__backdrop"
        decorative
        eager
      />
      <div className="stage-banner__lighting" aria-hidden="true" />
      <div className="stage-banner__grain" aria-hidden="true" />

      <div className="stage-banner__content">
        <header className="stage-banner__header">
          <div className="stage-banner__title-group">
            <div className="stage-banner__badges">
              <span className="stage-banner__kicker">
                {isFirstRehearsal ? "FIRST REHEARSAL" : "BACKSTAGE LIVE WINDOW"}
              </span>
              <StatusBadge
                tone="warning"
                icon={
                  <CrownSimpleIcon
                    size={12}
                    weight="fill"
                    aria-hidden="true"
                  />
                }
                className="stage-banner__badge"
              >
                {bandRank.level}/6 {bandRank.title}
              </StatusBadge>
              <span title={venueInfo?.name}>
                <StatusBadge
                  tone="neutral"
                  icon={
                    <MicrophoneStageIcon
                      size={12}
                      weight="bold"
                      aria-hidden="true"
                    />
                  }
                  className="stage-banner__badge stage-banner__venue-badge"
                >
                  {venueTierBadgeLabel}
                </StatusBadge>
              </span>
              {genreInfo && (
                <span className="stage-banner__genre-tag">
                  {genreInfo.englishLabel}
                </span>
              )}
            </div>

            <h2 className="stage-banner__headline">{bannerHeadline(game)}</h2>
          </div>

          <div
            className="stage-banner__chemistry"
            aria-label="乐队化学反应"
          >
            {chemistryTraits.length > 0 ? (
              chemistryTraits.map((trait) => (
                <span
                  key={trait.id}
                  className="stage-banner__chemistry-pill"
                  title={trait.description}
                >
                  <SparkleIcon size={13} weight="fill" aria-hidden="true" />
                  <span>{trait.name}</span>
                </span>
              ))
            ) : (
              <span
                className="stage-banner__chemistry-pill stage-banner__chemistry-pill--quiet"
                title="五人阵容仍在磨合，持续排练与同台演出会让默契逐渐浮现。"
              >
                <MusicNotesIcon size={13} weight="bold" aria-hidden="true" />
                <span>默契磨合中</span>
              </span>
            )}
          </div>
        </header>

        {/* Sleek Current Music Era Wave Strip */}
        <div
          className="stage-banner__era-wave"
          data-era={currentEra.id}
          aria-label="当前音乐时代浪潮"
        >
          <ArtworkImage
            artwork={eraArtwork}
            className="stage-banner__era-art"
            decorative
          />
          <div className="stage-banner__era-body">
            <div className="stage-banner__era-top">
              <span className="stage-banner__era-order">
                <WaveformIcon size={13} weight="bold" aria-hidden="true" />
                <span>
                  ERA {currentEra.order}/4 · {currentEra.yearRangeLabel}
                </span>
              </span>
              <strong className="stage-banner__era-title">
                {currentEra.title}
              </strong>
              <span className="stage-banner__era-hot">
                风口：{hotGenreNames} · {hotDirectionLabel}
              </span>
            </div>
            <p className="stage-banner__era-subtitle">
              {currentEra.subtitle} — {currentEra.trendSummary}
            </p>
          </div>
        </div>

        <div
          className="stage-banner__roster"
          role="list"
          aria-label="乐队五人阵容场景"
        >
          {game.members.map((member) => {
            const artwork = resolveMemberPortraitArtwork(
              member,
              "(max-width: 720px) 18vw, 84px",
            );
            const resource = resolveMemberPortraitResource(member);
            const isSpeaking = member.id === speech.speaker.id;
            const roleLabel = ROLE_SHORT_LABELS[member.role];
            const moodLabel = MOOD_LABELS[member.mood];

            const innerContent = (
              <>
                <span
                  className="stage-banner__avatar-aura"
                  data-mood={member.mood}
                  data-speaking={isSpeaking}
                >
                  <PortraitPlaceholder
                    name={member.name}
                    size="md"
                    src={artwork?.src}
                    srcSet={artwork?.srcSet}
                    sizes={artwork?.sizes}
                    objectPosition={artwork?.focalPoint}
                    alt={artwork?.alt ?? resource?.alt ?? member.name}
                    fallback={resource?.placeholder}
                    statusTone={moodTone(member.mood)}
                    statusLabel={moodLabel}
                    className="stage-banner__portrait"
                  />
                  {isSpeaking && (
                    <span
                      className="stage-banner__speaking-pip"
                      aria-hidden="true"
                      title={`${member.name}正在说话`}
                    >
                      <ChatCircleDotsIcon size={11} weight="fill" />
                    </span>
                  )}
                </span>
                <span className="stage-banner__member-meta">
                  <strong className="stage-banner__member-name">
                    {member.name}
                  </strong>
                  <span className="stage-banner__member-role">{roleLabel}</span>
                </span>
              </>
            );

            if (onSelectMember) {
              return (
                <div
                  key={member.id}
                  role="listitem"
                  className="stage-banner__member-slot"
                >
                  <button
                    type="button"
                    className="stage-banner__member-card stage-banner__member-card--interactive"
                    data-mood={member.mood}
                    data-speaking={isSpeaking}
                    onClick={() => {
                      playSound("uiClick");
                      onSelectMember(member.id);
                    }}
                    aria-label={`查看成员 ${member.name}（${roleLabel}），心态${moodLabel}`}
                  >
                    {innerContent}
                  </button>
                </div>
              );
            }

            return (
              <div
                key={member.id}
                role="listitem"
                className="stage-banner__member-slot"
              >
                <div
                  className="stage-banner__member-card"
                  data-mood={member.mood}
                  data-speaking={isSpeaking}
                >
                  {innerContent}
                </div>
              </div>
            );
          })}
        </div>

        <figure
          className="stage-banner__speech"
          data-situation={speech.situation}
          aria-label="队友现场对白"
        >
          <div className="stage-banner__speech-speaker">
            <ChatCircleDotsIcon size={16} weight="duotone" aria-hidden="true" />
            <strong>{speech.speaker.name}</strong>
            <span className="stage-banner__speech-role">
              {ROLE_SHORT_LABELS[speech.speaker.role]}
            </span>
            <span className="stage-banner__speech-tag">
              {speech.situationLabel}
            </span>
          </div>
          <blockquote className="stage-banner__speech-line">
            “{speech.line}”
          </blockquote>
        </figure>

        <dl className="stage-banner__ledger" aria-label="乐队本月关键账目与活跃状态">
          <div className="stage-banner__ledger-item">
            <dt>本月公开活动</dt>
            <dd data-tone={game.month.hadPublicActivity ? "positive" : "muted"}>
              {game.month.hadPublicActivity ? "已完成" : "尚未完成"}
            </dd>
          </div>
          <div className="stage-banner__ledger-item">
            <dt>未演出间隔</dt>
            <dd
              className="bb-mono-number"
              data-tone={
                game.band.monthsSinceLastShow >= 2 ? "warning" : "normal"
              }
            >
              {game.band.monthsSinceLastShow} 个月
            </dd>
          </div>
          <div
            className="stage-banner__ledger-item"
            title={`当前咖位维护档位：${operatingTier.label}`}
          >
            <dt>月末运营费</dt>
            <dd className="bb-mono-number">
              <span>{formatCurrency(operatingTier.cost)}</span>
              <small>{operatingTier.label}</small>
            </dd>
          </div>
          <div className="stage-banner__ledger-item">
            <dt>流媒体版税</dt>
            <dd
              className="bb-mono-number"
              data-tone={activeRoyaltyStreams > 0 ? "accent" : "muted"}
            >
              <VinylRecordIcon size={13} weight="duotone" aria-hidden="true" />
              <span>{activeRoyaltyStreams} 部在收</span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
