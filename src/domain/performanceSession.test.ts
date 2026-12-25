import { describe, expect, it } from "vitest";
import { LIVE_SHOW_MOMENTS } from "../data/liveMoments";
import { loadGame, saveGame, type StorageLike } from "../persistence";
import { createTestGame } from "../test/fixtures";
import {
  choosePerformanceApproach,
  executeAction,
  finishPerformanceSession,
  resolvePerformanceMoment,
  startPerformanceSession,
  type GameState,
  type PerformancePlan,
} from ".";

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}

function invitedPlan(overrides: Partial<PerformancePlan> = {}): PerformancePlan {
  return {
    kind: "invited",
    venueLevel: 1,
    fee: 3_000,
    basePopularity: 2,
    actionPointCost: 2,
    title: "地下 Livehouse 首演",
    ...overrides,
  };
}

function createBandWithAlbum(seed = 42): GameState {
  const game = createTestGame();
  game.rng = { seed, state: seed, draws: 0 };
  game.band.funds = 20_000;
  game.releasedAlbums = [
    {
      id: "album-1",
      title: "潮汐来信",
      coverId: "indie-stage-light",
      quality: 4,
      releasedInMonth: 1,
      listeners: 20_000,
      grossRevenue: 18_000,
      netRevenue: 13_000,
      direction: "artistic",
      criticScore: 8.4,
      criticBlurb: "克制而真挚的首专。",
      royaltyMonthsRemaining: 6,
      totalRoyalties: 4_000,
    },
  ];
  return game;
}

describe("3 步互动现场演出与 Encore 返场状态机", () => {
  it("完整走通 approach -> moment -> encore -> settled，并支持中段存档无损恢复", () => {
    const storage = new MemoryStorage();
    const initial = createBandWithAlbum(101);
    const plan = invitedPlan({ upfrontCost: 1_000 });

    const started = startPerformanceSession(initial, plan);
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.session.stage).toBe("approach");
    expect(started.state.month.actionPointsRemaining).toBe(1);
    expect(started.state.band.funds).toBe(19_000);

    // 演出进行中不能重复开启或执行单步演出
    const duplicate = executeAction(started.state, {
      type: "performance",
      plan,
    });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.error.code).toBe("PERFORMANCE_IN_PROGRESS");
    }

    // 中途保存并重新加载
    expect(saveGame(started.state, storage)).toEqual({ ok: true });
    const loadedApproach = loadGame(storage);
    expect(loadedApproach.status).toBe("loaded");
    if (loadedApproach.status !== "loaded") return;

    const approached = choosePerformanceApproach(
      loadedApproach.state,
      "steadySetlist",
    );
    expect(approached.ok).toBe(true);
    if (!approached.ok) return;
    expect(approached.session.stage).toBe("moment");
    expect(approached.session.momentId).not.toBeNull();
    expect(approached.session.momentOptions).toHaveLength(2);
    expect(
      LIVE_SHOW_MOMENTS.some((m) => m.id === approached.session.momentId),
    ).toBe(true);

    // 再次中段保存并在 moment 阶段恢复
    expect(saveGame(approached.state, storage)).toEqual({ ok: true });
    const loadedMoment = loadGame(storage);
    expect(loadedMoment.status).toBe("loaded");
    if (loadedMoment.status !== "loaded") return;

    const optionId = approached.session.momentOptions[0].id;
    const resolved = resolvePerformanceMoment(loadedMoment.state, optionId);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.session.stage).toBe("encore");
    expect(resolved.session.preliminaryRating).not.toBeNull();
    expect(resolved.session.momentOutcomeText).toBeTruthy();

    // 见好就收（不返场）
    const finished = finishPerformanceSession(resolved.state, false);
    expect(finished.ok).toBe(true);
    if (!finished.ok) return;
    expect(finished.session.stage).toBe("settled");
    expect(finished.state.month.activePerformance).toBeNull();
    expect(finished.state.month.usedActions).toContain("performance");
    expect(finished.state.month.hadPublicActivity).toBe(true);
    expect(finished.state.performanceRecords).toHaveLength(1);
    expect(finished.state.performanceRecords[0].encoreAttempted).toBe(false);
    expect(finished.feedback?.actionId).toBe("performance");
  });

  it("强推新专曲目在稳定发挥及以上时为最新专辑延长 3 个月长尾版税", () => {
    const noAlbum = createTestGame();
    const startNoAlbum = startPerformanceSession(noAlbum, invitedPlan());
    expect(startNoAlbum.ok).toBe(true);
    if (!startNoAlbum.ok) return;
    const rejected = choosePerformanceApproach(
      startNoAlbum.state,
      "promoteAlbum",
    );
    expect(rejected.ok).toBe(false);

    const withAlbum = createBandWithAlbum(7);
    const started = startPerformanceSession(withAlbum, invitedPlan());
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    const approached = choosePerformanceApproach(started.state, "promoteAlbum");
    expect(approached.ok).toBe(true);
    if (!approached.ok) return;
    const resolved = resolvePerformanceMoment(
      approached.state,
      approached.session.momentOptions[0].id,
    );
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    const finished = finishPerformanceSession(resolved.state, false);
    expect(finished.ok).toBe(true);
    if (!finished.ok) return;

    expect(finished.state.releasedAlbums[0].royaltyMonthsRemaining).toBe(9);
  });

  it("高危即兴炸场在沸腾/传奇评价下带来 +25% 演出报酬", () => {
    const game = createBandWithAlbum(88);
    game.members.forEach((member) => {
      member.stats.professional = 85;
      member.stats.performance = 85;
      member.stats.belonging = 85;
    });
    const plan = invitedPlan({ fee: 4_000, basePopularity: 4 });
    const started = startPerformanceSession(game, plan);
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    const approached = choosePerformanceApproach(
      started.state,
      "improvisedRisk",
    );
    expect(approached.ok).toBe(true);
    if (!approached.ok) return;
    const resolved = resolvePerformanceMoment(
      approached.state,
      approached.session.momentOptions[0].id,
    );
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    const finished = finishPerformanceSession(resolved.state, false);
    expect(finished.ok).toBe(true);
    if (!finished.ok) return;

    const record = finished.state.performanceRecords[0];
    expect(["crowdIgnited", "legendary"]).toContain(record.rating);
    const expectedBase =
      record.rating === "legendary" ? 4_000 * 1.5 : 4_000 * 1.2;
    expect(record.grossPayment).toBe(Math.round(expectedBase * 1.25));
  });

  it("Encore 返场会消耗额外状态，并可分别触发成功升档与失败降档", () => {
    let sawSuccess = false;
    let sawFailure = false;

    for (let seed = 1; seed <= 80 && (!sawSuccess || !sawFailure); seed += 1) {
      const game = createBandWithAlbum(seed);
      game.band.genre = "punk";
      game.band.unlockedVenueLevel = 2;
      const started = startPerformanceSession(
        game,
        invitedPlan({ venueLevel: 2, fee: 6_000, basePopularity: 2 }),
      );
      if (!started.ok) continue;
      const approached = choosePerformanceApproach(
        started.state,
        "steadySetlist",
      );
      if (!approached.ok) continue;
      const resolved = resolvePerformanceMoment(
        approached.state,
        approached.session.momentOptions[0].id,
      );
      if (!resolved.ok || resolved.session.stage !== "encore") continue;

      const preRating = resolved.session.preliminaryRating!;
      const finished = finishPerformanceSession(resolved.state, true);
      if (!finished.ok) continue;

      const record = finished.state.performanceRecords[0];
      expect(record.encoreAttempted).toBe(true);
      // 常规降 1 级 + Encore 额外降 1 级 -> normal 降为 tired/awful
      expect(["tired", "awful"]).toContain(finished.state.members[0].status);

      if (record.encoreSucceeded === true) {
        sawSuccess = true;
        expect(finished.session.encoreSucceeded).toBe(true);
        if (preRating !== "legendary") {
          expect(record.rating).not.toBe(preRating);
        }
      } else if (record.encoreSucceeded === false) {
        sawFailure = true;
        expect(finished.session.encoreSucceeded).toBe(false);
        expect(record.rating).not.toBe(preRating);
      }
    }

    expect(sawSuccess).toBe(true);
    expect(sawFailure).toBe(true);
  });

  it("发生演出事故时跳过返场阶段直接结算", () => {
    const game = createTestGame();
    game.band.unlockedVenueLevel = 5;
    game.members.forEach((member) => {
      member.stats.professional = 10;
      member.stats.performance = 10;
      member.stats.belonging = 10;
      member.status = "awful";
    });
    const plan = invitedPlan({
      venueLevel: 5,
      fee: 100_000,
      basePopularity: 10,
      actionPointCost: 3,
    });
    const started = startPerformanceSession(game, plan);
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    const approached = choosePerformanceApproach(
      started.state,
      "improvisedRisk",
    );
    expect(approached.ok).toBe(true);
    if (!approached.ok) return;
    const resolved = resolvePerformanceMoment(
      approached.state,
      approached.session.momentOptions[0].id,
    );
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;

    expect(resolved.session.stage).toBe("settled");
    expect(resolved.session.preliminaryRating).toBe("accident");
    expect(resolved.state.month.activePerformance).toBeNull();
    expect(resolved.state.performanceRecords[0].rating).toBe("accident");
    expect(resolved.feedback?.actionId).toBe("performance");
  });
});
