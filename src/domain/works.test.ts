import { describe, expect, it } from "vitest";
import { INSPIRATIONS } from "../data/inspirations";
import { createTestGame } from "../test/fixtures";
import {
  abandonWork,
  advanceMonth,
  advanceWork,
  commentTierForScore,
  discardInspiration,
  dropInspiration,
  releaseWork,
  sanitizeWorkTitle,
  startWork,
} from ".";

describe("双轨作品、灵感池与发行开盲盒引擎（works.ts）", () => {
  it("灵感池上限 8 条，超额时自动替换最旧最低稀有度灵感，并支持手动整理", () => {
    const state = createTestGame();
    // 开局已有 1 条 common 灵感，再掉落 7 条 common 填满 8 条
    for (let i = 0; i < 7; i += 1) {
      dropInspiration(state, "rehearsal", "common");
    }
    expect(state.band.inspirations).toHaveLength(8);
    const oldestCommonId = state.band.inspirations[0].instanceId;

    // 掉落第 9 条 epic，应挤掉最旧的 common
    const epic = dropInspiration(state, "surprise", "epic");
    expect(epic.rarity).toBe("epic");
    expect(state.band.inspirations).toHaveLength(8);
    expect(
      state.band.inspirations.some((i) => i.instanceId === oldestCommonId),
    ).toBe(false);
    expect(
      state.band.inspirations.some((i) => i.instanceId === epic.instanceId),
    ).toBe(true);

    const discarded = discardInspiration(state, epic.instanceId);
    expect(discarded.ok).toBe(true);
    if (discarded.ok) {
      expect(discarded.state.band.inspirations).toHaveLength(7);
    }
  });

  it("第 1 月立项单曲即完成 1/2 步，第 2 月推进完工后 0 AP 立刻开盲盒发行", () => {
    const initial = createTestGame();
    const starterId = initial.band.inspirations[0].instanceId;

    // Month 1: 立项单曲
    const started = startWork(initial, {
      kind: "single",
      workingTitle: "《凌晨两点末班车》",
      direction: "artistic",
      leadWriterMemberId: initial.members[1].id, // 顾言川（leadWriterScoreFloor: 1.1）
      inspirationInstanceIds: [starterId],
    });
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.state.activeWork).toMatchObject({
      kind: "single",
      workingTitle: "凌晨两点末班车", // 自动剥离外层书名号
      stepsCompleted: 1,
      totalSteps: 2,
    });
    expect(started.state.band.inspirations).toHaveLength(0);

    // Month 2: 推进到 2/2 步 -> 立刻 0 AP 发行
    const month2 = advanceMonth(started.state).state;
    const advanced = advanceWork(month2);
    expect(advanced.ok).toBe(true);
    if (!advanced.ok) return;
    expect(advanced.state.activeWork?.stepsCompleted).toBe(2);

    const apBeforeRelease = advanced.state.month.actionPointsRemaining;
    const released = releaseWork(advanced.state, {
      title: "《末班车电台》",
      coverId: "indie-night-route",
    });
    expect(released.ok).toBe(true);
    if (!released.ok) return;

    expect(released.state.month.actionPointsRemaining).toBe(apBeforeRelease); // 0 AP!
    expect(released.state.activeWork).toBeNull();
    expect(released.state.pendingReleaseWorkId).toBe(released.work.id);
    expect(released.work.title).toBe("末班车电台"); // 无双层《》
    expect(released.work.criticScore).toBeGreaterThanOrEqual(6.3); // 顾言川保底 5.2 + 1.1
    expect(released.work.criticScore).toBeLessThanOrEqual(10.0);
    expect(released.work.comments).toHaveLength(4);
    expect(new Set(released.work.comments.map((c) => c.stance)).size).toBe(4);
    for (const comment of released.work.comments) {
      expect(comment.text).not.toContain("{title}");
      expect(comment.text).not.toContain("{band}");
      expect(comment.text).not.toContain("{genre}");
      expect(comment.text).not.toContain("《《");
      expect(comment.text).not.toContain("indie");
      expect(comment.likes).toBeGreaterThan(0);
    }
  });

  it("专辑 4 步成片支持收录旧单曲加成、多条稀有/史诗灵感平滑归一化，以及放弃在制作品", () => {
    const state = createTestGame();
    state.band.funds = 40_000;
    state.band.creativity = 88;
    state.band.musicianship = 86;
    state.band.popularity = 65;
    state.band.reputation = 72;
    // 放入 3 条 epic 灵感验证不会溢出 10.0
    const epics = INSPIRATIONS.filter((item) => item.rarity === "epic").slice(
      0,
      3,
    );
    state.band.inspirations = epics.map((item, idx) => ({
      instanceId: `epic-${idx}`,
      templateId: item.id,
      name: item.name,
      moodTag: item.moodTag,
      rarity: "epic",
      acquiredMonth: 1,
    }));
    // 放入一首高分已发单曲供专辑收录
    state.releasedWorks = [
      {
        id: "hit-single-1",
        kind: "single",
        title: "夏夜灯火",
        coverId: "indie-stage-light",
        direction: "artistic",
        leadWriterMemberId: state.members[0].id,
        inspirationIds: [],
        inspirationNames: [],
        featuredSingleIds: [],
        releasedInMonth: 2,
        eraId: "indieLivehouse",
        criticScore: 8.6,
        chartPeak: 6,
        chartLabel: "独立新声榜 #6",
        comments: [],
        streams: 45_000,
        grossRevenue: 8_000,
        netRevenue: 8_000,
        royaltyMonthsRemaining: 5,
        totalRoyalties: 1_200,
        awardWon: null,
      },
    ];

    // 先验证放弃功能
    const started = startWork(state, {
      kind: "album",
      workingTitle: "二十年纪念册",
      direction: "artistic",
      leadWriterMemberId: state.members[0].id,
      inspirationInstanceIds: ["epic-0", "epic-1", "epic-2"],
      featuredSingleIds: ["hit-single-1"],
    });
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.state.activeWork?.totalSteps).toBe(4);
    expect(started.state.activeWork?.featuredSingleIds).toEqual([
      "hit-single-1",
    ]);

    const abandoned = abandonWork(started.state);
    expect(abandoned.ok).toBe(true);
    if (abandoned.ok) {
      expect(abandoned.state.activeWork).toBeNull();
    }

    // 推进剩余 3 步至 4/4 并发行（步骤 3、4 各扣 ¥3,000 棚时费）
    let current = advanceMonth(started.state).state;
    const step2 = advanceWork(current);
    expect(step2.ok).toBe(true);
    if (!step2.ok) return;

    current = advanceMonth(step2.state).state;
    const fundsBeforeStep3 = current.band.funds;
    const step3 = advanceWork(current);
    expect(step3.ok).toBe(true);
    if (!step3.ok) return;
    expect(step3.state.band.funds).toBe(fundsBeforeStep3 - 3_000);

    current = advanceMonth(step3.state).state;
    const step4 = advanceWork(current);
    expect(step4.ok).toBe(true);
    if (!step4.ok) return;
    expect(step4.state.activeWork?.stepsCompleted).toBe(4);

    const released = releaseWork(step4.state, {
      title: "二十年纪念册",
      coverId: "indie-night-route",
    });
    expect(released.ok).toBe(true);
    if (!released.ok) return;

    expect(released.work.kind).toBe("album");
    expect(released.work.criticScore).toBeGreaterThanOrEqual(8.0);
    expect(released.work.criticScore).toBeLessThanOrEqual(10.0);
    expect(released.work.royaltyMonthsRemaining).toBe(18);
    expect(released.work.comments).toHaveLength(4);
  });

  it("评分档位边界与标题清洗函数严格精确", () => {
    expect(sanitizeWorkTitle("《《夜班地铁》》")).toBe("夜班地铁");
    expect(commentTierForScore(8.8)).toBe("masterpiece");
    expect(commentTierForScore(8.7)).toBe("solid");
    expect(commentTierForScore(7.5)).toBe("solid");
    expect(commentTierForScore(7.4)).toBe("mixed");
    expect(commentTierForScore(5.5)).toBe("mixed");
    expect(commentTierForScore(5.4)).toBe("flop");
  });

  it("创作方向匹配时代热门方向与情绪关键词时显著提升评分与热度表现", () => {
    // Era 1 (indieLivehouse): hotDirection = "artistic", hotMoodTags 包含 "毕业以后" / "早八"
    const aligned = createTestGame();
    aligned.band.creativity = 70;
    aligned.band.musicianship = 70;
    aligned.band.popularity = 35;
    aligned.band.reputation = 40;
    const artisticHotInsp = INSPIRATIONS.find(
      (item) =>
        item.rarity === "rare" &&
        item.favoredDirections.includes("artistic") &&
        item.moodTag === "夜归",
    )!;
    const offMoodCommercialInsp = INSPIRATIONS.find(
      (item) =>
        item.rarity === "rare" &&
        item.favoredDirections.includes("commercial") &&
        !item.favoredDirections.includes("artistic") &&
        item.moodTag === "憋屈",
    )!;

    aligned.activeWork = {
      id: "work-aligned",
      kind: "single",
      workingTitle: "顺风之作",
      direction: "artistic",
      leadWriterMemberId: aligned.members[0].id,
      inspirationIds: [artisticHotInsp.id],
      inspirationNames: [artisticHotInsp.name],
      featuredSingleIds: [],
      stepsCompleted: 2,
      totalSteps: 2,
      eventQualityDelta: 0,
      startedInMonth: 1,
    };

    const misaligned = structuredClone(aligned);
    misaligned.activeWork = {
      ...aligned.activeWork,
      id: "work-misaligned",
      direction: "technical",
      inspirationIds: [offMoodCommercialInsp.id],
      inspirationNames: [offMoodCommercialInsp.name],
    };

    const alignedRes = releaseWork(aligned, {
      title: "顺风之作",
      coverId: "indie-night-route",
    });
    const misalignedRes = releaseWork(misaligned, {
      title: "逆风之作",
      coverId: "indie-night-route",
    });

    expect(alignedRes.ok).toBe(true);
    expect(misalignedRes.ok).toBe(true);
    if (!alignedRes.ok || !misalignedRes.ok) return;

    expect(alignedRes.work.criticScore).toBeGreaterThan(
      misalignedRes.work.criticScore,
    );
    expect(alignedRes.work.streams).toBeGreaterThan(misalignedRes.work.streams);
  });
});
