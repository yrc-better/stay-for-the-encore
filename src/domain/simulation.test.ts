import { describe, expect, it } from "vitest";
import { selectBandAttributes } from "./selectors";
import {
  SIMULATION_PLAYSTYLES,
  simulateCareer,
  type SimulationPlaystyle,
} from "./simulation";
import type { GameState } from "./types";

const LONG_RUN_SEEDS = [
  1, 7, 19, 42, 87, 123, 512, 2_027, 65_537, 999_983, -17, 0xffff_ffff,
] as const;

const FORTY_BALANCE_SEEDS_PER_GENRE = [
  101, 202, 303, 404, 505, 606, 707, 808, 909, 1_010,
] as const;

function expectAllNumbersFinite(value: unknown, path = "state"): void {
  if (typeof value === "number") {
    expect(Number.isFinite(value), `${path} must be finite`).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      expectAllNumbersFinite(item, `${path}[${index}]`),
    );
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      expectAllNumbersFinite(item, `${path}.${key}`);
    }
  }
}

function expectAttributesInBounds(state: GameState): void {
  for (const member of state.members) {
    expect(member.bond).toBeGreaterThanOrEqual(0);
    expect(member.bond).toBeLessThanOrEqual(100);
  }

  const attributes = selectBandAttributes(state);
  for (const key of [
    "creativity",
    "musicianship",
    "popularity",
    "reputation",
    "energy",
    "socialContacts",
    "stagecraft",
    "teamSpirit",
  ] as const) {
    expect(attributes[key]).toBeGreaterThanOrEqual(0);
    expect(attributes[key]).toBeLessThanOrEqual(100);
  }

  expect(state.band.rankLevel).toBeGreaterThanOrEqual(1);
  expect(state.band.rankLevel).toBeLessThanOrEqual(6);
  expect(state.band.inspirations.length).toBeLessThanOrEqual(8);
  expect(state.band.groupChatLog.length).toBeLessThanOrEqual(40);

  for (const work of state.releasedWorks) {
    expect(work.criticScore).toBeGreaterThanOrEqual(1);
    expect(work.criticScore).toBeLessThanOrEqual(10);
    expect(work.royaltyMonthsRemaining).toBeGreaterThanOrEqual(0);
    expect(work.totalRoyalties).toBeGreaterThanOrEqual(0);
    expect(work.comments.length).toBeGreaterThanOrEqual(3);
  }
}

describe("确定性长局模拟（v4：双轨作品 / 6 档咖位 / 4 时代 / 年度金曲）", () => {
  it("十二个不同 seed 均能无死锁地完成 240 个月并稳定早期发首单", () => {
    const results = LONG_RUN_SEEDS.map((seed) => {
      const result = simulateCareer(seed);
      expect(result.months).toBe(240);
      expect(result.state.calendar.completedMonths).toBe(240);
      expect(result.state.status).toBe("ended");
      expect(result.endingReason).toBe("twentiethAnniversary");
      expect(result.state.endingSummary).not.toBeNull();
      expect(result.firstSingleMonth).not.toBeNull();
      expect(result.firstSingleMonth!).toBeLessThanOrEqual(6);
      expect(result.state.band.awardsHistory).toHaveLength(20);
      expect(result.surpriseActionsUsed).toBeGreaterThan(0);
      expectAllNumbersFinite(result.state);
      expectAttributesInBounds(result.state);
      return result;
    });

    expect(
      Math.max(...results.map((result) => result.highestRank)),
    ).toBeGreaterThanOrEqual(5);
    expect(results.some((result) => result.albums > 0)).toBe(true);
    expect(results.some((result) => result.performances > 0)).toBe(true);
  }, 60_000);

  it.each(SIMULATION_PLAYSTYLES)(
    "让独立摇滚 %s 路线安全走到 240 个月生涯结局",
    (playstyle: SimulationPlaystyle) => {
      const seed = SIMULATION_PLAYSTYLES.indexOf(playstyle) + 10_000;
      const result = simulateCareer(seed, 240, { playstyle });

      expect(result.state.band.genre).toBe("indie");
      expect(result.months).toBe(240);
      expect(result.state.status).toBe("ended");
      expect(result.endingReason).toBe("twentiethAnniversary");
      expect(result.firstSingleMonth).toBeLessThanOrEqual(6);
      expectAllNumbersFinite(result.state);
      expectAttributesInBounds(result.state);
    },
  );

  it("40 个随机种子（独立摇滚 4 种玩法路线各 10 局 × 240 个月）无死锁、无越界、首单快速上线、6 档成长合理且结局多样", () => {
    const allResults = SIMULATION_PLAYSTYLES.flatMap((playstyle) =>
      FORTY_BALANCE_SEEDS_PER_GENRE.map((seed) => {
        const result = simulateCareer(seed, 240, { playstyle });
        expect(result.state.band.genre).toBe("indie");
        expect(result.state.status).toBe("ended");
        expect(result.state.endingSummary).not.toBeNull();
        expect(result.months).toBeGreaterThan(0);
        expect(result.firstSingleMonth).not.toBeNull();
        expect(result.firstSingleMonth!).toBeLessThanOrEqual(6);
        expectAllNumbersFinite(result.state);
        expectAttributesInBounds(result.state);
        return { playstyle, seed, result };
      }),
    );

    expect(allResults).toHaveLength(40);

    for (const playstyle of SIMULATION_PLAYSTYLES) {
      const runs = allResults.filter((entry) => entry.playstyle === playstyle);
      const survived = runs.filter(
        (entry) => entry.result.endingReason === "twentiethAnniversary",
      );
      expect(survived.length, `${playstyle} survival`).toBeGreaterThanOrEqual(8);

      const avgWorks =
        runs.reduce((sum, entry) => sum + entry.result.works, 0) / runs.length;
      const avgAlbums =
        runs.reduce((sum, entry) => sum + entry.result.albums, 0) / runs.length;
      const avgShows =
        runs.reduce((sum, entry) => sum + entry.result.performances, 0) /
        runs.length;
      const avgRank =
        runs.reduce((sum, entry) => sum + entry.result.highestRank, 0) /
        runs.length;
      const avgAwards =
        runs.reduce((sum, entry) => sum + entry.result.awardsWon, 0) /
        runs.length;

      expect(avgWorks, `${playstyle} avgWorks`).toBeGreaterThanOrEqual(10);
      expect(avgAlbums, `${playstyle} avgAlbums`).toBeGreaterThanOrEqual(4);
      expect(avgShows, `${playstyle} avgShows`).toBeGreaterThanOrEqual(20);
      expect(avgRank, `${playstyle} avgRank`).toBeGreaterThanOrEqual(4.5);
      expect(avgAwards, `${playstyle} avgAwards`).toBeGreaterThanOrEqual(1);
    }

    const endingTitles = new Set(
      allResults.map((entry) => entry.result.state.endingSummary?.title),
    );
    expect(endingTitles.size).toBeGreaterThanOrEqual(4);
  }, 90_000);

  it("同一 seed 与策略会生成完全相同的长局结果", () => {
    const first = simulateCareer(2_026, 96, {
      genre: "indie",
      performanceIntervalMonths: 3,
    });
    const second = simulateCareer(2_026, 96, {
      genre: "indie",
      performanceIntervalMonths: 3,
    });

    expect(second).toEqual(first);
    expect(first.months).toBe(96);
    expect(first.state.pendingEvent).toBeNull();
    expect(first.state.eventHistory).toEqual([]);
  });
});
