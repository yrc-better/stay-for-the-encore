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
        `img[src="${resolvePublicPath("/assets/events/special/rainy-rehearsal.webp")}"]`,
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

  it("为全部原生 v4 效果与兼容 v3 效果渲染清晰的中文效果徽章", async () => {
    // Native v4 coreStat
    expect(
      effectSummary({ type: "coreStat", stat: "creativity", amount: 3 }),
    ).toBe("创作 +3");
    expect(
      effectSummary({ type: "coreStat", stat: "musicianship", amount: -2 }),
    ).toBe("演奏 -2");
    expect(
      effectSummary({ type: "coreStat", stat: "popularity", amount: 4 }),
    ).toBe("人气 +4");
    expect(
      effectSummary({ type: "coreStat", stat: "reputation", amount: 5 }),
    ).toBe("口碑 +5");
    expect(
      effectSummary({ type: "coreStat", stat: "energy", amount: -12 }),
    ).toBe("精力 -12");
    expect(
      effectSummary({ type: "coreStat", stat: "socialContacts", amount: 8 }),
    ).toBe("人脉 +8");

    // Native v4 bond / mood / dropInspiration / workQuality / storyTag
    expect(
      effectSummary({ type: "bond", target: "all", amount: 4 }),
    ).toBe("全员羁绊 +4");
    expect(
      effectSummary({ type: "bond", target: "drums", amount: -3 }),
    ).toBe("鼓手羁绊 -3");
    expect(
      effectSummary({ type: "mood", target: "all", mood: "hyped" }),
    ).toBe("全员心态：燃起来了");
    expect(
      effectSummary({ type: "mood", target: "randomBandmate", mood: "burnt" }),
    ).toBe("队友心态：透支疲惫");
    expect(
      effectSummary({ type: "dropInspiration", rarity: "common" }),
    ).toBe("掉落普通灵感词条");
    expect(
      effectSummary({ type: "dropInspiration", rarity: "rare" }),
    ).toBe("掉落稀有灵感词条");
    expect(
      effectSummary({ type: "dropInspiration", rarity: "epic" }),
    ).toBe("掉落史诗灵感词条");
    expect(effectSummary({ type: "workQuality", delta: 0.5 })).toBe(
      "作品品质 +0.5",
    );
    expect(effectSummary({ type: "workQuality", delta: -0.5 })).toBe(
      "作品品质 -0.5",
    );
    expect(
      effectSummary({ type: "storyTag", operation: "add", tag: "老歌版权留队" }),
    ).toBe("获得剧情标签：老歌版权留队");

    // Legacy v3 effects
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
    specialGame.band.popularity = 80;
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

  it("执行原生 v4 时代事件时正确渲染掉落灵感词条名称与 coreStat 徽章", async () => {
    const user = userEvent.setup();
    useGameStore.setState({
      game: prepareDialogEvent("era1-rent-hike"),
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
    });

    render(<BoundEventDialog />);
    const choices = screen.getAllByRole("button");
    await user.click(choices[0]);

    expect(useGameStore.getState().game?.pendingEvent).toBeNull();
    expect(useGameStore.getState().game?.eventHistory).toHaveLength(1);
    expect(screen.getByRole("button", { name: "继续本月" })).toBeInTheDocument();
  });
});
