import { calculateBandChemistry } from "./chemistry";
import { cloneGameState } from "./clone";
import { selectBandAttributes } from "./selectors";
import type {
  EndingReason,
  EndingSummary,
  GameState,
  Member,
  PerformanceRating,
} from "./types";

const PERFORMANCE_SCORE: Readonly<Record<PerformanceRating, number>> = {
  accident: 0,
  barelyCompleted: 1,
  steady: 2,
  crowdIgnited: 3,
  legendary: 4,
};

const INTERNAL_TAGS = new Set(["legacy-save-migrated"]);

const STORY_TAG_BIO_LINES: Readonly<Record<string, string>> = {
  共同创作: "五个人共同署名的排练笔记，成了乐队最珍贵的创作血脉。",
  场地联系人: "多年奔走攒下的江湖人脉，让乐队在每座城市都能找到属于自己的舞台。",
  商业妥协: "面对市场的几次让步曾引发争论，也迫使乐队重新审视初衷。",
  独立精神: "面对诱惑依然守住创作主权，赢得了独立乐坛持久的敬意。",
  地下口碑: "口耳相传的地下口碑像暗流一样把他们的名字带向更远处。",
};

function endingTitle(state: GameState, reason: EndingReason): string {
  if (reason === "specialStory" && state.specialEndingMeta?.title) {
    return state.specialEndingMeta.title;
  }

  const attributes = selectBandAttributes(state);
  const bestAlbum = state.releasedAlbums.reduce(
    (best, album) => Math.max(best, album.quality),
    0,
  );
  const legendaryShows = state.performanceRecords.filter(
    (show) => show.rating === "legendary",
  ).length;
  const encoreLegendaryShows = state.performanceRecords.filter(
    (show) => show.rating === "legendary" && show.encoreSucceeded === true,
  ).length;
  const commercialAlbums = state.releasedAlbums.filter(
    (album) => album.direction === "commercial",
  ).length;
  const artisticAlbums = state.releasedAlbums.filter(
    (album) => album.direction === "artistic",
  ).length;
  const technicalAlbums = state.releasedAlbums.filter(
    (album) => album.direction === "technical",
  ).length;

  if (
    attributes.popularity >= 85 &&
    state.releasedAlbums.length >= 4 &&
    (state.activeContract?.kind === "majorLabel" ||
      (state.band.genre === "pop" && commercialAlbums >= 3))
  ) {
    return "商业巨星";
  }
  if (
    attributes.musicianship >= 90 &&
    (state.band.genre === "metal" || technicalAlbums >= 2)
  ) {
    return "技术标杆";
  }
  if (
    (attributes.creativity >= 90 || bestAlbum >= 4.5) &&
    (state.band.genre === "indie" || artisticAlbums >= 3)
  ) {
    return "创作名团";
  }
  if (
    (state.band.genre === "indie" || state.band.genre === "punk") &&
    state.activeContract === null &&
    bestAlbum >= 4 &&
    attributes.popularity >= 45 &&
    attributes.popularity < 85
  ) {
    return "地下传奇";
  }
  if (
    legendaryShows >= 3 &&
    (encoreLegendaryShows >= 1 ||
      state.performanceMilestones.excellentLevel4 ||
      attributes.stagecraft >= 80)
  ) {
    return "现场之王";
  }
  if (attributes.musicianship >= 90) {
    return "技术标杆";
  }
  if (attributes.creativity >= 90 || bestAlbum >= 4.5) {
    return "创作名团";
  }
  if (
    (state.band.genre === "indie" || state.band.genre === "punk") &&
    bestAlbum >= 4 &&
    attributes.popularity >= 45
  ) {
    return "地下传奇";
  }
  if (
    state.calendar.completedMonths >= 180 &&
    attributes.teamSpirit >= 60 &&
    state.releasedAlbums.length >= 3
  ) {
    return "长青乐队";
  }
  if (bestAlbum >= 4 && attributes.popularity < 30) {
    return "失落天才";
  }
  if (attributes.popularity >= 45 && state.releasedAlbums.length <= 1) {
    return "昙花一现";
  }
  return "自己的声音";
}

function endingTags(state: GameState): string[] {
  const attributes = selectBandAttributes(state);
  const chemistry = calculateBandChemistry(state.members);
  const encoreLegendaryCount = state.performanceRecords.filter(
    (show) => show.rating === "legendary" && show.encoreSucceeded === true,
  ).length;
  const tags: string[] = [];

  if (encoreLegendaryCount > 0) tags.push("返场封神");
  if (chemistry.length > 0) tags.push(chemistry[0].name);
  if (attributes.teamSpirit >= 75) tags.push("五个人走到了最后");
  if (attributes.funds >= 100_000) tags.push("经营有方");
  if (state.releasedAlbums.some((album) => album.quality >= 4.5)) {
    tags.push("留下杰作");
  }
  if (state.performanceRecords.some((show) => show.rating === "legendary")) {
    tags.push("拥有传奇现场");
  }
  if (state.activeContract === null) tags.push("坚持独立");
  if (tags.length === 0) tags.push("认真活过每一个月");

  return tags.slice(0, 2);
}

function memberHeadline(member: Member): string {
  if (member.stats.belonging >= 80) {
    if (member.isPlayer) {
      return "仍愿意为下一首歌拿起吉他，也守住了最初的排练室约定";
    }
    if (member.traits.includes("创作脑")) {
      return "把乐队当成一生的创作归宿，笔记本里依然写满新动机";
    }
    if (member.traits.includes("舞台疯子")) {
      return "永远把最好的聚光灯留给了身旁的四位老搭档";
    }
    return "把乐队当成了第二个家";
  }
  if (member.stats.belonging >= 50) {
    if (member.stats.professional >= 85) {
      return "凭过硬的演奏功底在圈内站稳脚跟，带着共同记忆继续前行";
    }
    return "带着共同的记忆继续自己的音乐生活";
  }
  if (member.stats.belonging >= 20) {
    return "终于学会把分歧留在音乐里";
  }
  return "在漫长的拉扯后选择了新的方向";
}

function collectMeaningfulStoryTags(state: GameState): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const member of state.members) {
    for (const tag of member.hiddenTags) {
      if (INTERNAL_TAGS.has(tag) || seen.has(tag)) continue;
      seen.add(tag);
      result.push(tag);
    }
  }
  return result;
}

export function buildEndingSummary(
  state: GameState,
  reason: EndingReason,
): EndingSummary {
  const representativeAlbum = [...state.releasedAlbums].sort(
    (left, right) =>
      right.criticScore - left.criticScore ||
      right.quality - left.quality ||
      right.listeners - left.listeners ||
      left.releasedInMonth - right.releasedInMonth,
  )[0];
  const keyPerformance = [...state.performanceRecords].sort(
    (left, right) =>
      right.venueLevel * 10 +
        PERFORMANCE_SCORE[right.rating] +
        (right.encoreSucceeded ? 2 : 0) -
        (left.venueLevel * 10 +
          PERFORMANCE_SCORE[left.rating] +
          (left.encoreSucceeded ? 2 : 0)) || left.month - right.month,
  )[0];
  const years = Math.max(1, Math.ceil(state.calendar.completedMonths / 12));
  const title = endingTitle(state, reason);
  const chemistry = calculateBandChemistry(state.members);
  const meaningfulTags = collectMeaningfulStoryTags(state);
  const totalRoyalties = state.releasedAlbums.reduce(
    (sum, album) => sum + album.totalRoyalties,
    0,
  );
  const encoreLegendaryShows = state.performanceRecords.filter(
    (show) => show.rating === "legendary" && show.encoreSucceeded === true,
  ).length;
  const legendaryShows = state.performanceRecords.filter(
    (show) => show.rating === "legendary",
  ).length;

  const sentences: string[] = [];

  if (reason === "specialStory" && state.specialEndingMeta?.summary) {
    sentences.push(state.specialEndingMeta.summary);
  } else {
    sentences.push(`${state.band.name}共同走过了${years}年。`);
  }

  if (chemistry.length > 0) {
    const names = chemistry.map((trait) => `「${trait.name}」`).join("与");
    sentences.push(`这支五人阵容在长年磨合里激发出了${names}的独特化学反应。`);
  }

  if (representativeAlbum) {
    const royaltyClause =
      totalRoyalties > 0
        ? `，全部作品累计收获了 ¥${totalRoyalties.toLocaleString("zh-CN")} 的长尾流媒体版税`
        : "";
    sentences.push(
      `代表作《${representativeAlbum.title}》收获了媒体 ${representativeAlbum.criticScore.toFixed(1)}/10 的高分评价${royaltyClause}，成为人们回想这支乐队时最先提起的名字。`,
    );
  } else {
    sentences.push(
      "他们没有来得及留下正式专辑，但排练室里的声音仍留在每个人记忆里。",
    );
  }

  if (keyPerformance) {
    const encoreClause =
      encoreLegendaryShows > 0
        ? `，生涯中更有 ${encoreLegendaryShows} 次靠返场加演把现场推上传奇高度`
        : legendaryShows > 0
          ? `，留下了 ${legendaryShows} 场被乐迷津津乐道的传奇现场`
          : "";
    sentences.push(
      `${keyPerformance.title}是生涯最被反复讲起的一晚${encoreClause}。`,
    );
  } else {
    sentences.push("这段生涯没有宏大的舞台，却有许多真实的排练和选择。");
  }

  const matchedTagLine = meaningfulTags
    .map((tag) => STORY_TAG_BIO_LINES[tag])
    .find((line): line is string => Boolean(line));
  if (matchedTagLine) {
    sentences.push(matchedTagLine);
  } else if (meaningfulTags.length > 0) {
    const highlighted = meaningfulTags
      .slice(0, 2)
      .map((tag) => `「${tag}」`)
      .join("与");
    sentences.push(`一路留下的${highlighted}印记，也成为这支乐队无法复制的注脚。`);
  }

  return {
    title,
    reason,
    tags: endingTags(state),
    representativeAlbumId: representativeAlbum?.id ?? null,
    keyPerformanceId: keyPerformance?.id ?? null,
    memberSummaries: state.members.map((member) => ({
      memberId: member.id,
      name: member.name,
      role: member.role,
      headline: memberHeadline(member),
      belonging: member.stats.belonging,
    })),
    biography: sentences.join(""),
  };
}

export function finishCareer(
  state: GameState,
  reason: EndingReason,
): GameState {
  const nextState = cloneGameState(state);
  nextState.status = "ended";
  nextState.endingReason = reason;
  nextState.endingSummary = buildEndingSummary(nextState, reason);
  nextState.history.push({
    id: `ending-${nextState.calendar.completedMonths}-${reason}`,
    month: nextState.calendar.completedMonths,
    type: "milestone",
    title: nextState.endingSummary.title,
    description: nextState.endingSummary.biography,
  });
  return nextState;
}
