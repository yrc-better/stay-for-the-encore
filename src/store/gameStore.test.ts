import { describe, expect, it } from "vitest";
import { CANDIDATES_BY_ROLE } from "../data";
import { candidateToMemberSeed } from "../test/fixtures";
import { createGameStore } from "./gameStore";

const members = [
  candidateToMemberSeed(CANDIDATES_BY_ROLE.leadGuitar[0]),
  candidateToMemberSeed(CANDIDATES_BY_ROLE.bass[0]),
  candidateToMemberSeed(CANDIDATES_BY_ROLE.drums[0]),
  candidateToMemberSeed(CANDIDATES_BY_ROLE.keyboard[0]),
];

describe("game store v4 完整入口", () => {
  it("支持立项发单曲、开盲盒确认、原生时代事件与限定机缘卡", () => {
    const store = createGameStore(null);
    const initial = store.getState().startNewGame({
      bandName: "潮汐背面",
      genre: "indie",
      protagonist: { name: "陈默", avatarId: "player-midnight" },
      selectedMembers: members,
      seed: 42,
      gameId: "store-v4-test",
      createdAt: "2026-07-16T00:00:00.000Z",
    });

    // Month 1: 准备月初机会（刷出 1-2 张限定机缘卡）
    store.getState().prepareEvent(["era1-rent-hike"]);
    expect(
      store.getState().game?.month.monthlySurpriseActions.length,
    ).toBeGreaterThanOrEqual(1);

    // 立项单曲
    const starterInspId = initial.band.inspirations[0].instanceId;
    const started = store.getState().startWork({
      kind: "single",
      workingTitle: "首单测试",
      direction: "artistic",
      leadWriterMemberId: initial.members[1].id,
      inspirationInstanceIds: [starterInspId],
    });
    expect(started?.ok).toBe(true);

    // 排练 + 聚餐休整 -> 推到第 2 月
    expect(store.getState().performAction({ type: "rehearsal" })?.ok).toBe(true);
    expect(store.getState().performAction({ type: "hangoutRest" })?.ok).toBe(
      true,
    );
    store.getState().endMonth();

    // 第 2 月推进单曲并 0 AP 发行开盲盒
    expect(store.getState().advanceWork()?.ok).toBe(true);
    const released = store.getState().releaseWork({
      title: "首单上线",
      coverId: "indie-stage-light",
    });
    expect(released?.ok).toBe(true);
    expect(store.getState().game?.pendingReleaseWorkId).toBe(
      released?.ok ? released.work.id : null,
    );
    store.getState().acknowledgeReleaseBlindBox();
    expect(store.getState().game?.pendingReleaseWorkId).toBeNull();

    // 准备并结算原生 v4 时代事件 era1-rent-hike
    let pending = store.getState().prepareEvent(["era1-rent-hike"]);
    while (pending === null && (store.getState().game?.calendar.completedMonths ?? 0) < 4) {
      store.getState().endMonth();
      pending = store.getState().prepareEvent(["era1-rent-hike"]);
    }
    expect(pending).toBe("era1-rent-hike");
    const fundsBefore = store.getState().game!.band.funds;
    const resolved = store.getState().resolveEvent({
      eventId: "era1-rent-hike",
      choiceId: "era1-rent-hike-renew",
    });
    expect(resolved?.ok).toBe(true);
    expect(store.getState().game?.band.funds).toBe(fundsBefore - 1_200);
    expect(store.getState().lastError).toBeNull();
  });

  it("支持一键速演、3 步 Encore 演出会话、一键沿用上月安排与年度盘点确认", () => {
    const store = createGameStore(null);
    store.getState().startNewGame({
      bandName: "潮汐背面",
      genre: "indie",
      protagonist: { name: "陈默", avatarId: "player-midnight" },
      selectedMembers: members,
      seed: 101,
      gameId: "store-live-v4",
      createdAt: "2026-07-16T00:00:00.000Z",
    });

    // 3 步 Encore 演出
    const started = store.getState().startPerformanceSession({
      kind: "invited",
      venueLevel: 1,
      fee: 3_000,
      basePopularity: 2,
      actionPointCost: 2,
      title: "地下酒吧演出",
    });
    expect(started?.ok).toBe(true);
    expect(store.getState().choosePerformanceApproach("steadySetlist")?.ok).toBe(
      true,
    );
    const options =
      store.getState().game?.month.activePerformance?.momentOptions ?? [];
    expect(options).toHaveLength(2);
    expect(store.getState().resolvePerformanceMoment(options[0].id)?.ok).toBe(
      true,
    );
    if (store.getState().game?.month.activePerformance?.stage === "encore") {
      expect(store.getState().finishPerformanceSession(true)?.ok).toBe(true);
    }
    expect(store.getState().game?.performanceRecords).toHaveLength(1);
    expect(store.getState().lastFeedback?.actionId).toBe("liveShow");

    // 下一月走一键速演
    store.getState().endMonth();
    const quick = store.getState().quickPerform({
      kind: "invited",
      venueLevel: 1,
      fee: 2_500,
      basePopularity: 2,
      actionPointCost: 2,
      title: "速演场次",
    });
    expect(quick?.ok).toBe(true);
    expect(store.getState().game?.performanceRecords).toHaveLength(2);

    // 下一月记录常规安排，再下一月一键沿用
    store.getState().endMonth();
    expect(store.getState().performAction({ type: "rehearsal" })?.ok).toBe(true);
    expect(store.getState().performAction({ type: "hangoutRest" })?.ok).toBe(
      true,
    );
    store.getState().endMonth();

    const repeated = store.getState().repeatLastRoutineMonth();
    expect(repeated?.ok).toBe(true);
    expect(repeated?.ok && repeated.advancedMonth).toBe(true);

    // 推到第 12 月末验证年度盘点与确认
    while ((store.getState().game?.calendar.completedMonths ?? 0) < 12) {
      store.getState().endMonth();
    }
    expect(store.getState().game?.pendingAnnualRecap).not.toBeNull();
    store.getState().acknowledgeAnnualRecap();
    expect(store.getState().game?.pendingAnnualRecap).toBeNull();
  });
});
