import { describe, expect, it } from "vitest";
import { CANDIDATES } from "./candidates";
import { ERA_REALISM_EVENTS, EVENTS } from "./events";
import { validateContentCatalog } from "./validation";
import type {
  EventChoice,
  EventContent,
  EventEffect,
  EventPool,
  GenreId,
} from "./types";

const EVENT_CATALOG: readonly EventContent[] = EVENTS;

const REQUIRED_POOLS: readonly EventPool[] = [
  "member",
  "album",
  "performance",
  "equipment",
  "publicOpinion",
  "industry",
  "life",
  "genre",
];

const REQUIRED_GENRES: readonly GenreId[] = ["indie"];

const REQUIRED_EVENT_CHAINS = [
  "creative-disagreement-repair",
  "old-venue-reunion",
  "commercial-pressure",
  "member-life-choice",
] as const;

function expectUnique(ids: readonly string[]) {
  expect(new Set(ids).size).toBe(ids.length);
}

function isPositiveEffect(effect: EventEffect): boolean {
  switch (effect.type) {
    case "funds":
    case "coreStat":
    case "bond":
    case "basePopularity":
    case "memberStat":
      return effect.amount > 0;
    case "mood":
      return effect.mood === "hyped" || effect.mood === "steady";
    case "dropInspiration":
      return true;
    case "status":
      return effect.direction === "improve";
    case "workQuality":
    case "albumQuality":
      return effect.delta > 0;
    case "bandModifier":
      return effect.field === "conflictPenalty"
        ? effect.amount < 0
        : effect.amount > 0;
    case "storyTag":
    case "triggerSpecialEnding":
      return false;
  }
}

function isNegativeOrCostEffect(effect: EventEffect): boolean {
  switch (effect.type) {
    case "funds":
    case "coreStat":
    case "bond":
    case "basePopularity":
    case "memberStat":
      return effect.amount < 0;
    case "mood":
      return effect.mood === "strained" || effect.mood === "burnt";
    case "dropInspiration":
      return false;
    case "status":
      return effect.direction === "worsen";
    case "workQuality":
    case "albumQuality":
      return effect.delta < 0;
    case "bandModifier":
      return effect.field === "conflictPenalty"
        ? effect.amount > 0
        : effect.amount < 0;
    case "storyTag":
    case "triggerSpecialEnding":
      return false;
  }
}

function hasUpside(choice: EventChoice): boolean {
  return choice.outcomes.some(
    (outcome) =>
      outcome.tone === "positive" || outcome.effects.some(isPositiveEffect),
  );
}

function hasDownside(choice: EventChoice): boolean {
  return choice.outcomes.some(
    (outcome) =>
      outcome.tone === "negative" ||
      outcome.effects.some(isNegativeOrCostEffect),
  );
}

function choiceTriggersSpecialEnding(choice: EventChoice): boolean {
  return choice.outcomes.some((outcome) =>
    outcome.effects.some((effect) => effect.type === "triggerSpecialEnding"),
  );
}

describe("事件目录契约", () => {
  it("四个时代各收录六次两难事件，每个可抽取的结果都有实际收益和代价", () => {
    expect(ERA_REALISM_EVENTS).toHaveLength(24);
    for (const era of [1, 2, 3, 4]) {
      const events = ERA_REALISM_EVENTS.filter((event) =>
        event.id.startsWith(`era${era}-`),
      );
      expect(events).toHaveLength(6);
      for (const event of events) {
        expect(event.id).toMatch(/^era[1-4]-[a-z0-9]+(?:-[a-z0-9]+)*$/);
        expect(event.title).toMatch(/^.{6,14}$/u);
        expect(event.text).toMatch(/^.{45,95}$/u);
        const entry = EVENT_CATALOG.find((item) => item.id === event.id);
        expect(entry, event.id).toMatchObject({
          minMonth: (era - 1) * 60 + 1,
          maxMonth: era * 60,
          once: true,
          weight: 1.5,
        });
        for (const choice of entry!.choices) {
          expect(choice.outcomes, choice.id).toHaveLength(2);
          for (const { id, effects } of choice.outcomes) {
            expect(effects.some(isPositiveEffect), id).toBe(true);
            expect(effects.some(isNegativeOrCostEffect), id).toBe(true);
          }
        }
      }
    }

    // 原生 v4 效果不得经由有损适配降级
    const allEraEffects = EVENT_CATALOG.filter((e) =>
      /^era[1-4]-/u.test(e.id),
    ).flatMap((e) => e.choices.flatMap((c) => c.outcomes.flatMap((o) => o.effects)));
    expect(allEraEffects.some((e) => e.type === "dropInspiration")).toBe(true);
    expect(allEraEffects.some((e) => e.type === "coreStat")).toBe(true);
    expect(allEraEffects.some((e) => e.type === "bond")).toBe(true);
    expect(allEraEffects.some((e) => e.type === "bandModifier")).toBe(false);

    // 依赖既有作品的时代事件应设置 minReleasedWorks: 1
    expect(
      EVENT_CATALOG.find((e) => e.id === "era3-vinyl-delay")?.minReleasedWorks,
    ).toBe(1);
    expect(
      EVENT_CATALOG.find((e) => e.id === "era4-debut-cover")?.minReleasedWorks,
    ).toBe(1);
  });

  it("至少提供七十四个事件并覆盖全部事件池且通过内容目录校验", () => {
    expect(EVENT_CATALOG.length).toBeGreaterThanOrEqual(74);
    expect(validateContentCatalog()).toEqual([]);

    for (const pool of REQUIRED_POOLS) {
      expect(EVENT_CATALOG.some((event) => event.pool === pool)).toBe(true);
    }
  });

  it("独立摇滚风格拥有至少两条专属事件且不含已移除曲风", () => {
    for (const genre of REQUIRED_GENRES) {
      const genreEvents = EVENT_CATALOG.filter(
        (event) =>
          event.pool === "genre" &&
          event.genres?.length === 1 &&
          event.genres[0] === genre,
      );

      expect(genreEvents.length).toBeGreaterThanOrEqual(2);
    }

    for (const event of EVENT_CATALOG) {
      for (const genre of event.genres ?? []) {
        expect(genre, event.id).toBe("indie");
      }
    }
  });

  it("事件、选择和结果 ID 在整个目录中不重复", () => {
    const eventIds = EVENT_CATALOG.map((event) => event.id);
    const choiceIds = EVENT_CATALOG.flatMap((event) =>
      event.choices.map((choice) => choice.id),
    );
    const outcomeIds = EVENT_CATALOG.flatMap((event) =>
      event.choices.flatMap((choice) =>
        choice.outcomes.map((outcome) => outcome.id),
      ),
    );

    expectUnique(eventIds);
    expectUnique(choiceIds);
    expectUnique(outcomeIds);
    expectUnique([...eventIds, ...choiceIds, ...outcomeIds]);
  });

  it("每个事件有两个选择，每个选择有结果且所有权重为正", () => {
    for (const event of EVENT_CATALOG) {
      expect(event.choices).toHaveLength(2);
      if (event.weight !== undefined) {
        expect(event.weight).toBeGreaterThan(0);
      }

      for (const choice of event.choices) {
        expect(choice.outcomes.length).toBeGreaterThan(0);
        for (const outcome of choice.outcomes) {
          expect(outcome.weight).toBeGreaterThan(0);
        }
      }
    }
  });

  it("每个事件都包含正面、负面和中性结果", () => {
    for (const event of EVENT_CATALOG) {
      const tones = new Set(
        event.choices.flatMap((choice) =>
          choice.outcomes.map((outcome) => outcome.tone),
        ),
      );

      expect(tones, event.id).toEqual(
        new Set(["positive", "negative", "neutral"]),
      );
    }
  });

  it("杜绝假选择：任何事件都不存在“零代价必正/中性”配“零收益必负/中性”的支配结构", () => {
    for (const event of EVENT_CATALOG) {
      const [choiceA, choiceB] = event.choices;
      const aFreeLunch = !hasDownside(choiceA);
      const aTrap = !hasUpside(choiceA);
      const bFreeLunch = !hasDownside(choiceB);
      const bTrap = !hasUpside(choiceB);

      expect(
        aFreeLunch && bTrap,
        `事件 ${event.id} 的选项一零代价而选项二零收益（假选择）`,
      ).toBe(false);
      expect(
        bFreeLunch && aTrap,
        `事件 ${event.id} 的选项二零代价而选项一零收益（假选择）`,
      ).toBe(false);

      // 除了暴雨排练的零风险保守跳过与主动触发特殊结局选项，其余每个选项都同时具备真实收益与代价/风险
      const isSpecialEndingEvent = event.choices.some(
        choiceTriggersSpecialEnding,
      );
      if (!isSpecialEndingEvent && event.id !== "rainy-rehearsal") {
        expect(
          hasUpside(choiceA) && hasDownside(choiceA),
          `事件 ${event.id} 的选项一（${choiceA.id}）缺少真实权衡（需同时具备收益与代价/风险）`,
        ).toBe(true);
        expect(
          hasUpside(choiceB) && hasDownside(choiceB),
          `事件 ${event.id} 的选项二（${choiceB.id}）缺少真实权衡（需同时具备收益与代价/风险）`,
        ).toBe(true);
      }
    }
  });

  it("覆盖 6-20 年转折期、成熟期与后期生涯阶段", () => {
    const turningPointAndLater = EVENT_CATALOG.filter(
      (event) => (event.minMonth ?? 0) >= 60,
    );
    const matureAndLater = EVENT_CATALOG.filter(
      (event) => (event.minMonth ?? 0) >= 120,
    );
    const lateCareer = EVENT_CATALOG.filter(
      (event) => (event.minMonth ?? 0) >= 180,
    );

    expect(turningPointAndLater.length).toBeGreaterThanOrEqual(14);
    expect(matureAndLater.length).toBeGreaterThanOrEqual(10);
    expect(lateCareer.length).toBeGreaterThanOrEqual(3);
  });

  it("真正启用 albumQuality、四项 bandModifier 与剧情标签回调", () => {
    const albumQualityEffects: { event: EventContent; delta: number }[] = [];
    const bandModifierFields = new Set<string>();
    const emittedTags = new Set<string>();

    for (const event of EVENT_CATALOG) {
      for (const choice of event.choices) {
        for (const outcome of choice.outcomes) {
          for (const effect of outcome.effects) {
            if (effect.type === "albumQuality") {
              albumQualityEffects.push({ event, delta: effect.delta });
              expect(
                event.requiresActiveAlbum,
                `事件 ${event.id} 使用了 albumQuality 但未声明 requiresActiveAlbum`,
              ).toBe(true);
            } else if (effect.type === "bandModifier") {
              bandModifierFields.add(effect.field);
            } else if (
              effect.type === "storyTag" &&
              effect.operation === "add"
            ) {
              emittedTags.add(effect.tag);
            }
          }
        }
      }
    }

    expect(albumQualityEffects.length).toBeGreaterThanOrEqual(2);
    expect(albumQualityEffects.some((item) => item.delta > 0)).toBe(true);
    expect(albumQualityEffects.some((item) => item.delta < 0)).toBe(true);
    expect(bandModifierFields).toEqual(
      new Set([
        "conflictPenalty",
        "temporaryTeamBonus",
        "socialContacts",
        "albumInspirationBonus",
      ]),
    );

    const nonChainRequiresTagEvents = EVENT_CATALOG.filter(
      (event) => !event.chainId && (event.requiresTags?.length ?? 0) > 0,
    );
    const nonChainExcludesTagEvents = EVENT_CATALOG.filter(
      (event) => !event.chainId && (event.excludesTags?.length ?? 0) > 0,
    );
    expect(nonChainRequiresTagEvents.length).toBeGreaterThanOrEqual(3);
    expect(nonChainExcludesTagEvents.length).toBeGreaterThanOrEqual(3);

    for (const event of EVENT_CATALOG) {
      for (const requiredTag of event.requiresTags ?? []) {
        expect(
          emittedTags.has(requiredTag),
          `事件 ${event.id} 依赖的标签「${requiredTag}」没有任何事件产出`,
        ).toBe(true);
      }
    }
  });

  it("提供至少两个特殊剧情结局选择，且始终保留拒绝结局继续游玩的选项", () => {
    const specialEndingChoices: { event: EventContent; choice: EventChoice }[] =
      [];

    for (const event of EVENT_CATALOG) {
      const endingChoices = event.choices.filter(choiceTriggersSpecialEnding);
      if (endingChoices.length === 0) {
        continue;
      }

      expect(
        endingChoices,
        `特殊结局事件 ${event.id} 必须保留一个不会强制结束游戏的备选方案`,
      ).toHaveLength(1);
      expect(event.once).toBe(true);

      const nonEndingChoice = event.choices.find(
        (choice) => !choiceTriggersSpecialEnding(choice),
      );
      expect(nonEndingChoice).toBeDefined();
      expect(hasUpside(nonEndingChoice!)).toBe(true);

      for (const outcome of endingChoices[0].outcomes) {
        const endingEffects = outcome.effects.filter(
          (effect) => effect.type === "triggerSpecialEnding",
        );
        expect(endingEffects).toHaveLength(1);
        expect(endingEffects[0].title.trim().length).toBeGreaterThan(0);
        expect(endingEffects[0].summary.trim().length).toBeGreaterThan(10);
      }

      specialEndingChoices.push({ event, choice: endingChoices[0] });
    }

    expect(specialEndingChoices.length).toBeGreaterThanOrEqual(2);
  });

  it("十二名候选人每人至少拥有一条精确限定的专属事件", () => {
    const candidateIds: ReadonlySet<string> = new Set(
      CANDIDATES.map((candidate) => candidate.id),
    );
    const memberSpecificEvents = EVENT_CATALOG.filter(
      (event) => event.requiresMemberIds !== undefined,
    );

    expect(memberSpecificEvents.length).toBeGreaterThanOrEqual(
      CANDIDATES.length,
    );

    for (const event of memberSpecificEvents) {
      expect(event.requiresMemberIds).toHaveLength(1);
      expect(candidateIds.has(event.requiresMemberIds![0])).toBe(true);
      expect(event.once).toBe(true);
      expect(event.minMonth).toBeGreaterThanOrEqual(3);
      expect(event.cooldownMonths).toBeGreaterThan(0);
    }

    for (const candidate of CANDIDATES) {
      const candidateEvents = memberSpecificEvents.filter(
        (event) => event.requiresMemberIds?.[0] === candidate.id,
      );
      expect(candidateEvents.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("四条事件链各有两个一次性事件并由第一节安排后续", () => {
    const scheduledTargets = new Set<string>();

    for (const chainId of REQUIRED_EVENT_CHAINS) {
      const chainEvents = EVENT_CATALOG.filter(
        (event) => event.chainId === chainId,
      );
      expect(chainEvents).toHaveLength(2);
      expect(chainEvents.every((event) => event.once === true)).toBe(true);
      expect(chainEvents.every((event) => event.choices.length === 2)).toBe(
        true,
      );

      const outgoingEvents = chainEvents.filter((event) =>
        event.choices.some((choice) =>
          choice.outcomes.some((outcome) => outcome.nextEventId),
        ),
      );
      expect(outgoingEvents).toHaveLength(1);

      const firstPartOutcomes = outgoingEvents[0].choices.flatMap(
        (choice) => choice.outcomes,
      );
      const nextIds = firstPartOutcomes.flatMap((outcome) =>
        outcome.nextEventId ? [outcome.nextEventId] : [],
      );
      expect(nextIds).toHaveLength(firstPartOutcomes.length);
      expect(new Set(nextIds).size).toBe(1);
      nextIds.forEach((id) => scheduledTargets.add(id));
    }

    expect(scheduledTargets.size).toBe(REQUIRED_EVENT_CHAINS.length);
  });

  it("所有 nextEventId 都引用同一事件链中的现有事件", () => {
    const eventsById = new Map(
      EVENT_CATALOG.map((event) => [event.id, event]),
    );

    for (const event of EVENT_CATALOG) {
      for (const choice of event.choices) {
        for (const outcome of choice.outcomes) {
          if (!outcome.nextEventId) {
            continue;
          }

          const nextEvent = eventsById.get(outcome.nextEventId);
          expect(nextEvent).toBeDefined();
          expect(event.chainId).toBeTruthy();
          expect(nextEvent?.chainId).toBe(event.chainId);
          expect([1, 2]).toContain(outcome.nextEventDelayMonths);
        }
      }
    }
  });
});
