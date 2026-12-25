import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { prepareMonthEvent } from "../domain";
import { useGameStore } from "../store";
import { createTestGame } from "../test/fixtures";
import { App } from "./App";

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
});
