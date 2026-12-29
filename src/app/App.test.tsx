import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OG_HERO_ARTWORK, OPENING_ARTWORK } from "../data";
import type { EventContent } from "../data/types";
import { prepareMonthEvent } from "../domain";
import { useGameStore } from "../store";
import { createTestGame } from "../test/fixtures";
import { App, buildWeightedEventCandidates } from "./App";

function gameWithEventAndOpportunity() {
  const base = createTestGame();
  const withEvent = prepareMonthEvent(
    {
      ...base,
      calendar: {
        ...base.calendar,
        completedMonths: 2,
        month: 3,
      },
      month: {
        ...base.month,
        eventPrepared: false,
      },
    },
    ["rainy-rehearsal"],
  );

  return {
    ...withEvent,
    month: {
      ...withEvent.month,
      opportunitiesPrepared: true,
      opportunitiesAcknowledged: false,
      performanceInvitations: [
        {
          id: "invite-test",
          venueId: "small-livehouse",
          venueName: "小型 Livehouse",
          title: "周末拼盘演出邀约",
          venueLevel: 1 as const,
          fee: 4_000,
          basePopularity: 2,
          actionPointCost: 2 as const,
          difficulty: 20,
          expiresAtMonth: 3,
        },
      ],
    },
  };
}

describe("月初流程、去弹窗通告板与 4 时代事件加权", () => {
  beforeEach(() => {
    useGameStore.setState({
      game: gameWithEventAndOpportunity(),
      hydrated: true,
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
    });
  });

  it("首页同时呈现左侧毕业之夜氛围插画与右侧巡演护照顶部的五人天台 OG 主视觉", () => {
    const { container } = render(<App />);

    expect(
      container.querySelector(
        `img[src="${OPENING_ARTWORK.graduationNight.src}"]`,
      ),
    ).toBeInTheDocument();

    const ogHero = screen.getByRole("img", { name: OG_HERO_ARTWORK.alt });
    expect(ogHero).toBeInTheDocument();
    expect(ogHero.querySelector("img")).toHaveAttribute(
      "src",
      OG_HERO_ARTWORK.src,
    );
  });

  it("随机事件关闭后不再强制弹出本月机会弹窗，而是直接内联在右栏通告板并可一键跳转", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "继续游戏" }));

    const eventDialog = await screen.findByRole("dialog", {
      name: "暴雨中的排练日",
    });
    expect(
      screen.queryByRole("dialog", { name: "本月机会" }),
    ).not.toBeInTheDocument();

    await user.click(
      within(eventDialog).getByRole("button", { name: /取消这次集合/ }),
    );
    await user.click(screen.getByRole("button", { name: "继续本月" }));

    expect(
      screen.queryByRole("dialog", { name: "本月机会" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const noticeBoard = screen.getByRole("region", { name: "本月通告" });
    expect(within(noticeBoard).getByText("周末拼盘演出邀约")).toBeInTheDocument();

    await user.click(
      within(noticeBoard).getByRole("button", {
        name: "前往演出处理周末拼盘演出邀约",
      }),
    );

    expect(screen.getByRole("tab", { name: /演出/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await waitFor(() => {
      expect(
        useGameStore.getState().game?.month.opportunitiesAcknowledged,
      ).toBe(true);
    });
  });

  it("无随机事件时进入工作站不会出现阻塞性的本月机会弹窗", async () => {
    const base = gameWithEventAndOpportunity();
    useGameStore.setState({
      game: {
        ...base,
        pendingEvent: null,
        month: {
          ...base.month,
          eventPrepared: true,
        },
      },
      hydrated: true,
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
    });

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "继续游戏" }));

    const noticeBoard = await screen.findByRole("region", {
      name: "本月通告",
    });
    expect(within(noticeBoard).getByText("周末拼盘演出邀约")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("按四大音乐时代(60月桶)、风格、在制作品、已发作品数、低精力与危机标签构建加权事件候选", () => {
    const mockChoice = {
      id: "c1",
      label: "选项",
      hint: "提示",
      outcomes: [
        {
          id: "o1",
          weight: 1,
          tone: "neutral" as const,
          title: "结果",
          text: "说明",
          effects: [],
        },
      ],
    };
    const mockCatalog: readonly EventContent[] = [
      {
        id: "industry-base",
        pool: "industry",
        title: "行业邀约",
        text: "文本",
        weight: 1,
        choices: [mockChoice],
      },
      {
        id: "era1-rent-check",
        pool: "life",
        title: "独立潮租约",
        text: "文本",
        minMonth: 1,
        maxMonth: 60,
        weight: 1.5,
        choices: [mockChoice],
      },
      {
        id: "era2-viral-hook",
        pool: "publicOpinion",
        title: "流量潮副歌",
        text: "文本",
        minMonth: 61,
        maxMonth: 120,
        weight: 1.5,
        choices: [mockChoice],
      },
      {
        id: "work-active",
        pool: "album",
        title: "作品制作事件",
        text: "文本",
        requiresActiveWork: true,
        weight: 1,
        choices: [mockChoice],
      },
      {
        id: "needs-work",
        pool: "album",
        title: "需要已发作品",
        text: "文本",
        minReleasedWorks: 1,
        weight: 1,
        choices: [mockChoice],
      },
      {
        id: "member-tension",
        pool: "member",
        title: "成员磨合",
        text: "文本",
        weight: 1,
        choices: [mockChoice],
      },
      {
        id: "tag-callback",
        pool: "life",
        title: "标签回响",
        text: "文本",
        requiresTags: ["共同创作"],
        weight: 1,
        choices: [mockChoice],
      },
    ];

    // Month 36 is still Era 1 (M1-M60) -> era1-rent-check keeps its Era 1 weight boost!
    const era1Game = createTestGame();
    era1Game.calendar.completedMonths = 35; // Month 36
    const era1Weights = Object.fromEntries(
      buildWeightedEventCandidates(era1Game, mockCatalog).map((item) => [
        item.id,
        item.weight,
      ]),
    );
    expect(era1Weights["era1-rent-check"]).toBeGreaterThan(2.5);
    expect(era1Weights["era2-viral-hook"]).toBeUndefined();
    expect(era1Weights["needs-work"]).toBeUndefined();

    // Month 72 is Era 2 (M61-M120) with active work, high reputation, financial strain & tension
    const busyGame = createTestGame();
    busyGame.band.energy = 28; // < 35 low energy boost
    busyGame.band.reputation = 60;
    busyGame.calendar.completedMonths = 71; // Month 72 (Era 2)
    busyGame.band.conflictPenalty = 3;
    busyGame.financialCrisis = {
      active: true,
      monthsRemaining: 4,
      consecutiveNegativeMonths: 6,
    };
    busyGame.activeWork = {
      id: "work-1",
      kind: "single",
      workingTitle: "霓虹样本",
      direction: "commercial",
      leadWriterMemberId: busyGame.members[0].id,
      inspirationIds: [],
      inspirationNames: [],
      featuredSingleIds: [],
      stepsCompleted: 1,
      totalSteps: 2,
      eventQualityDelta: 0,
      startedInMonth: 72,
    };
    busyGame.releasedWorks = [
      {
        id: "rel-1",
        kind: "single",
        title: "夜车",
        coverId: "indie-stage-light",
        direction: "commercial",
        leadWriterMemberId: busyGame.members[0].id,
        inspirationIds: [],
        inspirationNames: [],
        featuredSingleIds: [],
        releasedInMonth: 65,
        eraId: "shortVideoBoom",
        criticScore: 8.1,
        chartPeak: 9,
        chartLabel: "全网热歌榜 #9",
        comments: [],
        streams: 35_000,
        grossRevenue: 14_000,
        netRevenue: 14_000,
        royaltyMonthsRemaining: 4,
        totalRoyalties: 1_200,
        awardWon: null,
      },
    ];
    busyGame.members[0].hiddenTags = ["共同创作"];

    const busyWeights = Object.fromEntries(
      buildWeightedEventCandidates(busyGame, mockCatalog).map((item) => [
        item.id,
        item.weight,
      ]),
    );

    const calmGame = createTestGame();
    calmGame.calendar.completedMonths = 71;
    const calmWeights = Object.fromEntries(
      buildWeightedEventCandidates(calmGame, mockCatalog).map((item) => [
        item.id,
        item.weight,
      ]),
    );

    expect(busyWeights["industry-base"]).toBeGreaterThan(
      calmWeights["industry-base"],
    );
    expect(busyWeights["era2-viral-hook"]).toBeGreaterThan(3);
    expect(busyWeights["work-active"]).toBeGreaterThan(1);
    expect(calmWeights["work-active"]).toBeUndefined();
    expect(busyWeights["needs-work"]).toBeDefined();
    expect(calmWeights["needs-work"]).toBeUndefined();
    // Conflict + low energy boost member tension event
    expect(busyWeights["member-tension"]).toBeGreaterThan(
      calmWeights["member-tension"],
    );
    expect(busyWeights["tag-callback"]).toBeGreaterThan(2.5);
    expect(calmWeights["tag-callback"]).toBeUndefined();
  });

  it("进入工作站准备月初事件时向 store 传入带权重的候选数组", async () => {
    const base = createTestGame();
    const prepareEventSpy = vi.fn().mockReturnValue(null);
    const originalPrepareEvent = useGameStore.getState().prepareEvent;
    useGameStore.setState({
      game: {
        ...base,
        calendar: {
          ...base.calendar,
          completedMonths: 2,
          month: 3,
        },
        month: {
          ...base.month,
          eventPrepared: false,
        },
      },
      hydrated: true,
      prepareEvent: prepareEventSpy,
    });

    try {
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole("button", { name: "继续游戏" }));

      await waitFor(() => {
        expect(prepareEventSpy).toHaveBeenCalledTimes(1);
      });
      await screen.findByRole("region", { name: "本月通告" });
      const candidates = prepareEventSpy.mock.calls[0][0] as Array<{
        id: string;
        weight: number;
      }>;
      expect(candidates.length).toBeGreaterThan(0);
      expect(candidates[0]).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          weight: expect.any(Number),
        }),
      );
    } finally {
      useGameStore.setState({ prepareEvent: originalPrepareEvent });
    }
  });
});
