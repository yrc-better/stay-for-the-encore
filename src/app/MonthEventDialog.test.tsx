import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { resolvePublicPath } from "../config/runtime";
import { prepareMonthEvent } from "../domain";
import { useGameStore } from "../store";
import { createTestGame } from "../test/fixtures";
import { MonthEventDialog, effectSummary } from "./MonthEventDialog";

function prepareDialogEvent(eventId: string) {
  let game = createTestGame();
  game = {
    ...game,
    calendar: {
      ...game.calendar,
      completedMonths: 2,
      month: 3,
    },
    month: {
      ...game.month,
      eventPrepared: false,
    },
  };
  return prepareMonthEvent(game, [eventId]);
}

function BoundEventDialog() {
  const game = useGameStore((state) => state.game);
  return game ? <MonthEventDialog game={game} /> : null;
}

describe("月初事件弹窗", () => {
  beforeEach(() => {
    useGameStore.setState({
      game: prepareDialogEvent("rainy-rehearsal"),
      hydrated: true,
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
    });
  });

  it("选择前隐藏精确结果，选择后结算并写入事件历史", async () => {
    const user = userEvent.setup();
    render(<BoundEventDialog />);

    expect(
      screen.getByRole("dialog", { name: "暴雨中的排练日" }),
    ).toBeInTheDocument();
    expect(
      document.querySelector(
        `img[src="${resolvePublicPath("/assets/events/pools/life.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/归属感 \+1/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /取消这次集合/ }));

    expect(useGameStore.getState().game?.pendingEvent).toBeNull();
    expect(useGameStore.getState().game?.eventHistory).toHaveLength(1);
    expect(screen.getByText("没有数值变化")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "继续本月" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("正确显示负数资金效果", async () => {
    const user = userEvent.setup();
    useGameStore.setState({
      game: prepareDialogEvent("broken-cable"),
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
    });
    render(<BoundEventDialog />);

    await user.click(screen.getByRole("button", { name: /换一套可靠的线材/ }));

    expect(screen.getByText("资金 -¥500")).toBeInTheDocument();
    expect(useGameStore.getState().game?.band.funds).toBe(9_500);
  });

  it("为 v3 新增的 albumQuality、bandModifier 和 triggerSpecialEnding 渲染清晰的中文效果徽章", async () => {
    expect(effectSummary({ type: "albumQuality", delta: 0.5 })).toBe(
      "专辑质量 +0.5 星",
    );
    expect(effectSummary({ type: "albumQuality", delta: -0.5 })).toBe(
      "专辑质量 -0.5 星",
    );
    expect(
      effectSummary({
        type: "bandModifier",
        field: "conflictPenalty",
        amount: 2,
      }),
    ).toBe("冲突惩罚 +2");
    expect(
      effectSummary({
        type: "bandModifier",
        field: "temporaryTeamBonus",
        amount: 3,
      }),
    ).toBe("临时团魂 +3");
    expect(
      effectSummary({
        type: "bandModifier",
        field: "socialContacts",
        amount: 10,
      }),
    ).toBe("人脉 +10");
    expect(
      effectSummary({
        type: "bandModifier",
        field: "albumInspirationBonus",
        amount: 4,
      }),
    ).toBe("专辑灵感 +4");
    expect(
      effectSummary({
        type: "triggerSpecialEnding",
        title: "巅峰谢幕",
        summary: "定格传奇",
      }),
    ).toBe("触发特殊结局：巅峰谢幕");

    const user = userEvent.setup();
    const specialGame = createTestGame();
    specialGame.calendar.completedMonths = 143;
    specialGame.calendar.year = 12;
    specialGame.calendar.month = 12;
    specialGame.band.unlockedVenueLevel = 4;
    specialGame.band.basePopularity = 80;
    specialGame.month.eventPrepared = false;
    useGameStore.setState({
      game: prepareMonthEvent(specialGame, [
        "special-farewell-encore-proposal",
      ]),
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
    });

    render(<BoundEventDialog />);
    await user.click(
      screen.getByRole("button", {
        name: /接受提议，在巅峰之夜画下传奇句点/,
      }),
    );

    expect(screen.getByText("触发特殊结局：巅峰谢幕")).toBeInTheDocument();
    expect(useGameStore.getState().game?.status).toBe("ended");
    expect(useGameStore.getState().game?.endingReason).toBe("specialStory");
  });
});
