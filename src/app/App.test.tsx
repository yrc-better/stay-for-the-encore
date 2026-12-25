import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

describe("月初流程与去弹窗通告板", () => {
  beforeEach(() => {
    useGameStore.setState({
      game: gameWithEventAndOpportunity(),
      hydrated: true,
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
    });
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

    expect(
      screen.getByRole("tab", { name: /演出/ }),
    ).toHaveAttribute("aria-selected", "true");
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

  it("按风格、生涯阶段、在制专辑、危机状态与剧情标签构建加权事件候选", () => {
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
        id: "era3-event",
        pool: "performance",
        title: "转折期事件",
        text: "文本",
        minMonth: 72,
        weight: 1,
        choices: [mockChoice],
      },
      {
        id: "album-active",
        pool: "album",
        title: "专辑事件",
        text: "文本",
        requiresActiveAlbum: true,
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

    const popGame = createTestGame();
    popGame.band.genre = "pop";
    popGame.calendar.completedMonths = 71; // month 72 (era 3: 6-10 yrs)
    popGame.band.conflictPenalty = 3;
    popGame.financialCrisis = {
      active: true,
      monthsRemaining: 4,
      consecutiveNegativeMonths: 6,
    };
    popGame.activeAlbum = {
      id: "alb-1",
      workingTitle: "霓虹样本",
      coverId: null,
      startedInMonth: 70,
      progress: 30,
      quality: null,
      direction: "commercial",
      eventQualityDelta: 0,
      creationCheckpointResolved: false,
      arrangementCheckpointResolved: false,
      recordingCheckpointResolved: false,
    };
    popGame.members[0].hiddenTags = ["共同创作"];

    const popWeights = Object.fromEntries(
      buildWeightedEventCandidates(popGame, mockCatalog).map((item) => [
        item.id,
        item.weight,
      ]),
    );

    const indieGame = createTestGame();
    indieGame.band.genre = "indie";
    indieGame.calendar.completedMonths = 71;
    const indieWeights = Object.fromEntries(
      buildWeightedEventCandidates(indieGame, mockCatalog).map((item) => [
        item.id,
        item.weight,
      ]),
    );

    // Pop commercial multiplier (1.25) + financial crisis boost (1.45) > Indie (0.85)
    expect(popWeights["industry-base"]).toBeGreaterThan(
      indieWeights["industry-base"],
    );
    expect(indieWeights["industry-base"]).toBe(0.85);
    // Era 3 match boosts era3-event above base weight 1
    expect(popWeights["era3-event"]).toBeGreaterThan(1.5);
    // Active album boosts album event
    expect(popWeights["album-active"]).toBeGreaterThan(1);
    expect(indieWeights["album-active"]).toBeUndefined();
    // Conflict penalty boosts member event
    expect(popWeights["member-tension"]).toBeGreaterThan(
      indieWeights["member-tension"],
    );
    // Matching hidden tag callback event gets boosted (plus financial strain life boost)
    expect(popWeights["tag-callback"]).toBeGreaterThan(2);
    expect(indieWeights["tag-callback"]).toBeUndefined();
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
