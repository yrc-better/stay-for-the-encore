import { describe, expect, it } from "vitest";
import { createTestGame } from "../test/fixtures";
import {
  evaluateBandRank,
  getNextRankProgress,
  selectBandRank,
  selectNextBandRankProgress,
} from ".";

describe("6 档显性乐队咖位晋升系统（bandLadder.ts）", () => {
  it("满足门槛时单调晋升咖位、同步解锁场地等级并写入里程碑", () => {
    const state = createTestGame();
    expect(state.band.rankLevel).toBe(1);
    expect(selectBandRank(state).title).toBe("地下草台");

    const progressToL2 = getNextRankProgress(state);
    expect(progressToL2?.nextRank.level).toBe(2);
    expect(progressToL2?.items.length).toBeGreaterThanOrEqual(3);
    expect(progressToL2?.completedCount).toBe(0);

    // 满足 L2 门槛：人气 15、口碑 15、发行 1 部作品、演出 2 场
    state.band.popularity = 18;
    state.band.reputation = 18;
    state.releasedWorks = [
      {
        id: "w-1",
        kind: "single",
        title: "首单",
        coverId: "indie-stage-light",
        direction: "artistic",
        leadWriterMemberId: state.members[0].id,
        inspirationIds: [],
        inspirationNames: [],
        featuredSingleIds: [],
        releasedInMonth: 2,
        eraId: "indieLivehouse",
        criticScore: 7.2,
        chartPeak: 24,
        chartLabel: "独立新声榜 #24",
        comments: [],
        streams: 12_000,
        grossRevenue: 2_000,
        netRevenue: 2_000,
        royaltyMonthsRemaining: 6,
        totalRoyalties: 0,
        awardWon: null,
      },
    ];
    state.performanceRecords = [
      {
        id: "s-1",
        month: 2,
        title: "拼盘一",
        kind: "invited",
        venueLevel: 1,
        rating: "steady",
        difference: 5,
        grossPayment: 2_000,
        upfrontCost: 0,
        netPayment: 2_000,
        popularityChange: 2,
        excellent: false,
      },
      {
        id: "s-2",
        month: 3,
        title: "拼盘二",
        kind: "invited",
        venueLevel: 1,
        rating: "crowdIgnited",
        difference: 15,
        grossPayment: 2_500,
        upfrontCost: 0,
        netPayment: 2_500,
        popularityChange: 3,
        excellent: true,
      },
    ];

    const promoted = evaluateBandRank(state);
    expect(promoted).toBe(2);
    expect(state.band.rankLevel).toBe(2);
    expect(state.band.unlockedVenueLevel).toBe(2);
    expect(
      state.history.some((entry) => entry.title.includes("Livehouse熟面孔")),
    ).toBe(true);

    // 人气回落也不会降级（单调晋升）
    state.band.popularity = 5;
    expect(evaluateBandRank(state)).toBeNull();
    expect(state.band.rankLevel).toBe(2);
  });

  it("满级 L6 时代传奇时下一档进度返回 null", () => {
    const state = createTestGame();
    state.band.rankLevel = 6;
    expect(selectBandRank(state).title).toBe("时代传奇");
    expect(selectNextBandRankProgress(state)).toBeNull();
  });
});
