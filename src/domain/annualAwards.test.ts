import { describe, expect, it } from "vitest";
import { createTestGame } from "../test/fixtures";
import { advanceMonth, settleAnnualAwards } from ".";

describe("每年 12 月年度盘点与金曲大赏（annualAwards.ts）", () => {
  it("第 12 月结束时自动触发年度盘点，汇总年度成绩、奖项提名、奖金与队友年终寄语", () => {
    const state = createTestGame();
    state.calendar.completedMonths = 11;
    state.calendar.year = 1;
    state.calendar.month = 12;
    state.band.popularity = 35;
    state.band.reputation = 40;
    state.band.funds = 25_000;
    state.band.fundsAtYearStart = 10_000;
    state.releasedWorks = [
      {
        id: "y1-single",
        kind: "single",
        title: "第一封来信",
        coverId: "indie-stage-light",
        direction: "artistic",
        leadWriterMemberId: state.members[0].id,
        inspirationIds: [],
        inspirationNames: [],
        featuredSingleIds: [],
        releasedInMonth: 3,
        eraId: "indieLivehouse",
        criticScore: 8.4,
        chartPeak: 8,
        chartLabel: "独立新声榜 #8",
        comments: [
          {
            author: "热评路人",
            stance: "fan",
            text: "这一首我循环了整整一个秋天。",
            likes: 888,
          },
        ],
        streams: 52_000,
        grossRevenue: 9_000,
        netRevenue: 9_000,
        royaltyMonthsRemaining: 3,
        totalRoyalties: 1_500,
        awardWon: null,
      },
    ];
    state.performanceRecords = [
      {
        id: "show-1",
        month: 4,
        title: "首演之夜",
        kind: "invited",
        venueLevel: 2,
        rating: "crowdIgnited",
        difference: 16,
        grossPayment: 6_000,
        upfrontCost: 0,
        netPayment: 6_000,
        popularityChange: 4,
        excellent: true,
      },
      {
        id: "show-2",
        month: 9,
        title: "秋季专场",
        kind: "invited",
        venueLevel: 2,
        rating: "legendary",
        difference: 27,
        grossPayment: 8_000,
        upfrontCost: 0,
        netPayment: 8_000,
        popularityChange: 6,
        excellent: true,
      },
    ];

    // 多随机种子下既能产出获奖也能产出仅入围未获奖（真实竞争感）
    let wonCount = 0;
    let nominatedOnlyCount = 0;
    for (let seed = 1; seed <= 20; seed += 1) {
      const copy = structuredClone(state);
      copy.rng = { seed, state: Math.imul(seed, 2_654_435_761) >>> 0, draws: 0 };
      const res = advanceMonth(copy);
      const summary = res.summary.annualAwardSummary!;
      expect(summary.year).toBe(1);
      expect(summary.worksReleasedCount).toBe(1);
      expect(summary.showsPlayedCount).toBe(2);
      expect(summary.bestWorkId).toBe("y1-single");
      expect(summary.highlightComment).toBe("这一首我循环了整整一个秋天。");
      expect(summary.nominations.length).toBeGreaterThanOrEqual(2);
      expect(summary.teammateGroupQuote.text.length).toBeGreaterThan(5);
      expect(res.state.pendingAnnualRecap).toEqual(summary);
      expect(res.state.band.awardsHistory).toHaveLength(1);
      if (summary.awardWon) {
        wonCount += 1;
        expect(res.state.band.funds).toBeGreaterThan(24_000);
        expect(res.state.releasedWorks[0].awardWon).toBeTruthy();
      } else {
        nominatedOnlyCount += 1;
      }
    }
    expect(wonCount).toBeGreaterThan(0);
    expect(nominatedOnlyCount).toBeGreaterThan(0);
  });

  it("高分完整专辑与顶尖口碑可在年度大赏中斩获「年度最佳专辑」", () => {
    let wonAlbumAward = false;
    for (let seed = 1; seed <= 30 && !wonAlbumAward; seed += 1) {
      const state = createTestGame();
      state.rng = { seed, state: Math.imul(seed, 2_654_435_761) >>> 0, draws: 0 };
      state.band.rankLevel = 4;
      state.band.popularity = 80;
      state.band.reputation = 82;
      state.releasedWorks = [
        {
          id: "y8-album",
          kind: "album",
          title: "黄金时代回声",
          coverId: "indie-night-route",
          direction: "artistic",
          leadWriterMemberId: state.members[0].id,
          inspirationIds: [],
          inspirationNames: [],
          featuredSingleIds: [],
          releasedInMonth: 90,
          eraId: "shortVideoBoom",
          criticScore: 9.4,
          chartPeak: 2,
          chartLabel: "华语畅销专辑榜 #2",
          comments: [],
          streams: 320_000,
          grossRevenue: 95_000,
          netRevenue: 91_000,
          royaltyMonthsRemaining: 12,
          totalRoyalties: 10_000,
          awardWon: null,
        },
      ];

      const recap = settleAnnualAwards(state, 8);
      expect(recap.nominations).toContain("年度最佳专辑");
      if (recap.awardWon?.title === "年度最佳专辑") {
        wonAlbumAward = true;
        expect(recap.awardWon.cashPrize).toBe(25_000);
        expect(state.releasedWorks[0].awardWon).toBe("年度最佳专辑");
      }
    }
    expect(wonAlbumAward).toBe(true);
  });
});
