import { describe, expect, it } from "vitest";
import {
  advanceMonth,
  calculateBandAttributes,
  createInitialGameState,
  executeAction,
  operatingCostForVenueLevel,
  type Member,
  type MemberSeed,
  type NewGameInput,
} from ".";

const teammateSeeds: MemberSeed[] = [
  {
    id: "guitar",
    name: "吉他手",
    age: 22,
    role: "leadGuitar",
    avatarId: "guitar",
    biography: "",
    quote: "",
    traits: [],
    stats: {
      professional: 70,
      creativity: 60,
      performance: 50,
      popularity: 20,
      belonging: 70,
    },
  },
  {
    id: "bass",
    name: "贝斯手",
    age: 22,
    role: "bass",
    avatarId: "bass",
    biography: "",
    quote: "",
    traits: [],
    stats: {
      professional: 60,
      creativity: 40,
      performance: 40,
      popularity: 10,
      belonging: 60,
    },
  },
  {
    id: "drums",
    name: "鼓手",
    age: 22,
    role: "drums",
    avatarId: "drums",
    biography: "",
    quote: "",
    traits: [],
    stats: {
      professional: 50,
      creativity: 30,
      performance: 60,
      popularity: 30,
      belonging: 50,
    },
  },
  {
    id: "keyboard",
    name: "键盘手",
    age: 22,
    role: "keyboard",
    avatarId: "keyboard",
    biography: "",
    quote: "",
    traits: [],
    stats: {
      professional: 40,
      creativity: 70,
      performance: 30,
      popularity: 40,
      belonging: 40,
    },
  },
];

function newGameInput(overrides: Partial<NewGameInput> = {}): NewGameInput {
  return {
    bandName: "潮汐背面",
    genre: "indie",
    protagonist: {
      name: "陈默",
      avatarId: "player",
    },
    selectedMembers: teammateSeeds,
    seed: 42,
    gameId: "test-game",
    createdAt: "2026-07-16T00:00:00.000Z",
    ...overrides,
  };
}

describe("乐队领域规则（v3）", () => {
  it("按照固定公式计算六项乐队属性", () => {
    const members: Member[] = [
      {
        id: "player",
        name: "主角",
        age: 22,
        role: "leader",
        avatarId: "player",
        biography: "",
        quote: "",
        traits: [],
        stats: {
          professional: 80,
          creativity: 90,
          performance: 70,
          popularity: 50,
          belonging: 80,
        },
        isPlayer: true,
        status: "normal",
        hiddenTags: [],
      },
      ...teammateSeeds.map((seed) => ({
        ...seed,
        role: seed.role,
        isPlayer: false,
        status: "normal" as const,
        hiddenTags: [],
      })),
    ];

    const attributes = calculateBandAttributes(members, {
      basePopularity: 20,
      funds: 12_345,
      conflictPenalty: 5,
      temporaryTeamBonus: 2,
    });

    expect(attributes.musicianship).toBe(54);
    expect(attributes.creativity).toBe(80.8);
    expect(attributes.teamSpirit).toBe(57);
    expect(attributes.stagecraft).toBe(59.4);
    expect(attributes.popularity).toBe(22.5);
    expect(attributes.funds).toBe(12_345);
  });

  it("开局为五人固定阵容、v3 状态和每月三个行动点", () => {
    const state = createInitialGameState(newGameInput());

    expect(state.version).toBe(3);
    expect(state.members).toHaveLength(5);
    expect(state.members[0].stats).toEqual({
      professional: 50,
      creativity: 50,
      performance: 45,
      popularity: 5,
      belonging: 80,
    });
    expect(state.band.funds).toBe(10_000);
    expect(state.band.socialContacts).toBe(0);
    expect(state.band.albumInspirationBonus).toBe(0);
    expect(state.month.actionPointsRemaining).toBe(3);
    expect(state.month.activePerformance).toBeNull();
    expect(state.specialEndingMeta).toBeNull();
  });

  it("行动固定生效，同一行动每月只能执行一次", () => {
    const initial = createInitialGameState(newGameInput());
    const first = executeAction(initial, {
      type: "personalTraining",
      stat: "professional",
    });

    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(first.state.members[0].stats.professional).toBeGreaterThanOrEqual(52);
    expect(first.state.month.actionPointsRemaining).toBe(2);

    const repeated = executeAction(first.state, {
      type: "personalTraining",
      stat: "creativity",
    });
    expect(repeated.ok).toBe(false);
    if (repeated.ok) return;
    expect(repeated.error.code).toBe("ACTION_ALREADY_USED");
  });

  it("不同行动触发差异化正负面追加效果（取代万能 ±¥500）", () => {
    // 个人训练正面 -> 额外 +1 属性（不再加 ¥500）
    const positiveInitial = createInitialGameState(
      newGameInput({ seed: 0, gameId: "positive-extra" }),
    );
    const positive = executeAction(positiveInitial, {
      type: "personalTraining",
      stat: "professional",
    });
    expect(positive.ok).toBe(true);
    if (!positive.ok) return;

    expect(positive.feedback.extra.kind).toBe("positive");
    expect(positive.state.members[0].stats.professional).toBe(53);
    expect(positive.state.band.funds).toBe(10_000);

    // 个人训练负面 -> 主角状态额外下降一级（固定成长保留）
    const negativeInitial = createInitialGameState(
      newGameInput({ seed: 42, gameId: "negative-extra" }),
    );
    const negative = executeAction(negativeInitial, {
      type: "personalTraining",
      stat: "professional",
    });
    expect(negative.ok).toBe(true);
    if (!negative.ok) return;

    expect(negative.feedback.extra.kind).toBe("negative");
    expect(negative.state.members[0].stats.professional).toBe(52);
    expect(negative.state.members[0].status).toBe("awful");
    expect(negative.state.band.funds).toBe(10_000);

    // 排练正面 -> 专辑灵感 +2 与临时团魂 +2
    const rehearsalPos = executeAction(
      createInitialGameState(newGameInput({ seed: 0 })),
      { type: "rehearsal" },
    );
    expect(rehearsalPos.ok).toBe(true);
    if (rehearsalPos.ok) {
      expect(rehearsalPos.feedback.extra.kind).toBe("positive");
      expect(rehearsalPos.state.band.albumInspirationBonus).toBe(2);
      expect(rehearsalPos.state.band.temporaryTeamBonus).toBe(2);
    }

    // 团建正面 -> 清零摩擦并额外归属感 +1
    const teamBase = createInitialGameState(newGameInput({ seed: 0 }));
    teamBase.band.conflictPenalty = 6;
    const teamBuilt = executeAction(teamBase, { type: "teamBuilding" });
    expect(teamBuilt.ok).toBe(true);
    if (teamBuilt.ok) {
      expect(teamBuilt.feedback.extra.kind).toBe("positive");
      expect(teamBuilt.state.band.conflictPenalty).toBe(0);
      expect(teamBuilt.state.members[0].stats.belonging).toBe(83);
    }
  });

  it("主角已经精疲力尽时，兼职负面剧情与实际扣款保持一致", () => {
    const initial = createInitialGameState(
      newGameInput({ seed: 42, gameId: "exhausted-part-time" }),
    );
    initial.members[0].status = "awful";

    const result = executeAction(initial, { type: "partTime" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.feedback.extra.kind).toBe("negative");
    expect(result.feedback.extra.message).toContain("拿出 ¥500");
    expect(result.feedback.extra.message).not.toContain("状态额外下降");
    expect(result.state.band.funds).toBe(12_500);
    expect(result.feedback.effects).toContainEqual({
      target: "band",
      label: "funds",
      amount: -500,
      unit: "currency",
    });
  });

  it("社交行动真实产出人脉，并按概率立刻带来邀约或人脉标签", () => {
    let sawInvite = false;
    let sawCommercial = false;
    let sawTag = false;

    for (let seed = 1; seed <= 80; seed += 1) {
      const initial = createInitialGameState(newGameInput({ seed }));
      const result = executeAction(initial, { type: "social" });
      expect(result.ok).toBe(true);
      if (!result.ok) continue;

      expect(result.state.members[0].stats.popularity).toBe(6);
      expect(result.state.band.socialContacts).toBeGreaterThanOrEqual(8);
      if (result.state.month.performanceInvitations.length > 0) sawInvite = true;
      if (result.state.month.commercialOffers.length > 0) sawCommercial = true;
      if (result.state.members[0].hiddenTags.includes("场地联系人")) sawTag = true;
    }

    expect(sawInvite).toBe(true);
    expect(sawCommercial).toBe(true);
    expect(sawTag).toBe(true);
  });

  it("状态接近边界时，反馈记录裁剪后的实际变化级数", () => {
    const initial = createInitialGameState(
      newGameInput({ seed: 0, gameId: "actual-status-shift" }),
    );
    initial.members[0].status = "good";

    const result = executeAction(initial, { type: "rest" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.members[0].status).toBe("excellent");
    expect(result.feedback.effects).toContainEqual({
      target: result.state.members[0].id,
      label: "status",
      amount: 1,
      unit: "level",
    });
  });

  it("同级自主演出比受邀演出承担额外难度惩罚", () => {
    const invitedInitial = createInitialGameState(
      newGameInput({ seed: 42, gameId: "invited-performance" }),
    );
    const invited = executeAction(invitedInitial, {
      type: "performance",
      plan: {
        kind: "invited",
        venueLevel: 1,
        fee: 2_000,
        basePopularity: 1,
        actionPointCost: 2,
        title: "同级受邀测试",
      },
    });
    expect(invited.ok).toBe(true);
    if (!invited.ok) return;

    const selfOrganizedInitial = createInitialGameState(
      newGameInput({ seed: 42, gameId: "self-performance" }),
    );
    const selfOrganized = executeAction(selfOrganizedInitial, {
      type: "performance",
      plan: {
        kind: "selfOrganized",
        venueLevel: 1,
        fee: 2_000,
        basePopularity: 1,
        actionPointCost: 2,
        title: "同级自主测试",
      },
    });
    expect(selfOrganized.ok).toBe(true);
    if (!selfOrganized.ok) return;

    expect(invited.feedback.messages[0]).toContain("全场沸腾");
    expect(selfOrganized.feedback.messages[0]).toContain("稳定发挥");
  });

  it("月末结算阶梯运营成本、动态修正衰减、五阶段过渡与流媒体长尾版税", () => {
    expect(operatingCostForVenueLevel(1)).toEqual({
      level: 1,
      cost: 1_000,
      label: "合租地下排练室",
    });
    expect(operatingCostForVenueLevel(2).cost).toBe(2_500);
    expect(operatingCostForVenueLevel(3).cost).toBe(6_000);
    expect(operatingCostForVenueLevel(4).cost).toBe(15_000);
    expect(operatingCostForVenueLevel(5).cost).toBe(35_000);

    const initial = createInitialGameState(
      newGameInput({ seed: 1_456, genre: "indie" }),
    );
    initial.band.unlockedVenueLevel = 3;
    initial.band.funds = 20_000;
    initial.band.conflictPenalty = 4;
    initial.band.temporaryTeamBonus = 3;
    initial.band.socialContacts = 10;
    initial.calendar.completedMonths = 23;
    initial.releasedAlbums = [
      {
        id: "album-royalty",
        title: "雨夜电台",
        coverId: "indie-stage-light",
        quality: 4,
        releasedInMonth: 12,
        listeners: 50_000,
        grossRevenue: 40_000,
        netRevenue: 35_000,
        direction: "artistic",
        criticScore: 8.6,
        criticBlurb: "独立佳作。",
        royaltyMonthsRemaining: 18,
        totalRoyalties: 0,
      },
    ];

    const settled = advanceMonth(initial);
    expect(settled.summary.operatingCost).toBe(6_000);
    expect(settled.summary.operatingTierLabel).toBe("半职业工作室与器材维护");
    expect(settled.summary.royaltyIncome).toBeGreaterThan(0);
    expect(settled.summary.eraTransitionTitle).toContain("地下发展期");
    expect(settled.state.releasedAlbums[0].royaltyMonthsRemaining).toBe(17);
    expect(settled.state.releasedAlbums[0].totalRoyalties).toBe(
      settled.summary.royaltyIncome,
    );
    expect(settled.state.band.conflictPenalty).toBe(3);
    expect(settled.state.band.temporaryTeamBonus).toBe(2);
    expect(settled.state.band.socialContacts).toBe(8);
    expect(settled.state.band.funds).toBe(
      20_000 + settled.summary.royaltyIncome - 6_000,
    );
  });

  it("四大风格各自具备独特机制：流行更快掉粉与商业加成、独立18月版税、朋克团魂与大波动、金属慢掉粉", () => {
    // 流行：连续第 3 个月无公开活动即掉粉；金属：第 4 个月掉粉、第 5 个月不掉、第 6 个月再掉
    let popState = createInitialGameState(newGameInput({ genre: "pop" }));
    popState.band.basePopularity = 20;
    popState = advanceMonth(popState).state; // 1
    popState = advanceMonth(popState).state; // 2
    const popMonth3 = advanceMonth(popState); // 3 -> 掉粉
    expect(popMonth3.summary.popularityDecay).toBe(1);

    let metalState = createInitialGameState(newGameInput({ genre: "metal" }));
    metalState.band.basePopularity = 20;
    metalState = advanceMonth(metalState).state; // 1
    metalState = advanceMonth(metalState).state; // 2
    const metalMonth3 = advanceMonth(metalState); // 3 -> 不掉
    expect(metalMonth3.summary.popularityDecay).toBe(0);
    const metalMonth4 = advanceMonth(metalMonth3.state); // 4 -> 掉 1
    expect(metalMonth4.summary.popularityDecay).toBe(1);
    const metalMonth5 = advanceMonth(metalMonth4.state); // 5 -> 隔月不掉
    expect(metalMonth5.summary.popularityDecay).toBe(0);
    const metalMonth6 = advanceMonth(metalMonth5.state); // 6 -> 掉 1
    expect(metalMonth6.summary.popularityDecay).toBe(1);

    // 朋克：全场沸腾/传奇现场增加 temporaryTeamBonus +2
    const punkState = createInitialGameState(
      newGameInput({ genre: "punk", seed: 42 }),
    );
    const punkShow = executeAction(punkState, {
      type: "performance",
      plan: {
        kind: "invited",
        venueLevel: 1,
        fee: 2_000,
        basePopularity: 1,
        actionPointCost: 2,
      },
    });
    expect(punkShow.ok).toBe(true);
    if (punkShow.ok) {
      expect(punkShow.state.performanceRecords[0].excellent).toBe(true);
      expect(punkShow.state.band.temporaryTeamBonus).toBeGreaterThanOrEqual(2);
    }
  });

  it("专辑支持制作方向、灵感与共同创作加成，发行生成媒体评分、短评与版税周期", () => {
    const indieState = createInitialGameState(
      newGameInput({ genre: "indie", seed: 10 }),
    );
    indieState.band.funds = 40_000;
    indieState.band.basePopularity = 35;
    indieState.band.albumInspirationBonus = 8;
    indieState.members[0].hiddenTags.push("共同创作");

    let current = indieState;
    for (let step = 0; step < 5; step += 1) {
      const produced = executeAction(current, {
        type: "albumProduction",
        mode: "concentrated",
        title: "夜航电台",
        direction: "artistic",
      });
      expect(produced.ok).toBe(true);
      if (!produced.ok) return;
      current = advanceMonth(produced.state).state;
    }

    expect(current.activeAlbum?.progress).toBe(100);
    expect(current.activeAlbum?.direction).toBe("artistic");
    // 灵感已在创作成型节点消耗清零
    expect(current.band.albumInspirationBonus).toBe(0);

    const released = executeAction(current, {
      type: "albumProduction",
      mode: "release",
      title: "夜航电台",
      coverId: "indie-night-route",
    });
    expect(released.ok).toBe(true);
    if (!released.ok) return;

    const album = released.state.releasedAlbums[0];
    expect(album.direction).toBe("artistic");
    expect(album.criticScore).toBeGreaterThanOrEqual(1);
    expect(album.criticScore).toBeLessThanOrEqual(10);
    expect(album.criticBlurb).toContain("夜航电台");
    expect(album.royaltyMonthsRemaining).toBe(18);
    expect(album.totalRoyalties).toBe(0);

    // 流行商业专辑享受 +15% 首发毛收入加成，且版税周期为 12 个月
    const popState = createInitialGameState(
      newGameInput({ genre: "pop", seed: 10 }),
    );
    popState.band.funds = 40_000;
    popState.band.basePopularity = 35;
    popState.activeAlbum = {
      id: "pop-commercial",
      workingTitle: "霓虹心跳",
      coverId: null,
      startedInMonth: 1,
      progress: 100,
      quality: 4,
      direction: "commercial",
      eventQualityDelta: 0,
      creationCheckpointResolved: true,
      arrangementCheckpointResolved: true,
      recordingCheckpointResolved: true,
    };
    const popRelease = executeAction(popState, {
      type: "albumProduction",
      mode: "release",
      title: "霓虹心跳",
      coverId: "pop-stage-light",
    });
    expect(popRelease.ok).toBe(true);
    if (popRelease.ok) {
      expect(popRelease.state.releasedAlbums[0].royaltyMonthsRemaining).toBe(12);
      // bracket(>=30) = 30000 * 1.5 (quality 4) * 1.15 (commercial) * 1.15 (pop) = 59513
      expect(popRelease.state.releasedAlbums[0].grossRevenue).toBeGreaterThan(
        55_000,
      );
    }
  });

  it("普通专辑制作不降低状态，集中制作降低全员状态", () => {
    const initial = createInitialGameState(newGameInput());
    const normal = executeAction(initial, {
      type: "albumProduction",
      mode: "normal",
    });
    expect(normal.ok).toBe(true);
    if (!normal.ok) return;
    expect(normal.state.activeAlbum?.progress).toBe(10);
    expect(
      normal.state.members.every((member) => member.status === "normal"),
    ).toBe(true);

    const nextMonth = advanceMonth(normal.state).state;
    const concentrated = executeAction(nextMonth, {
      type: "albumProduction",
      mode: "concentrated",
    });
    expect(concentrated.ok).toBe(true);
    if (!concentrated.ok) return;
    expect(concentrated.state.activeAlbum?.progress).toBe(
      concentrated.feedback.extra.kind === "positive" ? 35 : 30,
    );
    expect(concentrated.state.members[0].status).toBe("good");
    expect(
      concentrated.state.members
        .slice(1)
        .every((member) => member.status === "normal"),
    ).toBe(true);
  });
});
