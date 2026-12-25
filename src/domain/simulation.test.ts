import { describe, expect, it } from "vitest";
import { selectBandAttributes } from "./selectors";
import { simulateCareer } from "./simulation";
import {
  GENRES,
  MEMBER_STAT_KEYS,
  type GameState,
  type Genre,
} from "./types";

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
    for (const stat of MEMBER_STAT_KEYS) {
      expect(member.stats[stat]).toBeGreaterThanOrEqual(0);
      expect(member.stats[stat]).toBeLessThanOrEqual(100);
    }
  }

  const attributes = selectBandAttributes(state);
  for (const key of [
    "creativity",
    "musicianship",
    "stagecraft",
    "popularity",
    "teamSpirit",
  ] as const) {
    expect(attributes[key]).toBeGreaterThanOrEqual(0);
    expect(attributes[key]).toBeLessThanOrEqual(100);
  }
  expect(state.band.basePopularity).toBeGreaterThanOrEqual(0);
  expect(state.band.basePopularity).toBeLessThanOrEqual(100);
  expect(state.band.socialContacts).toBeGreaterThanOrEqual(0);
  expect(state.band.socialContacts).toBeLessThanOrEqual(100);
  expect(state.band.albumInspirationBonus).toBeGreaterThanOrEqual(0);
  expect(state.band.albumInspirationBonus).toBeLessThanOrEqual(12);
  expect(state.activeAlbum?.progress ?? 0).toBeGreaterThanOrEqual(0);
  expect(state.activeAlbum?.progress ?? 0).toBeLessThanOrEqual(100);
  for (const album of state.releasedAlbums) {
    expect(album.quality).toBeGreaterThanOrEqual(0.5);
    expect(album.quality).toBeLessThanOrEqual(5);
    expect(album.criticScore).toBeGreaterThanOrEqual(1);
    expect(album.criticScore).toBeLessThanOrEqual(10);
    expect(album.royaltyMonthsRemaining).toBeGreaterThanOrEqual(0);
    expect(album.totalRoyalties).toBeGreaterThanOrEqual(0);
  }
}

describe("确定性长局模拟（v3 阶梯经济）", () => {
  it("十二个不同 seed 均能无死锁地完成 240 个月", () => {
    const results = LONG_RUN_SEEDS.map((seed) => {
      const result = simulateCareer(seed);
      expect(result.months).toBe(240);
      expect(result.state.calendar.completedMonths).toBe(240);
      expect(result.state.status).toBe("ended");
      expect(result.endingReason).toBe("twentiethAnniversary");
      expect(result.state.endingSummary).not.toBeNull();
      expect(result.albums).toBe(result.state.releasedAlbums.length);
      expect(result.performances).toBe(result.state.performanceRecords.length);
      expect(result.highestVenue).toBe(result.state.band.unlockedVenueLevel);
      expectAllNumbersFinite(result.state);
      expectAttributesInBounds(result.state);
      return result;
    });

    expect(
      Math.max(...results.map((result) => result.highestVenue)),
    ).toBeGreaterThanOrEqual(4);
    expect(results.some((result) => result.albums > 0)).toBe(true);
    expect(results.some((result) => result.performances > 0)).toBe(true);
  }, 20_000);

  it.each(GENRES)("让 %s 风格安全走到生涯结局", (genre: Genre) => {
    const seed = GENRES.indexOf(genre) + 10_000;
    const result = simulateCareer(seed, 240, { genre });

    expect(result.state.band.genre).toBe(genre);
    expect(result.months).toBe(240);
    expect(result.state.status).toBe("ended");
    expect(result.endingReason).toBe("twentiethAnniversary");
    expectAllNumbersFinite(result.state);
    expectAttributesInBounds(result.state);
  });

  it("40 个随机种子（每风格 10 局 × 240 个月）无死锁、无越界、经济稳健且具备结局多样性", () => {
    const allResults = GENRES.flatMap((genre) =>
      FORTY_BALANCE_SEEDS_PER_GENRE.map((seed) => {
        const result = simulateCareer(seed, 240, { genre });
        expect(result.state.status).toBe("ended");
        expect(result.state.endingSummary).not.toBeNull();
        expect(result.months).toBeGreaterThan(0);
        expectAllNumbersFinite(result.state);
        expectAttributesInBounds(result.state);
        return { genre, seed, result };
      }),
    );

    expect(allResults).toHaveLength(40);

    for (const genre of GENRES) {
      const genreRuns = allResults.filter((entry) => entry.genre === genre);
      const survived = genreRuns.filter(
        (entry) => entry.result.endingReason === "twentiethAnniversary",
      );
      // 阶梯运营成本下每种风格均应具备高生存率与清晰成长
      expect(survived.length).toBeGreaterThanOrEqual(8);
      const avgAlbums =
        genreRuns.reduce((sum, entry) => sum + entry.result.albums, 0) /
        genreRuns.length;
      const avgShows =
        genreRuns.reduce((sum, entry) => sum + entry.result.performances, 0) /
        genreRuns.length;
      const avgRoyalties =
        genreRuns.reduce(
          (sum, entry) =>
            sum +
            entry.result.state.releasedAlbums.reduce(
              (rSum, album) => rSum + album.totalRoyalties,
              0,
            ),
          0,
        ) / genreRuns.length;
      expect(avgAlbums).toBeGreaterThanOrEqual(4);
      expect(avgShows).toBeGreaterThanOrEqual(20);
      expect(avgRoyalties).toBeGreaterThan(20_000);
    }

    const endingTitles = new Set(
      allResults.map((entry) => entry.result.state.endingSummary?.title),
    );
    expect(endingTitles.size).toBeGreaterThanOrEqual(4);
  }, 30_000);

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
