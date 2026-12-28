import { getMusicEraById } from "../data/eras";
import { evaluateBandRank } from "./bandLadder";
import { clamp, scalePositiveGrowth } from "./formulas";
import { nextRandom } from "./rng";
import { recordGroupChatLine } from "./talents";
import type {
  AnnualAwardPrize,
  AnnualAwardSummary,
  GameState,
  ReleasedWork,
} from "./types";

interface AwardNominationCandidate {
  title: string;
  winChance: number;
  prize: AnnualAwardPrize;
  workToTag: ReleasedWork | null;
}

/**
 * Settles the annual recap & Golden Melody Awards at the end of every 12th month.
 * Mutates cloned `state` cleanly inside `advanceMonth`.
 */
export function settleAnnualAwards(
  state: GameState,
  year: number,
): AnnualAwardSummary {
  const startMonth = (year - 1) * 12 + 1;
  const endMonth = year * 12;
  const era = getMusicEraById(state.band.currentEraId);

  const yearWorks = state.releasedWorks.filter(
    (work) =>
      work.releasedInMonth >= startMonth && work.releasedInMonth <= endMonth,
  );
  const yearShows = state.performanceRecords.filter(
    (show) => show.month >= startMonth && show.month <= endMonth,
  );

  const sortedWorks = [...yearWorks].sort(
    (left, right) =>
      right.criticScore - left.criticScore || right.streams - left.streams,
  );
  const bestWork = sortedWorks[0] ?? null;
  const bestSingle =
    sortedWorks.find((work) => work.kind === "single") ?? null;
  const bestAlbum = sortedWorks.find((work) => work.kind === "album") ?? null;

  const highlightComment = bestWork?.comments[0]?.text ?? null;
  const netIncomeThisYear = state.band.funds - state.band.fundsAtYearStart;

  const repFactor =
    state.band.reputation * era.marketMultipliers.reputationWeight;
  const recentWinsInCategory = (title: string) =>
    state.band.awardsHistory.filter(
      (entry) => entry.year >= year - 3 && entry.awardWon?.title === title,
    ).length;
  const recentAnyWins = state.band.awardsHistory.filter(
    (entry) => entry.year >= year - 2 && entry.awardWon !== null,
  ).length;

  const candidates: AwardNominationCandidate[] = [];

  // 1. 年度最佳新声（第 1-4 年，咖位 1-3，当年有作品或演出，限获一次）
  const alreadyWonNewAct = state.band.awardsHistory.some(
    (item) => item.awardWon?.title === "年度最佳新声",
  );
  if (
    year <= 4 &&
    state.band.rankLevel <= 3 &&
    !alreadyWonNewAct &&
    ((bestWork !== null && bestWork.criticScore >= 6.6) ||
      (yearWorks.length >= 1 && yearShows.length >= 2))
  ) {
    const winChance = clamp(
      0.26 +
        ((bestWork?.criticScore ?? 6.5) - 6.6) * 0.14 +
        repFactor * 0.003 +
        yearShows.length * 0.03,
      0.18,
      0.62,
    );
    candidates.push({
      title: "年度最佳新声",
      winChance,
      prize: {
        title: "年度最佳新声",
        cashPrize: 6_000,
        reputationBonus: 5,
        popularityBonus: 5,
      },
      workToTag: bestWork,
    });
  }

  // 2. 年度最佳单曲
  if (bestSingle && bestSingle.criticScore >= 7.8) {
    const winChance = clamp(
      0.12 +
        (bestSingle.criticScore - 7.8) * 0.22 +
        (bestSingle.chartPeak !== null && bestSingle.chartPeak <= 5
          ? 0.1
          : bestSingle.chartPeak !== null && bestSingle.chartPeak <= 15
            ? 0.05
            : 0) -
        recentWinsInCategory("年度最佳单曲") * 0.14 -
        recentAnyWins * 0.06,
      0.06,
      0.5,
    );
    candidates.push({
      title: "年度最佳单曲",
      winChance,
      prize: {
        title: "年度最佳单曲",
        cashPrize: 12_000,
        reputationBonus: 6,
        popularityBonus: 7,
      },
      workToTag: bestSingle,
    });
  }

  // 3. 年度最佳专辑
  if (bestAlbum && bestAlbum.criticScore >= 8.2) {
    const winChance = clamp(
      0.16 +
        (bestAlbum.criticScore - 8.2) * 0.28 +
        Math.max(0, repFactor - 50) * 0.003 +
        (bestAlbum.chartPeak !== null && bestAlbum.chartPeak <= 5 ? 0.08 : 0) -
        recentWinsInCategory("年度最佳专辑") * 0.14 -
        recentAnyWins * 0.06,
      0.08,
      0.62,
    );
    candidates.push({
      title: "年度最佳专辑",
      winChance,
      prize: {
        title: "年度最佳专辑",
        cashPrize: 25_000,
        reputationBonus: 9,
        popularityBonus: 8,
      },
      workToTag: bestAlbum,
    });
  }

  // 4. 年度最具影响力现场
  const excellentShows = yearShows.filter((show) => show.excellent);
  const legendaryShows = yearShows.filter((show) => show.rating === "legendary");
  if (
    yearShows.length >= 3 &&
    (legendaryShows.length >= 1 || excellentShows.length >= 2)
  ) {
    const highestVenueThisYear = yearShows.reduce(
      (max, show) => Math.max(max, show.venueLevel),
      1,
    );
    const winChance = clamp(
      0.1 +
        legendaryShows.length * 0.08 +
        highestVenueThisYear * 0.035 +
        Math.max(0, repFactor - 45) * 0.002 -
        recentWinsInCategory("年度最具影响力现场") * 0.14 -
        recentAnyWins * 0.06,
      0.06,
      0.48,
    );
    candidates.push({
      title: "年度最具影响力现场",
      winChance,
      prize: {
        title: "年度最具影响力现场",
        cashPrize: 15_000,
        reputationBonus: 6,
        popularityBonus: 6,
      },
      workToTag: null,
    });
  }

  const nominations = candidates.map((candidate) => candidate.title);
  let awardWon: AnnualAwardPrize | null = null;
  let winningCandidate: AwardNominationCandidate | null = null;

  if (candidates.length > 0) {
    const ordered = [...candidates].sort(
      (left, right) => right.winChance - left.winChance,
    );
    const top = ordered[0];
    const multiNominationBoost = (candidates.length - 1) * 0.04;
    const effectiveChance = clamp(
      top.winChance * 0.68 + multiNominationBoost,
      0.05,
      0.52,
    );
    const roll = nextRandom(state.rng);
    state.rng = roll.rng;
    if (roll.value < effectiveChance) {
      winningCandidate = top;
      awardWon = top.prize;
    }
  }

  if (awardWon) {
    state.band.funds += awardWon.cashPrize;
    state.band.reputation = clamp(
      state.band.reputation +
        scalePositiveGrowth(state.band.reputation, awardWon.reputationBonus),
    );
    state.band.popularity = clamp(
      state.band.popularity +
        scalePositiveGrowth(state.band.popularity, awardWon.popularityBonus),
    );
    if (winningCandidate?.workToTag && !winningCandidate.workToTag.awardWon) {
      winningCandidate.workToTag.awardWon = awardWon.title;
    }
  }

  const quoteEntry = recordGroupChatLine(state, "annualRecap", {
    preferTeammates: true,
    setCurrentMonthHighlight: false,
  });

  const summary: AnnualAwardSummary = {
    year,
    worksReleasedCount: yearWorks.length,
    showsPlayedCount: yearShows.length,
    bestWorkId: bestWork?.id ?? null,
    highlightComment,
    netIncomeThisYear,
    nominations,
    awardWon,
    teammateGroupQuote: {
      memberId: quoteEntry.memberId,
      memberName: quoteEntry.memberName,
      text: quoteEntry.text,
    },
  };

  state.band.awardsHistory.push(summary);
  if (state.status === "active") {
    state.pendingAnnualRecap = summary;
  }

  state.history.push({
    id: `annual-award-y${year}`,
    month: endMonth,
    type: "award",
    title: awardWon
      ? `第 ${year} 年年度大赏 · 斩获「${awardWon.title}」`
      : nominations.length > 0
        ? `第 ${year} 年年度盘点 · 入围 ${nominations.length} 项金曲提名`
        : `第 ${year} 年年度盘点`,
    description: awardWon
      ? `年度发片 ${yearWorks.length} 部、登台 ${yearShows.length} 场，获奖金 ¥${awardWon.cashPrize.toLocaleString("zh-CN")}、口碑 +${awardWon.reputationBonus}、人气 +${awardWon.popularityBonus}。`
      : `年度发片 ${yearWorks.length} 部、登台 ${yearShows.length} 场，年度净收支 ${netIncomeThisYear >= 0 ? "+" : "-"}¥${Math.abs(netIncomeThisYear).toLocaleString("zh-CN")}。`,
  });

  state.band.fundsAtYearStart = state.band.funds;
  evaluateBandRank(state);

  return summary;
}
