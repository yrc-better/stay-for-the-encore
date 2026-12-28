import { describe, expect, it } from "vitest";
import { createTestGame } from "../test/fixtures";
import { buildEndingSummary } from "./endings";
import type {
  AlbumDirection,
  GameState,
  PerformanceRecord,
  ReleasedWork,
} from "./types";

function makeWork(
  id: string,
  overrides: Partial<ReleasedWork> = {},
): ReleasedWork {
  return {
    id,
    kind: "album",
    title: `作品 ${id}`,
    coverId: "indie-stage-light",
    direction: "artistic",
    leadWriterMemberId: "player",
    inspirationIds: [],
    inspirationNames: [],
    featuredSingleIds: [],
    releasedInMonth: 12,
    eraId: "indieLivehouse",
    criticScore: 7.6,
    chartPeak: 20,
    chartLabel: "独立新声榜 #20",
    comments: [],
    streams: 25_000,
    grossRevenue: 12_000,
    netRevenue: 8_000,
    royaltyMonthsRemaining: 0,
    totalRoyalties: 2_000,
    awardWon: null,
    ...overrides,
  };
}

function makeShow(
  id: string,
  overrides: Partial<PerformanceRecord> = {},
): PerformanceRecord {
  return {
    id,
    month: 10,
    title: `演出 ${id}`,
    kind: "invited",
    venueLevel: 3,
    rating: "steady",
    difference: 8,
    grossPayment: 12_000,
    upfrontCost: 0,
    netPayment: 12_000,
    popularityChange: 3,
    excellent: false,
    encoreAttempted: false,
    ...overrides,
  };
}

function makeWorks(
  count: number,
  direction: AlbumDirection,
  overrides: Partial<ReleasedWork> = {},
): ReleasedWork[] {
  return Array.from({ length: count }, (_, idx) =>
    makeWork(`${direction}-${idx + 1}`, {
      direction,
      releasedInMonth: (idx + 1) * 12,
      ...overrides,
    }),
  );
}

function baseIndieCareer(overrides: Partial<GameState["band"]> = {}): GameState {
  const game = createTestGame();
  game.calendar.completedMonths = 240;
  game.calendar.year = 20;
  game.calendar.month = 12;
  Object.assign(game.band, {
    genre: "indie" as const,
    creativity: 68,
    musicianship: 68,
    popularity: 50,
    reputation: 55,
    ...overrides,
  });
  return game;
}

describe("独立摇滚单流派下全部 9 种生涯结局可达性", () => {
  it("商业破圈路线可达成「商业巨星」", () => {
    const state = baseIndieCareer({ popularity: 88, reputation: 72 });
    state.releasedWorks = makeWorks(5, "commercial", { criticScore: 8.3 });
    expect(buildEndingSummary(state, "twentiethAnniversary").title).toBe(
      "商业巨星",
    );
  });

  it("高演奏技术编曲路线可达成「技术标杆」", () => {
    const state = baseIndieCareer({ musicianship: 90, creativity: 72, popularity: 70 });
    state.releasedWorks = makeWorks(5, "technical", { criticScore: 8.4 });
    expect(buildEndingSummary(state, "twentiethAnniversary").title).toBe(
      "技术标杆",
    );
  });

  it("高密度返场传奇现场路线可达成「现场之王」", () => {
    const state = baseIndieCareer({ popularity: 78, musicianship: 80, creativity: 78 });
    state.releasedWorks = makeWorks(4, "artistic", { criticScore: 8.0 });
    state.performanceRecords = Array.from({ length: 5 }, (_, idx) =>
      makeShow(`legend-${idx}`, {
        rating: "legendary",
        excellent: true,
        encoreAttempted: true,
        encoreSucceeded: true,
      }),
    );
    expect(buildEndingSummary(state, "twentiethAnniversary").title).toBe(
      "现场之王",
    );
  });

  it("无厂牌独立坚持与高口碑路线可达成「地下传奇」", () => {
    const state = baseIndieCareer({
      popularity: 68,
      reputation: 78,
      creativity: 82,
    });
    state.activeContract = null;
    state.releasedWorks = makeWorks(4, "artistic", { criticScore: 8.5 });
    expect(buildEndingSummary(state, "twentiethAnniversary").title).toBe(
      "地下传奇",
    );
  });

  it("高创作浓度与神作路线可达成「创作名团」", () => {
    const state = baseIndieCareer({
      popularity: 92,
      reputation: 88,
      creativity: 91,
    });
    state.releasedWorks = makeWorks(6, "artistic", { criticScore: 9.2 });
    expect(buildEndingSummary(state, "twentiethAnniversary").title).toBe(
      "创作名团",
    );
  });

  it("二十年深厚团魂稳步发片路线可达成「长青乐队」", () => {
    const state = baseIndieCareer({
      popularity: 60,
      reputation: 60,
      creativity: 72,
      musicianship: 72,
    });
    state.members.forEach((m) => {
      m.bond = 78;
    });
    state.releasedWorks = makeWorks(4, "artistic", { criticScore: 7.7 });
    expect(buildEndingSummary(state, "twentiethAnniversary").title).toBe(
      "长青乐队",
    );
  });

  it("高分佳作但低人气路线可达成「失落天才」", () => {
    const state = baseIndieCareer({
      popularity: 22,
      reputation: 72,
      creativity: 80,
    });
    state.releasedWorks = makeWorks(3, "artistic", { criticScore: 8.6 });
    expect(buildEndingSummary(state, "twentiethAnniversary").title).toBe(
      "失落天才",
    );
  });

  it("高热度但作品寥寥可达成「昙花一现」", () => {
    const state = baseIndieCareer({
      popularity: 64,
      reputation: 45,
      creativity: 58,
      musicianship: 58,
    });
    state.calendar.completedMonths = 72;
    state.releasedWorks = [
      makeWork("viral-1", {
        kind: "single",
        direction: "commercial",
        criticScore: 7.1,
      }),
    ];
    expect(buildEndingSummary(state, "playerEnded").title).toBe("昙花一现");
  });

  it("诚实走过一段独立旅程默认达成「自己的声音」", () => {
    const state = baseIndieCareer({
      popularity: 36,
      reputation: 48,
      creativity: 60,
      musicianship: 60,
    });
    state.calendar.completedMonths = 84;
    state.releasedWorks = makeWorks(3, "artistic", { criticScore: 7.3 });
    expect(buildEndingSummary(state, "playerEnded").title).toBe("自己的声音");
  });
});
