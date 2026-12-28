import { getBandRankByLevel } from "../data/eras";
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
  老歌版权已买断: "后期将全部老歌版权卖断换来体面周转，也成了庆功酒桌上谁都不愿再提的叹息。",
  老歌版权留队: "哪怕平台开出天价买断，五个人还是把二十年的母带与署名牢牢留在了自己手里。",
};

function endingTitle(state: GameState, reason: EndingReason): string {
  if (reason === "specialStory" && state.specialEndingMeta?.title) {
    return state.specialEndingMeta.title;
  }

  const attributes = selectBandAttributes(state);
  const albums = state.releasedWorks.filter((work) => work.kind === "album");
  const bestScore = state.releasedWorks.reduce(
    (best, work) => Math.max(best, work.criticScore),
    0,
  );
  const legendaryShows = state.performanceRecords.filter(
    (show) => show.rating === "legendary",
  ).length;
  const encoreLegendaryShows = state.performanceRecords.filter(
    (show) => show.rating === "legendary" && show.encoreSucceeded === true,
  ).length;
  const commercialWorks = state.releasedWorks.filter(
    (work) => work.direction === "commercial",
  ).length;
  const artisticWorks = state.releasedWorks.filter(
    (work) => work.direction === "artistic",
  ).length;
  const technicalWorks = state.releasedWorks.filter(
    (work) => work.direction === "technical",
  ).length;

  const totalWorks = state.releasedWorks.length;
  const hasIndependenceTag = state.members.some(
    (member) =>
      member.hiddenTags.includes("独立精神") ||
      member.hiddenTags.includes("地下口碑"),
  );
  const dominantCommercial =
    commercialWorks > 0 &&
    commercialWorks >= artisticWorks &&
    commercialWorks >= technicalWorks &&
    commercialWorks / Math.max(1, totalWorks) >= 0.45;
  const dominantTechnical =
    technicalWorks > 0 &&
    technicalWorks >= commercialWorks &&
    technicalWorks >= artisticWorks &&
    technicalWorks / Math.max(1, totalWorks) >= 0.45;

  // 1. 主流商业破圈路线 -> 「商业巨星」
  if (
    attributes.popularity >= 82 &&
    albums.length >= 3 &&
    dominantCommercial &&
    (state.activeContract?.kind === "majorLabel"
      ? commercialWorks >= 3
      : commercialWorks >= 5)
  ) {
    return "商业巨星";
  }
  // 2. 高演奏硬核编曲技术路线 -> 「技术标杆」
  if (
    attributes.musicianship >= 86 &&
    dominantTechnical &&
    (technicalWorks >= 5 ||
      (technicalWorks >= 3 && attributes.musicianship >= attributes.creativity))
  ) {
    return "技术标杆";
  }
  // 3. 巡演常胜与返场封神路线 -> 「现场之王」
  if (
    legendaryShows >= 4 &&
    (encoreLegendaryShows >= 4 ||
      (encoreLegendaryShows >= 2 && state.performanceRecords.length >= 28))
  ) {
    return "现场之王";
  }
  // 4. 守住创作主权、不签厂牌的地下高口碑路线 -> 「地下传奇」
  if (
    state.activeContract === null &&
    bestScore >= 8.2 &&
    attributes.reputation >= 65 &&
    attributes.popularity >= 35 &&
    (attributes.popularity < 85 ||
      (attributes.popularity < 92 && hasIndependenceTag))
  ) {
    return "地下传奇";
  }
  // 5. 高创作高分艺术路线 -> 「创作名团」
  if (
    attributes.popularity >= 30 &&
    (attributes.creativity >= 84 || bestScore >= 8.8) &&
    (artisticWorks >= 4 || bestScore >= 9.0)
  ) {
    return "创作名团";
  }
  // 6. 现场实力次级判定 -> 「现场之王」
  if (
    legendaryShows >= 3 &&
    (encoreLegendaryShows >= 1 ||
      state.performanceMilestones.excellentLevel4 ||
      attributes.stagecraft >= 80)
  ) {
    return "现场之王";
  }
  // 7. 失落天才：高口碑佳作但始终未能破圈（位于高分次级兜底之前）
  if (bestScore >= 8.2 && attributes.popularity < 30) {
    return "失落天才";
  }
  // 8. 次级技术标杆 / 创作名团 / 地下传奇
  if (attributes.musicianship >= 86) {
    return "技术标杆";
  }
  if (attributes.creativity >= 86 || bestScore >= 8.8) {
    return "创作名团";
  }
  if (
    state.activeContract === null &&
    bestScore >= 8.0 &&
    attributes.popularity >= 35
  ) {
    return "地下传奇";
  }
  // 9. 长青乐队：相伴十五年以上、团魂深厚
  if (
    state.calendar.completedMonths >= 180 &&
    attributes.teamSpirit >= 60 &&
    state.releasedWorks.length >= 4
  ) {
    return "长青乐队";
  }
  // 10. 昙花一现：高热度但作品寥寥
  if (attributes.popularity >= 45 && state.releasedWorks.length <= 2) {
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
  const awardsWon = state.band.awardsHistory.filter(
    (item) => item.awardWon !== null,
  ).length;
  const tags: string[] = [];

  if (state.band.rankLevel === 6) tags.push("时代传奇");
  if (awardsWon >= 2) tags.push("金曲常客");
  if (encoreLegendaryCount > 0) tags.push("返场封神");
  if (chemistry.length > 0) tags.push(chemistry[0].name);
  if (attributes.teamSpirit >= 75) tags.push("五个人走到了最后");
  if (attributes.funds >= 150_000) tags.push("经营有方");
  if (state.releasedWorks.some((work) => work.criticScore >= 8.8)) {
    tags.push("留下神作");
  }
  if (state.performanceRecords.some((show) => show.rating === "legendary")) {
    tags.push("拥有传奇现场");
  }
  if (state.activeContract === null) tags.push("坚持独立");
  if (tags.length === 0) tags.push("认真活过每一个月");

  return tags.slice(0, 3);
}

function memberHeadline(member: Member, bandMusicianship: number): string {
  if (member.bond >= 80) {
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
  if (member.bond >= 50) {
    if (bandMusicianship >= 85) {
      return "凭过硬的演奏功底在圈内站稳脚跟，带着共同记忆继续前行";
    }
    return "带着共同的记忆继续自己的音乐生活";
  }
  if (member.bond >= 20) {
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
  const representativeWork = [...state.releasedWorks].sort(
    (left, right) =>
      right.criticScore - left.criticScore ||
      (right.kind === "album" ? 1 : 0) - (left.kind === "album" ? 1 : 0) ||
      right.streams - left.streams ||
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
  const rank = getBandRankByLevel(state.band.rankLevel);
  const chemistry = calculateBandChemistry(state.members);
  const meaningfulTags = collectMeaningfulStoryTags(state);
  const totalRoyalties = state.releasedWorks.reduce(
    (sum, work) => sum + work.totalRoyalties,
    0,
  );
  const awardsWon = state.band.awardsHistory.filter(
    (summary) => summary.awardWon !== null,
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
    sentences.push(
      `${state.band.name}共同走过了${years}年，最终站上了「${rank.title}」的乐坛位置。`,
    );
  }

  if (chemistry.length > 0) {
    const names = chemistry.map((trait) => `「${trait.name}」`).join("与");
    sentences.push(`这支五人阵容在长年磨合里激发出了${names}的独特化学反应。`);
  }

  if (representativeWork) {
    const kindLabel = representativeWork.kind === "album" ? "专辑" : "单曲";
    const chartClause =
      representativeWork.chartPeak !== null
        ? `、登顶 ${representativeWork.chartLabel}`
        : "";
    const royaltyClause =
      totalRoyalties > 0
        ? `，全部作品累计收获了 ¥${totalRoyalties.toLocaleString("zh-CN")} 的长尾流媒体版税`
        : "";
    sentences.push(
      `代表${kindLabel}《${representativeWork.title}》收获了乐评 ${representativeWork.criticScore.toFixed(1)}/10 的评价${chartClause}${royaltyClause}，成为人们回想这支乐队时最先提起的名字。`,
    );
  } else {
    sentences.push(
      "他们没有来得及留下正式录音作品，但排练室里的声音仍留在每个人记忆里。",
    );
  }

  if (awardsWon.length > 0) {
    const awardNames = [
      ...new Set(awardsWon.map((entry) => entry.awardWon!.title)),
    ]
      .slice(0, 3)
      .map((name) => `「${name}」`)
      .join("、");
    sentences.push(
      `在年度金曲大赏的聚光灯下，他们先后斩获 ${awardsWon.length} 座奖杯（${awardNames}）。`,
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

  if (
    state.band.catalogBuyoutActive &&
    !meaningfulTags.includes("老歌版权已买断")
  ) {
    sentences.push(STORY_TAG_BIO_LINES["老歌版权已买断"]);
  } else {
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
  }

  return {
    title,
    reason,
    tags: endingTags(state),
    representativeWorkId: representativeWork?.id ?? null,
    keyPerformanceId: keyPerformance?.id ?? null,
    finalRankLevel: rank.level,
    finalRankTitle: rank.title,
    awardsWonCount: awardsWon.length,
    memberSummaries: state.members.map((member) => ({
      memberId: member.id,
      name: member.name,
      role: member.role,
      headline: memberHeadline(member, state.band.musicianship),
      bond: member.bond,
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
