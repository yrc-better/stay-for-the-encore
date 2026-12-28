import { describe, expect, it } from "vitest";
import { CANDIDATES } from "../data/candidates";
import {
  advanceMonth,
  calculateBandAttributes,
  calculateBandChemistry,
  createInitialGameState,
  estimatePerformanceRisk,
  executeAction,
  summarizeBandChemistryBonuses,
  type MemberSeed,
} from ".";

function candidateToSeed(id: string): MemberSeed {
  const candidate = CANDIDATES.find((item) => item.id === id);
  if (!candidate) {
    throw new Error(`Missing candidate ${id}`);
  }
  return {
    id: candidate.id,
    name: candidate.name,
    age: candidate.age,
    role: candidate.role,
    avatarId: candidate.id,
    biography: candidate.biography,
    quote: candidate.quote,
    traits: candidate.tags.map((tag) => tag.label),
    talentId: candidate.id,
    initialBond: candidate.stats.belonging,
  };
}

function makeBand(memberIds: [string, string, string, string], seed = 100) {
  return createInitialGameState({
    bandName: "化学反应乐队",
    genre: "indie",
    protagonist: { name: "队长", avatarId: "player-midnight" },
    selectedMembers: memberIds.map(candidateToSeed),
    seed,
    gameId: `chem-${seed}`,
    createdAt: "2026-07-16T00:00:00.000Z",
  });
}

describe("乐队化学反应系统（v4）", () => {
  it("准确识别五种双人共鸣词条，且单个拥有双标签的成员不会自我触发", () => {
    const ironAndFriends = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "wei-xingzhi",
      "chen-xingyao",
    ]);
    expect(
      calculateBandChemistry(ironAndFriends.members).map((trait) => trait.name),
    ).toEqual(["铁壁合奏", "老友压舱"]);

    const creativeAndViral = makeBand([
      "zhou-jibai",
      "shen-anning",
      "han-zimo",
      "lu-sixian",
    ]);
    expect(
      calculateBandChemistry(creativeAndViral.members).map((trait) => trait.name),
    ).toEqual(["双脑共振", "流量雷达"]);

    const stageOnly = makeBand([
      "lin-jianxia",
      "xu-zhiyao",
      "su-tang",
      "song-qinghe",
    ]);
    expect(
      calculateBandChemistry(stageOnly.members).map((trait) => trait.name),
    ).toEqual(["台风核爆"]);
  });

  it("当无双人共鸣触发且覆盖至少三种不同原型时激活兜底词条「极致磨合」", () => {
    const balanced = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "su-tang",
      "lu-sixian",
    ]);
    const traits = calculateBandChemistry(balanced.members);
    expect(traits.map((trait) => trait.name)).toEqual(["极致磨合"]);
    expect(summarizeBandChemistryBonuses(balanced.members)).toMatchObject({
      performanceCheck: 2,
      albumCreativity: 1,
      statusRecoveryBonus: 1,
    });

    const emptyTraits = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "su-tang",
      "lu-sixian",
    ]);
    emptyTraits.members.forEach((member) => {
      member.traits = [];
    });
    expect(calculateBandChemistry(emptyTraits.members)).toEqual([]);
  });

  it("老友压舱减半冲突惩罚并在聚餐休整中提供额外羁绊", () => {
    const state = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "wei-xingzhi",
      "chen-xingyao",
    ]);
    state.band.conflictPenalty = 10;

    const withChemistry = calculateBandAttributes(state.members, state.band);
    const baselineMembers = state.members.map((member) => ({
      ...member,
      traits: [],
    }));
    const withoutChemistry = calculateBandAttributes(
      baselineMembers,
      state.band,
    );

    expect(withChemistry.teamSpirit - withoutChemistry.teamSpirit).toBeCloseTo(
      5,
      1,
    );

    const bondBefore = state.members[1].bond;
    const hungOut = executeAction(state, { type: "hangoutRest" });
    expect(hungOut.ok).toBe(true);
    if (!hungOut.ok) return;
    // 基础 +5 + 许知遥(+4) + 陈星遥(+2) + 主角(+1) = +12 (capped talent 7) + 老友压舱(+1)
    expect(hungOut.state.members[1].bond - bondBefore).toBeGreaterThanOrEqual(
      12,
    );
    expect(hungOut.state.band.conflictPenalty).toBe(0);
  });

  it("流量雷达提升宣发人气与混圈人脉获取", () => {
    const state = makeBand(
      ["zhou-jibai", "shen-anning", "han-zimo", "lu-sixian"],
      1456,
    );
    const popBefore = state.band.popularity;
    const promoted = executeAction(state, {
      type: "promoteNetwork",
      mode: "promote",
    });
    expect(promoted.ok).toBe(true);
    if (!promoted.ok) return;
    // 基础 +6 + 流量雷达 +1 = +7
    expect(promoted.state.band.popularity - popBefore).toBe(7);

    const contactsBefore = state.band.socialContacts;
    const networked = executeAction(state, {
      type: "promoteNetwork",
      mode: "network",
    });
    expect(networked.ok).toBe(true);
    if (!networked.ok) return;
    // 基础 +12 * 1.5 = +18
    expect(networked.state.band.socialContacts - contactsBefore).toBeGreaterThanOrEqual(
      18,
    );
  });

  it("台风核爆反映在演出风险预测中", () => {
    const state = makeBand([
      "lin-jianxia",
      "xu-zhiyao",
      "su-tang",
      "song-qinghe",
    ]);
    const plan = {
      kind: "invited" as const,
      venueLevel: 1 as const,
      fee: 2_000,
      basePopularity: 2,
    };
    const withStage = estimatePerformanceRisk(state, plan);

    const noTraits = {
      ...state,
      members: state.members.map((member) => ({ ...member, traits: [] })),
    };
    const baseline = estimatePerformanceRisk(noTraits, plan);

    expect(withStage.difference - baseline.difference).toBeCloseTo(3, 1);
  });

  it("极致磨合在低精力月末帮助全队多恢复精力", () => {
    const balanced = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "su-tang",
      "lu-sixian",
    ]);
    balanced.band.energy = 30;
    balanced.month.actionPointsRemaining = 0;

    const baseline = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "su-tang",
      "lu-sixian",
    ]);
    baseline.members.forEach((m) => {
      m.traits = [];
    });
    baseline.band.energy = 30;
    baseline.month.actionPointsRemaining = 0;

    const nextBalanced = advanceMonth(balanced);
    const nextBaseline = advanceMonth(baseline);

    expect(nextBalanced.summary.energyRecoveredBy).toBe(
      nextBaseline.summary.energyRecoveredBy + 8,
    );
  });
});
