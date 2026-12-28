import { describe, expect, it } from "vitest";
import { createTestGame } from "../test/fixtures";
import {
  advanceMonth,
  prepareMonthEvent,
  resolveEvent,
  type GameState,
} from ".";

function initialState(): GameState {
  return createTestGame();
}

function startMonth(state: GameState, candidateIds = ["event-a", "event-b"]) {
  return prepareMonthEvent(state, candidateIds);
}

describe("月初事件引擎（v4 高频节奏 + 原生/旧版双兼容效果）", () => {
  it("首月不触发，第 2 月起按高频概率触发，且同月不重复抽取", () => {
    let state = startMonth(initialState());
    expect(state.pendingEvent).toBeNull();
    expect(state.month.eventPrepared).toBe(true);

    // 第 2 月开始即有 50% 触发概率（跨多个种子验证覆盖触发与未触发）
    let triggeredInMonth2 = 0;
    let skippedInMonth2 = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const base = initialState();
      base.rng = { seed, state: Math.imul(seed, 2_654_435_761) >>> 0, draws: 0 };
      const m2 = advanceMonth(base).state;
      const prepared = startMonth(m2);
      if (prepared.pendingEvent) triggeredInMonth2 += 1;
      else skippedInMonth2 += 1;
    }
    expect(triggeredInMonth2).toBeGreaterThan(0);
    expect(skippedInMonth2).toBeGreaterThan(0);

    // 第 4 月首次触发保证 100%
    state = advanceMonth(initialState()).state;
    state = advanceMonth(state).state;
    state = advanceMonth(state).state;
    state = startMonth(state);
    expect(["event-a", "event-b"]).toContain(state.pendingEvent);
    const drawsAfterFirstPrepare = state.rng.draws;

    const repeated = startMonth(state);
    expect(repeated).toBe(state);
    expect(repeated.rng.draws).toBe(drawsAfterFirstPrepare);
  });

  it("事件后使用高频冷却档位：冷却 1 月 35% / 冷却 2 月 75% / 冷却 3+ 月 100%", () => {
    const history = [
      {
        eventId: "old-event",
        month: 2,
        choiceId: "choice",
        outcomeId: "outcome",
      },
    ];

    let cd1Hits = 0;
    let cd2Hits = 0;
    let cd3Hits = 0;
    const samples = 100;

    for (let seed = 1; seed <= samples; seed += 1) {
      const makeAt = (cooldownMonths: number) => {
        const base = initialState();
        base.rng = {
          seed,
          state: Math.imul(seed, 2_654_435_761) >>> 0,
          draws: 0,
        };
        base.calendar = { completedMonths: 5, year: 1, month: 6, maxMonths: 240 };
        base.month.eventPrepared = false;
        base.eventCooldownMonths = cooldownMonths;
        base.eventHistory = history;
        return prepareMonthEvent(base, ["new-event"]).pendingEvent !== null;
      };

      if (makeAt(1)) cd1Hits += 1;
      if (makeAt(2)) cd2Hits += 1;
      if (makeAt(3)) cd3Hits += 1;
    }

    expect(cd1Hits).toBeGreaterThan(15);
    expect(cd1Hits).toBeLessThan(60);
    expect(cd2Hits).toBeGreaterThan(55);
    expect(cd2Hits).toBeLessThan(95);
    expect(cd3Hits).toBe(samples);
  });

  it("原生执行 v4 效果（coreStat / bond / mood / dropInspiration / workQuality / 老歌版权买断）", () => {
    const state = initialState();
    state.pendingEvent = "v4-native-event";
    state.activeWork = {
      id: "w-1",
      kind: "album",
      workingTitle: "在制专辑",
      direction: "artistic",
      leadWriterMemberId: state.members[0].id,
      inspirationIds: [],
      inspirationNames: [],
      featuredSingleIds: [],
      stepsCompleted: 2,
      totalSteps: 4,
      eventQualityDelta: 0,
      startedInMonth: 1,
    };
    state.releasedWorks = [
      {
        id: "old-hit",
        kind: "album",
        title: "老歌精选",
        coverId: "indie-stage-light",
        direction: "artistic",
        leadWriterMemberId: state.members[0].id,
        inspirationIds: [],
        inspirationNames: [],
        featuredSingleIds: [],
        releasedInMonth: 1,
        eraId: "indieLivehouse",
        criticScore: 8.5,
        chartPeak: 5,
        chartLabel: "独立新声榜 #5",
        comments: [],
        streams: 50_000,
        grossRevenue: 30_000,
        netRevenue: 26_000,
        royaltyMonthsRemaining: 12,
        totalRoyalties: 0,
        awardWon: null,
      },
    ];

    const inspBefore = state.band.inspirations.length;
    const result = resolveEvent(state, {
      eventId: "v4-native-event",
      eventTitle: "时代转折",
      choiceId: "take-deal",
      choiceLabel: "签字落笔",
      outcomes: [
        {
          id: "signed",
          weight: 1,
          title: "落袋为安",
          text: "现金入账，但老歌版权不再属于自己。",
          effects: [
            { type: "funds", amount: 120_000 },
            { type: "coreStat", stat: "reputation", amount: 4 },
            { type: "coreStat", stat: "energy", amount: -10 },
            { type: "bond", target: "keyboard", amount: -5 },
            { type: "mood", target: "leader", mood: "strained" },
            { type: "dropInspiration", rarity: "epic" },
            { type: "workQuality", delta: 0.5 },
            { type: "storyTag", operation: "add", tag: "老歌版权已买断" },
          ],
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.band.funds).toBe(130_000);
    expect(result.state.band.reputation).toBe(state.band.reputation + 4);
    expect(result.state.band.energy).toBe(state.band.energy - 10);
    const keyboard = result.state.members.find((m) => m.role === "keyboard")!;
    const origKeyboard = state.members.find((m) => m.role === "keyboard")!;
    expect(keyboard.bond).toBe(origKeyboard.bond - 5);
    expect(result.state.members[0].mood).toBe("strained");
    expect(result.state.band.inspirations.length).toBe(inspBefore + 1);
    expect(result.droppedInspiration?.rarity).toBe("epic");
    expect(result.state.activeWork?.eventQualityDelta).toBe(0.5);
    expect(result.state.band.catalogBuyoutActive).toBe(true);
    expect(result.state.releasedWorks[0].royaltyMonthsRemaining).toBe(0);
  });

  it("同时兼容旧版 v3 事件效果（memberStat / status / basePopularity / bandModifier / triggerSpecialEnding）", () => {
    const state = initialState();
    state.pendingEvent = "legacy-v3-event";
    const inspBefore = state.band.inspirations.length;
    const bondBefore = state.members[1].bond;

    const result = resolveEvent(state, {
      eventId: "legacy-v3-event",
      eventTitle: "经典旧事件",
      choiceId: "choose-a",
      choiceLabel: "坚持下去",
      outcomes: [
        {
          id: "ok",
          weight: 1,
          title: "圆满收尾",
          text: "一段经典抉择顺利落地。",
          effects: [
            { type: "basePopularity", amount: 3, countsAsPublicActivity: true },
            {
              type: "memberStat",
              target: "all",
              stat: "belonging",
              amount: 2,
            },
            {
              type: "memberStat",
              target: "all",
              stat: "creativity",
              amount: 3,
            },
            {
              type: "status",
              target: "all",
              direction: "worsen",
              steps: 1,
            },
            {
              type: "bandModifier",
              field: "albumInspirationBonus",
              amount: 3,
            },
            {
              type: "triggerSpecialEnding",
              title: "巅峰告别",
              summary: "五个人在最好的夜晚把舞台定格成传奇。",
            },
          ],
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.band.popularity).toBe(state.band.popularity + 3);
    expect(result.state.band.creativity).toBe(state.band.creativity + 3);
    expect(result.state.members[1].bond).toBe(bondBefore + 2);
    expect(result.state.members[0].mood).toBe("strained");
    expect(result.state.band.energy).toBe(state.band.energy - 8);
    expect(result.state.band.inspirations.length).toBe(inspBefore + 1);
    expect(result.droppedInspiration?.rarity).toBe("rare");
    expect(result.state.status).toBe("ended");
    expect(result.state.endingReason).toBe("specialStory");
    expect(result.state.endingSummary?.title).toBe("巅峰告别");
  });

  it("同一结果中的多个 randomBandmate 效果始终落在同一名队友身上", () => {
    const state = initialState();
    state.pendingEvent = "random-mate-event";

    const result = resolveEvent(state, {
      eventId: "random-mate-event",
      eventTitle: "成员分歧",
      choiceId: "choose",
      choiceLabel: "表态",
      outcomes: [
        {
          id: "disappointed",
          weight: 1,
          title: "情绪波动",
          text: "同一名成员同时掉羁绊并获得标签。",
          effects: [
            { type: "bond", target: "randomBandmate", amount: -4 },
            {
              type: "storyTag",
              operation: "add",
              tag: "创作分歧",
              target: "randomBandmate",
            },
          ],
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const tagged = result.state.members.filter((m) =>
      m.hiddenTags.includes("创作分歧"),
    );
    expect(tagged).toHaveLength(1);
    expect(tagged[0].isPlayer).toBe(false);
    const original = state.members.find((m) => m.id === tagged[0].id)!;
    expect(tagged[0].bond).toBe(original.bond - 4);
  });
});
