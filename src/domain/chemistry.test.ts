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
    stats: {
      professional: candidate.stats.professional,
      creativity: candidate.stats.creation,
      performance: candidate.stats.performance,
      popularity: candidate.stats.heat,
      belonging: candidate.stats.belonging,
    },
  };
}

function makeBand(
  memberIds: [string, string, string, string],
  seed = 100,
) {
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

describe("乐队化学反应系统", () => {
  it("准确识别五种双人共鸣词条，且单个拥有双标签的成员不会自我触发", () => {
    // 顾言川(可靠) + 许知遥(随和/念旧) + 魏行之(自律/可靠) + 陈星遥(善解人意/念旧)
    const ironAndFriends = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "wei-xingzhi",
      "chen-xingyao",
    ]);
    const names1 = calculateBandChemistry(ironAndFriends.members).map(
      (trait) => trait.name,
    );
    expect(names1).toEqual(["铁壁合奏", "老友压舱"]);

    // 周既白(创作脑) + 沈安宁(创作脑/网感敏锐) + 韩子墨(好奇心强/网感敏锐) + 陆思弦(创作脑)
    const creativeAndViral = makeBand([
      "zhou-jibai",
      "shen-anning",
      "han-zimo",
      "lu-sixian",
    ]);
    const names2 = calculateBandChemistry(creativeAndViral.members).map(
      (trait) => trait.name,
    );
    expect(names2).toEqual(["双脑共振", "流量雷达"]);

    // 林见夏(舞台疯子/直率) + 许知遥(随和/念旧) + 苏棠(舞台疯子/大胆) + 宋清和(职业派/细致)
    // 注意：许知遥、宋清和各自有 2 个同组标签，不应各自触发老友压舱或铁壁合奏
    const stageOnly = makeBand([
      "lin-jianxia",
      "xu-zhiyao",
      "su-tang",
      "song-qinghe",
    ]);
    const names3 = calculateBandChemistry(stageOnly.members).map(
      (trait) => trait.name,
    );
    expect(names3).toEqual(["台风核爆"]);
  });

  it("当无双人共鸣触发且覆盖至少三种不同原型时激活兜底词条「极致磨合」", () => {
    // 顾言川(纪律) + 许知遥(老友) + 苏棠(舞台) + 陆思弦(创作)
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

    // 无标签测试夹具不应误触发极致磨合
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

  it("老友压舱减半冲突惩罚并在团建中提供额外归属感", () => {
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

    // 冲突惩罚 10 减半为 5 -> 团魂高 5 点
    expect(withChemistry.teamSpirit - withoutChemistry.teamSpirit).toBeCloseTo(
      5,
      1,
    );

    const belongingBefore = state.members[1].stats.belonging;
    const teamBuilt = executeAction(state, { type: "teamBuilding" });
    expect(teamBuilt.ok).toBe(true);
    if (!teamBuilt.ok) return;
    // 基础 +2 + 老友压舱 +1（正面追加可能再 +1）
    expect(
      teamBuilt.state.members[1].stats.belonging - belongingBefore,
    ).toBeGreaterThanOrEqual(3);
  });

  it("流量雷达提升宣传人气与社交人脉获取", () => {
    const state = makeBand(
      ["zhou-jibai", "shen-anning", "han-zimo", "lu-sixian"],
      1456,
    );
    const promoted = executeAction(state, { type: "promotion" });
    expect(promoted.ok).toBe(true);
    if (!promoted.ok) return;
    // 基础 +2 + 流量雷达 +1 = +3
    expect(promoted.state.band.basePopularity).toBeGreaterThanOrEqual(3);

    const socialized = executeAction(state, { type: "social" });
    expect(socialized.ok).toBe(true);
    if (!socialized.ok) return;
    // 基础 +8 * 1.5 = +12
    expect(socialized.state.band.socialContacts).toBeGreaterThanOrEqual(12);
  });

  it("台风核爆与铁壁合奏反映在演出风险预测中", () => {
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
      basePopularity: 1,
    };
    const withStage = estimatePerformanceRisk(state, plan);

    const noTraits = {
      ...state,
      members: state.members.map((member) => ({ ...member, traits: [] })),
    };
    const baseline = estimatePerformanceRisk(noTraits, plan);

    expect(withStage.difference - baseline.difference).toBeCloseTo(3, 1);
  });

  it("极致磨合在月末帮助疲惫队友多恢复一级状态", () => {
    const balanced = makeBand([
      "gu-yanchuan",
      "xu-zhiyao",
      "su-tang",
      "lu-sixian",
    ]);
    balanced.members[1].status = "awful";

    const next = advanceMonth(balanced);
    // awful -> normal (+2 级恢复)
    expect(next.state.members[1].status).toBe("normal");
    expect(next.summary.teammateStatusRecoveredBy).toBe(2);
  });
});
