import { describe, expect, it } from "vitest";
import { createTestGame } from "../test/fixtures";
import {
  buyEquipment,
  equipmentModifier,
  prepareMonthOpportunities,
} from "./career";

function preparedForSeed(
  seed: number,
  overrides: {
    genre?: "pop" | "indie" | "punk" | "metal";
    socialContacts?: number;
    rankLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    eraId?: "indieLivehouse" | "shortVideoBoom" | "festivalRevival" | "aiAndLegacy";
  } = {},
) {
  const game = createTestGame();
  const spreadSeed = Math.imul(seed, 2_654_435_761) >>> 0;
  game.rng = { seed: spreadSeed, state: spreadSeed, draws: 0 };
  game.band.unlockedVenueLevel = 5;
  game.band.popularity = 100;
  if (overrides.genre) game.band.genre = overrides.genre;
  if (overrides.socialContacts !== undefined) {
    game.band.socialContacts = overrides.socialContacts;
  }
  if (overrides.rankLevel !== undefined) {
    game.band.rankLevel = overrides.rankLevel;
  }
  if (overrides.eraId !== undefined) {
    game.band.currentEraId = overrides.eraId;
  }
  return prepareMonthOpportunities(game);
}

describe("月初职业机会与限定机缘卡（v4）", () => {
  it("同一存档随机状态生成完全一致的持久化机会与限定机缘卡", () => {
    const first = preparedForSeed(77);
    const second = preparedForSeed(77);

    expect(first.month.performanceInvitations).toEqual(
      second.month.performanceInvitations,
    );
    expect(first.month.commercialOffers).toEqual(
      second.month.commercialOffers,
    );
    expect(first.month.contractOffers).toEqual(second.month.contractOffers);
    expect(first.month.monthlySurpriseActions).toEqual(
      second.month.monthlySurpriseActions,
    );
    expect(first.rng).toEqual(second.rng);
  });

  it("邀请数量覆盖零至三且限定机缘卡数量在 0-2 之间（首月保证 1-2 张）", () => {
    const counts = Array.from(
      { length: 240 },
      (_, index) =>
        preparedForSeed(index + 1).month.performanceInvitations.length,
    );
    const month1SurpriseCounts = Array.from(
      { length: 80 },
      (_, index) =>
        preparedForSeed(index + 1).month.monthlySurpriseActions.length,
    );

    expect(Math.min(...counts)).toBe(0);
    expect(Math.max(...counts)).toBe(3);
    expect(counts.every((count) => count >= 0 && count <= 3)).toBe(true);
    expect(Math.min(...month1SurpriseCounts)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...month1SurpriseCounts)).toBeLessThanOrEqual(2);
  });

  it("生成后再次准备不会重抽机会或推进随机种子", () => {
    const first = preparedForSeed(42);
    const second = prepareMonthOpportunities(first);

    expect(second).toBe(first);
  });

  it("人脉提升演出邀约与商业合作报酬，流行合作高20%，独立合作频次更低，金属设备修正×1.5", () => {
    let popOffers = 0;
    let indieOffers = 0;
    let popPayoutSum = 0;
    let punkPayoutSum = 0;
    let punkOffers = 0;
    let highContactInvites = 0;
    let zeroContactInvites = 0;

    for (let seed = 1; seed <= 120; seed += 1) {
      const pop = preparedForSeed(seed, { genre: "pop", socialContacts: 0 });
      const indie = preparedForSeed(seed, { genre: "indie", socialContacts: 0 });
      const punk = preparedForSeed(seed, { genre: "punk", socialContacts: 0 });
      const highContacts = preparedForSeed(seed, {
        genre: "indie",
        socialContacts: 80,
      });

      popOffers += pop.month.commercialOffers.length;
      indieOffers += indie.month.commercialOffers.length;
      punkOffers += punk.month.commercialOffers.length;
      popPayoutSum += pop.month.commercialOffers.reduce((s, o) => s + o.payout, 0);
      punkPayoutSum += punk.month.commercialOffers.reduce((s, o) => s + o.payout, 0);
      highContactInvites += highContacts.month.performanceInvitations.length;
      zeroContactInvites += indie.month.performanceInvitations.length;
    }

    expect(popOffers).toBeGreaterThan(indieOffers);
    expect(popPayoutSum / popOffers).toBeGreaterThan(
      (punkPayoutSum / punkOffers) * 1.12,
    );
    expect(highContactInvites).toBeGreaterThan(zeroContactInvites);

    // 金属设备修正倍率 ×1.5
    const metal = createTestGame();
    metal.band.genre = "metal";
    metal.band.funds = 50_000;
    const upgradedMetal = buyEquipment(metal, "guitar", "professional");
    expect(upgradedMetal.ok).toBe(true);
    if (upgradedMetal.ok) {
      expect(equipmentModifier(upgradedMetal.state, "performanceCheckBonus")).toBe(
        3,
      );
    }

    const indie = createTestGame();
    indie.band.genre = "indie";
    indie.band.funds = 50_000;
    const upgradedIndie = buyEquipment(indie, "guitar", "professional");
    expect(upgradedIndie.ok).toBe(true);
    if (upgradedIndie.ok) {
      expect(equipmentModifier(upgradedIndie.state, "performanceCheckBonus")).toBe(
        2,
      );
    }
  });
});
