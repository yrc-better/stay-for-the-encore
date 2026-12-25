import {
  ChatCircleDotsIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
  SparkleIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react";
import { ArtworkImage, PortraitPlaceholder, StatusBadge } from "../../components";
import {
  LEGACY_PORTRAITS,
  OPENING_ARTWORK,
  portraitArtwork,
  VENUE_ARTWORK,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import { CAREER_VENUE_LEVELS } from "../../data/career";
import { GENRES } from "../../data/genres";
import type { PortraitResource } from "../../data/types";
import {
  calculateBandChemistry,
  operatingCostForVenueLevel,
  selectAbsoluteMonth,
  STYLE_MODIFIERS,
  type GameState,
  type Member,
  type VenueLevel,
} from "../../domain";
import { playSound } from "../../audio/soundEngine";
import {
  formatCurrency,
  getCareerStage,
  ROLE_SHORT_LABELS,
  STATUS_LABELS,
  statusTone,
} from "./workstationHelpers";
import "./band-stage-banner.css";

export interface BandStageBannerProps {
  game: GameState;
  onSelectMember?: (memberId: string) => void;
}

export type BannerSpeechSituation =
  | "financialCrisis"
  | "belongingCrisis"
  | "albumReady"
  | "recentLegendary"
  | "anniversary"
  | "albumProduction"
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

const MILESTONE_ANNIVERSARY_YEARS = new Set([5, 10, 15, 19, 20]);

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

function resolveMemberPortraitResource(
  member: Member,
): PortraitResource | undefined {
  return member.isPlayer
    ? PLAYER_AVATARS.find((avatar) => avatar.id === member.avatarId)?.portrait
    : CANDIDATES.find(
        (candidate) =>
          candidate.id === member.avatarId || candidate.id === member.id,
      )?.portrait;
}

function resolveMemberBannerArtwork(
  member: Member,
): ArtworkResource | undefined {
  const resource = resolveMemberPortraitResource(member);
  if (resource?.available) {
    return portraitArtwork(resource, "(max-width: 720px) 18vw, 84px");
  }
  const legacyId = member.avatarId || member.id;
  return Object.hasOwn(LEGACY_PORTRAITS, legacyId)
    ? LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS]
    : undefined;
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

export function selectBannerSpeech(game: GameState): BannerSpeech {
  const bandmates = resolveBandmates(game);
  const seedBase = `${game.band.name}|${game.calendar.completedMonths}|${game.band.genre}|${game.band.unlockedVenueLevel}`;
  const defaultSpeaker = pickDeterministic(bandmates, `${seedBase}|speaker`);

  // 1. Financial crisis / negative funds
  if (game.financialCrisis.active || game.band.funds < 0) {
    const loyalSpeaker =
      [...bandmates].sort((a, b) => b.stats.belonging - a.stats.belonging)[0] ??
      defaultSpeaker;
    const speaker =
      deterministicHash(`${seedBase}|fin-who`) % 2 === 0
        ? loyalSpeaker
        : defaultSpeaker;
    const lines = [
      "账上见底也没关系，器材一台都不能卖——我去多接两晚代课，排练房的房租咱们凑出来。",
      "泡面我多买了一箱放在音箱后面。咬牙顶过这两个月，等下场演出把欠款一点点挣回来。",
      "最难的时候更不能散架，把歌排稳了，咱们接几场小活也能把现金流拉回正数。",
      "账单我帮你一起盯着。只要排练室的灯还亮着，这支乐队就还有翻盘的底气。",
    ];
    return {
      situation: "financialCrisis",
      situationLabel: "共渡难关",
      speaker,
      line: pickDeterministic(lines, `${seedBase}|financial`),
    };
  }

  // 2. Belonging crisis
  const lowestTeammate = [...bandmates].sort(
    (a, b) => a.stats.belonging - b.stats.belonging,
  )[0];
  const crisisMember =
    game.belongingCrises.length > 0
      ? game.members.find((m) => m.id === game.belongingCrises[0].memberId) ??
        lowestTeammate
      : lowestTeammate && lowestTeammate.stats.belonging < 25
        ? lowestTeammate
        : undefined;

  if (game.belongingCrises.length > 0 || crisisMember !== undefined) {
    const speaker = crisisMember ?? defaultSpeaker;
    const lines = [
      "排练结束后先别急着走，咱们在楼下坐会儿吧……有些心里话憋太久，对乐队反而不好。",
      "我不是不想继续弹下去，只是最近总觉得咱们快听不见彼此的声音了。今晚好好聊一次，行吗？",
      "说实话，我这阵子有点累了。但只要大家还肯把真心摊开讲，我愿意再试着把步调对齐。",
      "别只盯着行程表和账本了，抽个晚上去吃顿夜宵吧，我们很久没像刚组队时那样聊天了。",
    ];
    return {
      situation: "belongingCrisis",
      situationLabel: "深夜长谈",
      speaker,
      line: pickDeterministic(lines, `${seedBase}|belonging`),
    };
  }

  // 3. Active album at 100% ready to release
  if (game.activeAlbum && game.activeAlbum.progress >= 100) {
    const albumTitle = game.activeAlbum.workingTitle;
    const creativeSpeaker =
      [...bandmates].sort((a, b) => b.stats.creativity - a.stats.creativity)[0] ??
      defaultSpeaker;
    const speaker =
      deterministicHash(`${seedBase}|ready-who`) % 2 === 0
        ? creativeSpeaker
        : defaultSpeaker;
    const lines = [
      `《${albumTitle}》母带终于彻底过审了！手心都在冒汗，就等你拍板定下发行日了。`,
      `昨晚又把《${albumTitle}》从头到尾听了两遍，最后一轨收尾时起了一身鸡皮疙瘩——该让外面听见它了。`,
      `封面样张和分轨文件都打包好了，《${albumTitle}》随时可以推上台面，今晚就发吧！`,
    ];
    return {
      situation: "albumReady",
      situationLabel: "待发冲刺",
      speaker,
      line: pickDeterministic(lines, `${seedBase}|albumReady|${albumTitle}`),
    };
  }

  // 4. Recent legendary performance (within last 2 months)
  const recentLegendary = findRecentLegendaryShow(game);
  if (recentLegendary) {
    const stageSpeaker =
      [...bandmates].sort(
        (a, b) => b.stats.performance - a.stats.performance,
      )[0] ?? defaultSpeaker;
    const speaker =
      deterministicHash(`${seedBase}|legend-who`) % 2 === 0
        ? stageSpeaker
        : defaultSpeaker;
    const lines = [
      `「${recentLegendary.title}」那晚全场大合唱的回响，我现在摘下耳机都还能听见！`,
      `后台视频已经刷屏了，「${recentLegendary.title}」真是咱们演过最滚烫的一晚，手感还在发烫！`,
      `从「${recentLegendary.title}」下台到现在我还没缓过来，趁这股劲头还没散，赶紧把下一首歌也点燃吧！`,
    ];
    return {
      situation: "recentLegendary",
      situationLabel: "余温未散",
      speaker,
      line: pickDeterministic(
        lines,
        `${seedBase}|legendary|${recentLegendary.id}`,
      ),
    };
  }

  // 5. Milestone anniversaries (Year 5 / 10 / 15 / 19-20)
  const year = game.calendar.year;
  if (MILESTONE_ANNIVERSARY_YEARS.has(year)) {
    const veteranSpeaker =
      [...bandmates].sort((a, b) => b.stats.belonging - a.stats.belonging)[0] ??
      defaultSpeaker;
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

  // 6. Active album in production
  if (game.activeAlbum) {
    const albumTitle = game.activeAlbum.workingTitle;
    const progress = game.activeAlbum.progress;
    const studioLines =
      progress < 40
        ? [
            `《${albumTitle}》的副歌转调我昨晚又改了一版，待会儿排练咱们试试加半拍留白？`,
            `别急着定稿，《${albumTitle}》里那段动机已经很有味道了，再磨两遍就能立住整张专辑的魂。`,
          ]
        : progress < 70
          ? [
              `《${albumTitle}》编曲过半了，低频和鼓点咬合得越来越紧，过门那一下特别过瘾。`,
              `刚把《${albumTitle}》的乐器声部重新排了一遍，进棚之前咱们再把速度稳一稳。`,
            ]
          : [
              `《${albumTitle}》录到 ${progress}% 了，棚里那条一次性录完的音轨情绪特别真实，留着吧！`,
              `录音棚空调开太冷了，我给大家泡了热茶——再冲最后一段，《${albumTitle}》就快完工了。`,
            ];
    return {
      situation: "albumProduction",
      situationLabel: "录音室日常",
      speaker: defaultSpeaker,
      line: pickDeterministic(
        studioLines,
        `${seedBase}|studio|${albumTitle}|${progress}`,
      ),
    };
  }

  // 7. Calm rehearsal day (with dedicated month-1 opening banter)
  if (
    game.calendar.completedMonths === 0 &&
    game.performanceRecords.length === 0
  ) {
    const firstDayLines = [
      `音箱刚预热好，这就是「${game.band.name}」第一次五个人站在一起排练。来，从第一段前奏起！`,
      "排练房虽然小了点，但混响听着意外地顺耳。先磨熟三首歌，咱们早点去把第一场演出拿下！",
      "线材都接稳了，节拍器也对好了。队长，给个起手势，看看咱们五个撞在一起会是什么声音。",
    ];
    return {
      situation: "calmRehearsal",
      situationLabel: "初次排练",
      speaker: defaultSpeaker,
      line: pickDeterministic(firstDayLines, `${seedBase}|firstDay`),
    };
  }

  const calmLines = [
    "今天音色特别顺手，趁大家状态都不错，把新写的几段副歌顺一遍？",
    "刚在楼下买了五杯冰美式，歇十分钟咱们继续合奏——感觉这段过门还能再干脆一点。",
    "排练室风扇嗡嗡响着，突然觉得能一直这样安安静静把歌磨好，其实挺幸福的。",
    "刚才那遍合奏大家呼吸完全对上了，回头拿手机录段小样留着，说不定就是下张专的主打。",
    "外面天都黑透了，再走完最后一遍全曲就收琴吧，明天手还得留着练新段子呢。",
  ];
  return {
    situation: "calmRehearsal",
    situationLabel: "排练室闲聊",
    speaker: defaultSpeaker,
    line: pickDeterministic(calmLines, `${seedBase}|calm`),
  };
}

function bannerHeadline(game: GameState): string {
  if (game.activeAlbum) {
    if (game.activeAlbum.progress >= 100) {
      return `《${game.activeAlbum.workingTitle}》母带已就绪，随时准备发行`;
    }
    return `正在打磨《${game.activeAlbum.workingTitle}》（${game.activeAlbum.progress}%）`;
  }
  if (game.financialCrisis.active || game.band.funds < 0) {
    return "资金吃紧，先稳住排练室现金流";
  }
  if (game.belongingCrises.length > 0) {
    return "队内情绪紧绷，抽空倾听彼此的声音";
  }
  if (game.performanceRecords.length === 0) {
    return "排练室灯光亮起，准备迎接第一场公开演出";
  }
  if (game.releasedAlbums.length > 0) {
    return "继续演出与创作，让乐队的声音走得更远";
  }
  return "积累舞台履历，酝酿第一张正式专辑";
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

  const careerStage = getCareerStage(game.calendar.year);
  const operatingTier = operatingCostForVenueLevel(game.band.unlockedVenueLevel);
  const chemistryTraits = calculateBandChemistry(game.members);
  const speech = selectBannerSpeech(game);
  const activeRoyaltyStreams = game.releasedAlbums.filter(
    (album) => album.royaltyMonthsRemaining > 0,
  ).length;
  const genreInfo = GENRES.find((item) => item.id === game.band.genre);
  const venueInfo = CAREER_VENUE_LEVELS.find(
    (item) => item.level === game.band.unlockedVenueLevel,
  );
  const inactivityWarningThreshold = Math.max(
    1,
    STYLE_MODIFIERS[game.band.genre].inactivityDecayStartMonth - 1,
  );
  const inactivityAtRisk =
    game.band.publicInactivityMonths >= inactivityWarningThreshold;

  const venueTierBadgeLabel = isFirstRehearsal
    ? "1 级 · 初次排练室"
    : `${game.band.unlockedVenueLevel} 级 · ${VENUE_SHORT_NAMES[game.band.unlockedVenueLevel]}`;

  return (
    <section
      className="stage-banner"
      data-genre={game.band.genre}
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
                tone="accent"
                showIcon={false}
                className="stage-banner__badge"
              >
                {careerStage.label}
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
            <p className="stage-banner__subtitle">{careerStage.subtitle}</p>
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

        <div
          className="stage-banner__roster"
          role="list"
          aria-label="乐队五人阵容场景"
        >
          {game.members.map((member) => {
            const artwork = resolveMemberBannerArtwork(member);
            const resource = resolveMemberPortraitResource(member);
            const isSpeaking = member.id === speech.speaker.id;
            const roleLabel = ROLE_SHORT_LABELS[member.role];
            const statusLabel = STATUS_LABELS[member.status];

            const innerContent = (
              <>
                <span
                  className="stage-banner__avatar-aura"
                  data-status={member.status}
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
                    statusTone={statusTone(member.status)}
                    statusLabel={statusLabel}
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
                    data-status={member.status}
                    data-speaking={isSpeaking}
                    onClick={() => {
                      playSound("uiClick");
                      onSelectMember(member.id);
                    }}
                    aria-label={`查看成员 ${member.name}（${roleLabel}），状态${statusLabel}`}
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
                  data-status={member.status}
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
            <dt>连续沉寂</dt>
            <dd
              className="bb-mono-number"
              data-tone={inactivityAtRisk ? "warning" : "normal"}
            >
              {game.band.publicInactivityMonths} 个月
            </dd>
          </div>
          <div
            className="stage-banner__ledger-item"
            title={`当前场地维护档位：${operatingTier.label}`}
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
              <span>{activeRoyaltyStreams} 张在收</span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
