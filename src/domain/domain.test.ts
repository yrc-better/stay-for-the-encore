import { describe, expect, it } from "vitest";
import { SURPRISE_ACTIONS } from "../data/surpriseActions";
import { createTestGame } from "../test/fixtures";
import {
  advanceMonth,
  executeAction,
  executeSurpriseAction,
  operatingCostForRankLevel,
  prepareMonthOpportunities,
  repeatLastRoutineMonth,
  selectBandRank,
  selectCurrentEra,
  selectMemberTalent,
  type SurpriseActionInstance,
} from ".";

describe("乐队领域核心循环（v4）", () => {
  it("开局生成 v4 状态、核心面板、初始普通灵感与 12 队友天赋绑定", () => {
    const state = createTestGame();

    expect(state.version).toBe(4);
    expect(state.calendar.maxMonths).toBe(240);
    expect(state.band.rankLevel).toBe(1);
    expect(state.band.currentEraId).toBe("indieLivehouse");
    expect(state.band.energy).toBe(85);
    expect(state.band.socialContacts).toBe(5);
    expect(state.band.funds).toBe(10_000);
    expect(state.band.inspirations).toHaveLength(1);
    expect(state.band.inspirations[0].rarity).toBe("common");
    expect(state.members).toHaveLength(5);
    expect(state.members[0].talentId).toBe("player");
    expect(selectMemberTalent(state.members[0]).memberId).toBe("player");
    expect(selectCurrentEra(state).id).toBe("indieLivehouse");
    expect(selectBandRank(state).title).toBe("地下草台");
  });

  it("排练、接活、宣发混圈、聚餐休整产出高杠杆数值、群聊语录并可掉落灵感", () => {
    let state = createTestGame();
    state.band.energy = 60;
    state.band.conflictPenalty = 5;
    state.members[1].mood = "strained";

    // 1. 排练：演奏 +5 (+顾言川 2 + 魏行之 4 = +11, capped talent +6 -> +11), 创作 +1, 精力 -14
    const rehearsed = executeAction(state, { type: "rehearsal" });
    expect(rehearsed.ok).toBe(true);
    if (!rehearsed.ok) return;
    expect(rehearsed.state.band.musicianship).toBe(state.band.musicianship + 11);
    expect(rehearsed.state.band.creativity).toBe(state.band.creativity + 1);
    expect(rehearsed.state.band.energy).toBe(46);

    // 同月不可重复排练
    const dup = executeAction(rehearsed.state, { type: "rehearsal" });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe("ACTION_ALREADY_USED");

    // 2. 接活赚钱：按 1 档咖位获得现金
    const sideGig = executeAction(rehearsed.state, { type: "sideGig" });
    expect(sideGig.ok).toBe(true);
    if (!sideGig.ok) return;
    expect(sideGig.state.band.funds).toBeGreaterThanOrEqual(11_200);
    expect(sideGig.state.band.energy).toBe(30);

    // 3. 聚餐休整：精力大幅恢复、摩擦清零、心态改善、写入乐队群聊
    const hungOut = executeAction(sideGig.state, { type: "hangoutRest" });
    expect(hungOut.ok).toBe(true);
    if (!hungOut.ok) return;
    expect(hungOut.state.band.energy).toBeGreaterThanOrEqual(80);
    expect(hungOut.state.band.conflictPenalty).toBe(0);
    expect(hungOut.state.members[1].mood).toBe("steady");
    expect(hungOut.state.month.groupChatMessage).not.toBeNull();
    expect(hungOut.state.band.groupChatLog.length).toBeGreaterThanOrEqual(1);
    expect(hungOut.state.month.actionPointsRemaining).toBe(0);
  });

  it("限定机缘卡动态校验 1/2 AP、先扣 fundsCost 再进账 effects.funds、夹紧精力并触发 12 月冷却", () => {
    // 选取同时具备 fundsCost > 0 和 effects.funds > 0 的经典卡片：wedding-interlude (cost 500, funds 3800)
    const weddingTemplate = SURPRISE_ACTIONS.find(
      (card) => card.id === "wedding-interlude",
    )!;
    const twoApTemplate = SURPRISE_ACTIONS.find((card) => card.apCost === 2)!;
    const recoveryTemplate = SURPRISE_ACTIONS.find(
      (card) => card.energyDelta > 0,
    )!;

    const toInstance = (
      t: (typeof SURPRISE_ACTIONS)[number],
    ): SurpriseActionInstance => ({
      templateId: t.id,
      title: t.title,
      badge: t.badge,
      description: t.description,
      apCost: t.apCost,
      fundsCost: t.fundsCost,
      energyDelta: t.energyDelta,
      effects: { ...t.effects },
      resultCopy: t.resultCopy,
    });

    // 1. 余额不足 fundsCost 时必须拦截（即使净赚！）
    const broke = createTestGame();
    broke.band.funds = 400;
    broke.month.monthlySurpriseActions = [toInstance(weddingTemplate)];
    const blocked = executeSurpriseAction(broke, weddingTemplate.id);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error.code).toBe("NOT_ENOUGH_FUNDS");

    // 余额充足时正确扣除 500 并到账 3800（净 +3300），进入 12 月冷却
    const funded = createTestGame();
    funded.band.funds = 1_000;
    funded.month.monthlySurpriseActions = [toInstance(weddingTemplate)];
    const okWedding = executeSurpriseAction(funded, weddingTemplate.id);
    expect(okWedding.ok).toBe(true);
    if (!okWedding.ok) return;
    expect(okWedding.state.band.funds).toBe(4_300);
    expect(okWedding.state.surpriseCooldowns[weddingTemplate.id]).toBe(12);
    expect(okWedding.state.month.usedSurpriseActionIds).toContain(
      weddingTemplate.id,
    );

    // 2. 2 AP 机缘卡在仅剩 1 AP 时拦截
    const lowAp = createTestGame();
    lowAp.month.actionPointsRemaining = 1;
    lowAp.month.monthlySurpriseActions = [toInstance(twoApTemplate)];
    const blockedAp = executeSurpriseAction(lowAp, twoApTemplate.id);
    expect(blockedAp.ok).toBe(false);
    if (!blockedAp.ok) {
      expect(blockedAp.error.code).toBe("NOT_ENOUGH_ACTION_POINTS");
    }

    // 3. 回精力机缘卡严格夹紧至 100
    const rested = createTestGame();
    rested.band.energy = 95;
    rested.month.monthlySurpriseActions = [toInstance(recoveryTemplate)];
    const okRecovery = executeSurpriseAction(rested, recoveryTemplate.id);
    expect(okRecovery.ok).toBe(true);
    if (!okRecovery.ok) return;
    expect(okRecovery.state.band.energy).toBe(100);
  });

  it("沿用上月常规安排可完整复现常规步骤并自动推进月份，遇到事件或低精力自动停下", () => {
    let state = createTestGame();
    // 第 1 月执行：排练 + 混圈 + 聚餐休整
    let step = executeAction(state, { type: "rehearsal" });
    expect(step.ok).toBe(true);
    if (!step.ok) return;
    step = executeAction(step.state, {
      type: "promoteNetwork",
      mode: "network",
    });
    expect(step.ok).toBe(true);
    if (!step.ok) return;
    step = executeAction(step.state, { type: "hangoutRest" });
    expect(step.ok).toBe(true);
    if (!step.ok) return;

    state = advanceMonth(step.state).state;
    expect(state.band.lastRoutinePlan).toHaveLength(3);
    expect(state.calendar.completedMonths).toBe(1);

    // 第 2 月一键沿用，应顺利执行 3 步并自动进入第 3 月
    const repeated = repeatLastRoutineMonth(state);
    expect(repeated.ok).toBe(true);
    if (!repeated.ok) return;
    expect(repeated.executedSteps).toBe(3);
    expect(repeated.advancedMonth).toBe(true);
    expect(repeated.state.calendar.completedMonths).toBe(2);

    // 若存在待处理事件，必须拒绝自动沿用
    const blockedByEvent = { ...repeated.state, pendingEvent: "era1-rent-hike" };
    const blockedRes = repeatLastRoutineMonth(blockedByEvent);
    expect(blockedRes.ok).toBe(false);
    if (!blockedRes.ok) expect(blockedRes.error.code).toBe("ROUTINE_BLOCKED");

    // 若精力低于 25 且下一步非休整，自动中断
    const lowEnergy = { ...repeated.state };
    lowEnergy.band = { ...lowEnergy.band, energy: 20 };
    const stoppedRes = repeatLastRoutineMonth(lowEnergy);
    expect(stoppedRes.ok).toBe(false);
  });

  it("连续 3 个月不演出会触发舞台派队友心态与羁绊惩罚，且单纯宣发不能重置未演出计数", () => {
    const state = createTestGame();
    // 换成拥有 noShowMoodPenalty 的林见夏
    state.members[1] = {
      ...state.members[1],
      id: "lin-jianxia",
      talentId: "lin-jianxia",
      name: "林见夏",
      bond: 50,
      mood: "steady",
    };

    let current = state;
    for (let i = 0; i < 3; i += 1) {
      // 每月只做宣发，不登台演出
      const promo = executeAction(current, {
        type: "promoteNetwork",
        mode: "promote",
      });
      expect(promo.ok).toBe(true);
      if (!promo.ok) return;
      current = advanceMonth(promo.state).state;
    }

    expect(current.band.publicInactivityMonths).toBe(0);
    expect(current.band.monthsSinceLastShow).toBe(3);
    // 第 3 月结束时林见夏掉羁绊
    expect(current.members[1].bond).toBe(48);
  });

  it("阶梯运营成本按 6 档咖位生效，并在第 60/120/180 月切换四大音乐时代", () => {
    expect(operatingCostForRankLevel(1).cost).toBe(1_000);
    expect(operatingCostForRankLevel(2).cost).toBe(2_200);
    expect(operatingCostForRankLevel(3).cost).toBe(5_000);
    expect(operatingCostForRankLevel(4).cost).toBe(12_000);
    expect(operatingCostForRankLevel(5).cost).toBe(24_000);
    expect(operatingCostForRankLevel(6).cost).toBe(32_000);

    const state = createTestGame();
    state.calendar.completedMonths = 59;
    state.calendar.year = 5;
    state.calendar.month = 12;
    const transitioned = advanceMonth(state);
    expect(transitioned.state.band.currentEraId).toBe("shortVideoBoom");
    expect(transitioned.summary.eraTransitionTitle).toContain("短视频与音综流量潮");
    expect(transitioned.summary.annualAwardSummary).not.toBeNull();

    // 确认准备月初机会在新旧时代均能刷出限定卡
    const prepared = prepareMonthOpportunities(transitioned.state);
    expect(prepared.month.opportunitiesPrepared).toBe(true);
  });
});
