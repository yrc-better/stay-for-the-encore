import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AUDIO_SETTINGS_STORAGE_KEY,
  resetSoundEngine,
} from "../../audio/soundEngine";
import {
  FEEDBACK_API_URL,
  resolvePublicPath,
} from "../../config/runtime";
import { PLAYER_AVATARS } from "../../data/avatars";
import { useGameStore } from "../../store";
import { createTestGame } from "../../test/fixtures";
import { Workstation } from "./Workstation";

const originalPerformAction = useGameStore.getState().performAction;

describe("后台工作站", () => {
  beforeEach(() => {
    window.localStorage.removeItem(AUDIO_SETTINGS_STORAGE_KEY);
    resetSoundEngine();
    useGameStore.setState({
      game: createTestGame(),
      hydrated: true,
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
      performAction: originalPerformAction,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("展示乐队档案、生涯阶段，并内联非阻塞执行普通行动", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    expect(screen.getAllByText("潮汐背面").length).toBeGreaterThan(0);
    expect(screen.getAllByText("初创期").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === "SPAN" &&
          element.textContent?.replace(/\s+/g, "") === "成立第1年第1月",
      ),
    ).toBeInTheDocument();

    const partTimeCard = screen.getByRole("heading", { name: "兼职" }).closest(
      "article",
    );
    expect(partTimeCard).not.toBeNull();
    await user.click(
      within(partTimeCard as HTMLElement).getByRole("button", {
        name: "执行",
      }),
    );

    // 普通行动不弹出强阻塞 ActionResultDialog，直接在右栏实时动态流中反馈
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(liveFeed).toHaveTextContent("兼职");
    expect(liveFeed).toHaveTextContent("兼职收入存入乐队公共账户");
    expect(liveFeed).toHaveTextContent("资金+¥3,000");
    expect(liveFeed).toHaveTextContent("林遥 状态-1级");
    expect(liveFeed).not.toHaveTextContent("乐队全员 状态");

    expect(useGameStore.getState().game?.band.funds).toBe(13_000);
    expect(useGameStore.getState().game?.month.actionPointsRemaining).toBe(2);
    expect(
      within(partTimeCard as HTMLElement).getByRole("button", {
        name: "本月已执行",
      }),
    ).toBeDisabled();
  });

  it("左栏点击阵容速览成员会跳转到成员页并完整展示主角五维", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    const rosterStrip = screen.getByRole("region", { name: "乐队阵容速览" });
    await user.click(
      within(rosterStrip).getByRole("button", { name: /查看成员 林遥/ }),
    );

    expect(screen.getByRole("tab", { name: /成员/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("队长档案 · 主角五维")).toBeInTheDocument();
    const playerStats = screen.getByLabelText("林遥的五维能力");
    expect(within(playerStats).getByText("专业")).toBeInTheDocument();
    expect(within(playerStats).getByText("创作")).toBeInTheDocument();
    expect(within(playerStats).getByText("表现")).toBeInTheDocument();
    expect(within(playerStats).getByText("热度")).toBeInTheDocument();
    expect(within(playerStats).getByText("归属感")).toBeInTheDocument();
  });

  it("剩余行动点大于 0 时弹出确认弹窗，结算后展示上月账单小票", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "结束本月" }));
    const confirmDialog = screen.getByRole("dialog", { name: "结束本月" });
    expect(confirmDialog).toHaveTextContent("3 点，将在月末用于恢复主角状态");

    await user.click(
      within(confirmDialog).getByRole("button", { name: "确认结算" }),
    );

    const game = useGameStore.getState().game;
    expect(game?.calendar.month).toBe(2);
    expect(game?.band.funds).toBe(9_000);
    expect(game?.month.actionPointsRemaining).toBe(3);
    expect(game?.month.usedActions).toEqual([]);

    const receipt = screen.getByRole("region", { name: "上月账单小票" });
    expect(receipt).toHaveTextContent("第 1 月");
    expect(receipt).toHaveTextContent("-¥1,000");
    expect(receipt).toHaveTextContent("¥9,000");
    expect(receipt).toHaveTextContent("主角 +2级 / 队友 +1级");
  });

  it("剩余行动点为 0 时点击结束本月直接结算，不弹出额外确认弹窗", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          actionPointsRemaining: 0,
        },
      },
    });
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "结束本月" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGameStore.getState().game?.calendar.month).toBe(2);
    expect(useGameStore.getState().game?.band.funds).toBe(9_000);
    expect(
      screen.getByRole("region", { name: "上月账单小票" }),
    ).toBeInTheDocument();
  });

  it("完整展示行动的固定收益、状态代价和资金成本", () => {
    render(<Workstation />);

    const partTimeCard = screen.getByRole("heading", { name: "兼职" }).closest(
      "article",
    );
    expect(partTimeCard).not.toBeNull();
    expect(
      within(partTimeCard as HTMLElement).getByText("乐队资金 +¥3,000"),
    ).toBeInTheDocument();
    expect(
      within(partTimeCard as HTMLElement).getByText("主角状态下降一级"),
    ).toBeInTheDocument();

    const promotionCard = screen.getByRole("heading", { name: "宣传" }).closest(
      "article",
    );
    expect(promotionCard).not.toBeNull();
    expect(
      within(promotionCard as HTMLElement).getByText("1 AP + ¥1,000"),
    ).toBeInTheDocument();
    expect(
      within(promotionCard as HTMLElement).getByText("乐队基础人气 +2"),
    ).toBeInTheDocument();
  });

  it("右栏通告板支持一键跳转到演出页或经营页，也可按需打开详情弹窗", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          opportunitiesPrepared: true,
          performanceInvitations: [
            {
              id: "inv-live",
              venueId: "small-livehouse",
              venueName: "夜航 Livehouse",
              title: "夜航拼盘专场",
              venueLevel: 1,
              fee: 3_200,
              basePopularity: 2,
              actionPointCost: 2,
              difficulty: 28,
              expiresAtMonth: 1,
            },
          ],
          commercialOffers: [
            {
              id: "comm-1",
              kind: "brandPromotion",
              title: "独立咖啡品牌联动",
              description: "在社交平台分享排练日常。",
              payout: 6_000,
              popularityGain: 1,
              belongingChange: 0,
              expiresAtMonth: 1,
            },
          ],
          contractOffers: [
            {
              id: "contract-1",
              kind: "smallLabel",
              title: "海风独立厂牌邀约",
              signingBonus: 18_000,
              durationMonths: 18,
              albumsRequired: 1,
              expiresAtMonth: 1,
            },
          ],
        },
      },
    });
    render(<Workstation />);

    const noticeBoard = screen.getByRole("region", { name: "本月通告" });
    expect(within(noticeBoard).getByText("3 条")).toBeInTheDocument();

    await user.click(
      within(noticeBoard).getByRole("button", {
        name: "前往演出处理夜航拼盘专场",
      }),
    );
    expect(screen.getByRole("tab", { name: /演出/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.click(
      within(noticeBoard).getByRole("button", {
        name: "前往经营处理独立咖啡品牌联动",
      }),
    );
    expect(screen.getByRole("tab", { name: /经营/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.click(
      within(noticeBoard).getByRole("button", { name: "详情" }),
    );
    const opportunityDialog = screen.getByRole("dialog", { name: "本月机会" });
    expect(
      within(opportunityDialog).getByText("海风独立厂牌邀约"),
    ).toBeInTheDocument();
    await user.click(
      within(opportunityDialog).getByRole("button", { name: "返回工作台" }),
    );
    expect(
      screen.queryByRole("dialog", { name: "本月机会" }),
    ).not.toBeInTheDocument();
  });

  it("支持键盘快捷键 1-5 切换工作页和 E 结束本月，在输入或弹窗打开时自动忽略", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.keyboard("2");
    expect(screen.getByRole("tab", { name: /成员/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.keyboard("3");
    expect(screen.getByRole("tab", { name: /专辑/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.keyboard("4");
    expect(screen.getByRole("tab", { name: /演出/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.keyboard("5");
    expect(screen.getByRole("tab", { name: /经营/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.keyboard("1");
    expect(screen.getByRole("tab", { name: /总览/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // 打开设置弹窗并在输入框中输入 2 和 e，不应触发切页或结束本月
    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });
    const textarea = within(settingsDialog).getByRole("textbox", {
      name: "反馈内容",
    });
    await user.type(textarea, "2e");
    expect(textarea).toHaveValue("2e");
    expect(screen.getByRole("tab", { name: /总览/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.queryByRole("dialog", { name: "结束本月" }),
    ).not.toBeInTheDocument();

    await user.click(
      within(settingsDialog).getByRole("button", { name: "关闭设置" }),
    );

    // 关闭弹窗后按 e（AP > 0）弹出结算确认
    await user.keyboard("e");
    const confirmDialog = screen.getByRole("dialog", { name: "结束本月" });
    await user.click(
      within(confirmDialog).getByRole("button", { name: "继续安排" }),
    );

    // AP = 0 时按 e 直接结算本月
    act(() => {
      const current = useGameStore.getState().game!;
      useGameStore.setState({
        game: {
          ...current,
          month: {
            ...current.month,
            actionPointsRemaining: 0,
          },
        },
      });
    });

    await user.keyboard("e");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGameStore.getState().game?.calendar.month).toBe(2);
  });

  it("成员训练完成后直接内联结算并禁用所有成员页训练入口", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("tab", { name: /成员/ }));
    const trainingButtons = screen.getAllByRole("button", { name: "安排训练" });
    await user.click(trainingButtons[0]);
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "确认训练",
      }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(liveFeed).toHaveTextContent("成员训练");

    const usedButtons = screen.getAllByRole("button", { name: "本月已执行" });
    expect(usedButtons).toHaveLength(4);
    usedButtons.forEach((button) => expect(button).toBeDisabled());
  });

  it("训练执行失败时在训练弹窗内显示原因", async () => {
    const user = userEvent.setup();
    const game = createTestGame();
    useGameStore.setState({
      game,
      performAction: () => ({
        ok: false,
        state: game,
        error: {
          code: "ACTION_ALREADY_USED",
          message: "同一个行动每个月只能执行一次",
        },
      }),
    });
    render(<Workstation />);

    await user.click(screen.getByRole("tab", { name: /成员/ }));
    await user.click(screen.getAllByRole("button", { name: "安排训练" })[0]);
    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "确认训练" }),
    );

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "同一个行动每个月只能执行一次",
    );
  });

  it("可以从左栏打开完整乐队履历", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "乐队履历" }));

    const dialog = screen.getByRole("dialog", { name: "乐队生涯履历" });
    expect(within(dialog).getByText("乐队成立")).toBeInTheDocument();
    expect(within(dialog).getByText("第 0 月")).toBeInTheDocument();
  });

  it("专辑达到关键检查点时弹出高影响结果弹窗，普通推进则内联反馈", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    // 0% -> 10% 普通制作：内联反馈，不弹 ActionResultDialog
    await user.click(screen.getByRole("tab", { name: /专辑/ }));
    await user.click(screen.getByRole("button", { name: "推进制作" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "制作专辑" })).getByRole(
        "button",
        { name: /普通制作/ },
      ),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "本月实时动态" }),
    ).toHaveTextContent("制作专辑");

    // 模拟已推进至 30%，再次推进跨过 40% 创作成型节点 -> 弹出 ActionResultDialog
    act(() => {
      const current = useGameStore.getState().game!;
      useGameStore.setState({
        game: {
          ...current,
          month: {
            ...current.month,
            usedActions: [],
            actionPointsRemaining: 3,
          },
          activeAlbum: {
            ...current.activeAlbum!,
            progress: 30,
          },
        },
      });
    });

    await user.click(screen.getByRole("button", { name: "推进制作" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "制作专辑" })).getByRole(
        "button",
        { name: /普通制作/ },
      ),
    );

    const checkpointDialog = screen.getByRole("dialog", { name: "制作专辑" });
    expect(checkpointDialog).toHaveTextContent("专辑创作成型");
    await user.click(
      within(checkpointDialog).getByRole("button", { name: "继续本月" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("完整走通 3 步 Encore 互动演出弹窗并在回到后台后写入实时动态", async () => {
    const user = userEvent.setup();
    const onPlaySound = vi.fn();
    render(<Workstation onPlaySound={onPlaySound} />);

    await user.click(screen.getByRole("tab", { name: "演出" }));
    const performanceButton = screen.getAllByRole("button", {
      name: /安排.*自主演出/,
    })[0];
    await user.click(performanceButton);

    // Step 1: 登台策略（未发专辑时「强推新专曲目」禁用）
    const liveDialog = screen.getByRole("dialog", { name: /自主演出/ });
    expect(within(liveDialog).getByText("1 登台策略")).toBeInTheDocument();
    expect(
      within(liveDialog).getByRole("button", { name: /强推新专曲目/ }),
    ).toBeDisabled();

    await user.click(
      within(liveDialog).getByRole("button", { name: /稳妥经典歌单/ }),
    );
    expect(onPlaySound).toHaveBeenCalledWith("rehearsalBeat");

    // Step 2: 现场突发瞬间（带检定属性徽章的 2 个战术选项）
    const momentSection = within(liveDialog).getByRole("region", {
      name: "处理现场突发瞬间",
    });
    const momentOptions = within(momentSection).getAllByRole("button");
    expect(momentOptions).toHaveLength(2);
    expect(momentSection).toHaveTextContent(/(演奏力|舞台力|团魂|设备)检定/);

    await user.click(momentOptions[0]);

    // Step 3: Encore 返场抉择（若未触发事故直接结算）
    const encoreSection = within(liveDialog).queryByRole("region", {
      name: "Encore 返场抉择",
    });
    if (encoreSection) {
      expect(
        within(encoreSection).getByRole("button", { name: /准时谢幕/ }),
      ).toBeInTheDocument();
      const encoreButton = within(encoreSection).getByRole("button", {
        name: /留下来加演一首（Encore!）/,
      });
      expect(encoreButton).toHaveTextContent("全员状态额外 -1 级");
      await user.click(encoreButton);
    }

    // Settled Summary View
    const settledSection = within(liveDialog).getByRole("region", {
      name: "演出结算战报",
    });
    expect(settledSection).toHaveTextContent("净收益");
    expect(settledSection).toHaveTextContent("人气变化");
    expect(settledSection).toHaveTextContent("乐队全员 状态");
    expect(
      onPlaySound.mock.calls.some(([cue]) =>
        ["showLegendary", "showAccident", "actionComplete"].includes(cue),
      ),
    ).toBe(true);

    await user.click(
      within(liveDialog).getByRole("button", { name: "回到后台" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(within(liveFeed).getByText("乐队全员 状态")).toBeInTheDocument();
    expect(useGameStore.getState().game?.performanceRecords).toHaveLength(1);
  });

  it("刷新后若存在未完成的 activePerformance 会自动恢复到对应演出步骤", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          activePerformance: {
            plan: {
              kind: "invited",
              venueLevel: 2,
              fee: 6_500,
              basePopularity: 2,
              actionPointCost: 2,
              title: "海风 Livehouse 专场",
            },
            stage: "encore",
            approach: "steadySetlist",
            momentId: "snapped-high-e",
            momentTitle: "高音弦在副歌前崩断",
            momentText: "主音吉他在推弦顶点绷断了一弦。",
            momentOptions: [],
            chosenMomentOptionId: "crowd-singalong-cover",
            momentOutcomeText: "应对奏效！现场张力显著抬升。",
            accumulatedDifferenceBonus: 7,
            accumulatedPopularityBonus: 2,
            accumulatedBelongingDelta: 0,
            accumulatedStatusDelta: 0,
            preliminaryDifference: 14,
            preliminaryRating: "crowdIgnited",
            encoreAttempted: false,
            encoreSucceeded: null,
          },
        },
      },
    });

    render(<Workstation />);

    const dialog = screen.getByRole("dialog", { name: "海风 Livehouse 专场" });
    expect(
      within(dialog).getByRole("region", { name: "Encore 返场抉择" }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("全场沸腾")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: /准时谢幕/ }),
    );
    expect(
      within(dialog).getByRole("region", { name: "演出结算战报" }),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "回到后台" }));
    expect(useGameStore.getState().game?.month.activePerformance).toBeNull();
  });

  it("乐队全员统一恢复状态时在内联动态流合并为一条正向变化", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    const teamBuildingCard = screen.getByRole("heading", {
      name: "团建",
    }).closest("article");
    expect(teamBuildingCard).not.toBeNull();
    await user.click(
      within(teamBuildingCard as HTMLElement).getByRole("button", {
        name: "执行",
      }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(within(liveFeed).getByText("乐队全员 状态")).toBeInTheDocument();
    expect(within(liveFeed).getByText("+1级")).toBeInTheDocument();
    expect(within(liveFeed).queryByText("林遥 状态")).not.toBeInTheDocument();
  });

  it("成员触及状态边界时保留逐人变化，不误报乐队全员", async () => {
    const user = userEvent.setup();
    const game = createTestGame();
    game.members[0].status = "excellent";
    useGameStore.setState({ game });
    render(<Workstation />);

    const teamBuildingCard = screen.getByRole("heading", {
      name: "团建",
    }).closest("article");
    await user.click(
      within(teamBuildingCard as HTMLElement).getByRole("button", {
        name: "执行",
      }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(within(liveFeed).queryByText("乐队全员 状态")).not.toBeInTheDocument();
    expect(within(liveFeed).queryByText("林遥 状态")).not.toBeInTheDocument();
    expect(within(liveFeed).getAllByText(/状态$/)).toHaveLength(4);
  });

  it("支持顶栏快捷保存以及在设置内手动保存并显示全局存档提示", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("tab", { name: /专辑/ }));
    await user.click(screen.getByRole("button", { name: "快捷保存" }));

    let status = screen.getByRole("region", { name: "存档状态" });
    expect(within(status).getByText("当前进度已保存。")).toBeInTheDocument();
    await user.click(
      within(status).getByRole("button", { name: "关闭通知" }),
    );
    expect(
      screen.queryByRole("region", { name: "存档状态" }),
    ).not.toBeInTheDocument();

    const settingsButton = screen.getByRole("button", { name: "设置" });
    await user.click(settingsButton);
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });
    expect(within(settingsDialog).getByText("本地存档")).toBeInTheDocument();
    expect(
      within(settingsDialog).getByText("主动结束生涯"),
    ).toBeInTheDocument();

    await user.click(
      within(settingsDialog).getByRole("button", { name: "手动保存" }),
    );

    status = screen.getByRole("region", { name: "存档状态" });
    expect(within(status).getByText("当前进度已保存。")).toBeInTheDocument();

    await user.click(
      within(status).getByRole("button", { name: "关闭通知" }),
    );
    expect(
      screen.queryByRole("region", { name: "存档状态" }),
    ).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "设置" }),
    ).not.toBeInTheDocument();
    expect(settingsButton).toHaveFocus();
  });

  it("设置内二次确认后才能主动结束生涯", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });

    await user.click(
      within(settingsDialog).getByRole("button", { name: "主动结束" }),
    );
    expect(useGameStore.getState().game?.status).toBe("active");

    const confirmation = within(settingsDialog).getByRole("alert");
    const continueButton = within(confirmation).getByRole("button", {
      name: "继续经营",
    });
    expect(continueButton).toHaveFocus();

    await user.click(continueButton);
    expect(useGameStore.getState().game?.status).toBe("active");
    expect(within(settingsDialog).queryByRole("alert")).not.toBeInTheDocument();

    await user.click(
      within(settingsDialog).getByRole("button", { name: "主动结束" }),
    );
    await user.click(
      within(settingsDialog).getByRole("button", { name: "确认结束" }),
    );

    expect(useGameStore.getState().game?.status).toBe("ended");
    expect(
      screen.queryByRole("dialog", { name: "设置" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "潮汐背面生涯档案" }),
    ).toBeInTheDocument();
  });

  it("可以在设置内提交游戏反馈且前端请求不包含收件地址", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });

    await user.selectOptions(
      within(settingsDialog).getByRole("combobox", { name: "反馈类型" }),
      "balance",
    );
    await user.type(
      within(settingsDialog).getByRole("textbox", { name: "反馈内容" }),
      "演出收益偏低，希望场地解锁节奏更顺畅。",
    );
    await user.click(
      within(settingsDialog).getByRole("button", { name: "提交反馈" }),
    );

    await waitFor(() => {
      expect(
        within(settingsDialog).getByRole("status"),
      ).toHaveTextContent("反馈已送达");
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      FEEDBACK_API_URL,
      expect.objectContaining({
        method: "POST",
      }),
    );

    const requestInit = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(requestInit.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      category: "balance",
      message: "演出收益偏低，希望场地解锁节奏更顺畅。",
      website: "",
      context: {
        bandName: "潮汐背面",
        genre: "indie",
        year: 1,
        month: 1,
      },
    });
    expect(body.submissionId).toEqual(expect.any(String));
    expect(body.submittedAt).toEqual(expect.any(String));
    expect(body).not.toHaveProperty("to");
    expect(body).not.toHaveProperty("email");
  });

  it("反馈提交期间禁用重复操作并显示进度", async () => {
    let resolveFetch!: (response: Response) => void;
    const fetchMock = vi.fn().mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });
    const feedbackInput = within(settingsDialog).getByRole("textbox", {
      name: "反馈内容",
    });
    await user.type(feedbackInput, "希望增加更多演出随机事件。");
    await user.click(
      within(settingsDialog).getByRole("button", { name: "提交反馈" }),
    );

    expect(
      within(settingsDialog).getByRole("button", { name: "正在提交" }),
    ).toBeDisabled();
    expect(feedbackInput).toBeDisabled();

    resolveFetch(Response.json({ ok: true }, { status: 202 }));
    await waitFor(() => {
      expect(
        within(settingsDialog).getByRole("status"),
      ).toHaveTextContent("反馈已送达");
    });
  });

  it("反馈无效时聚焦字段，投递失败时保留草稿和幂等标识", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: false,
          message: "反馈暂时未能送达，请稍后再试。",
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });
    const feedbackInput = within(settingsDialog).getByRole("textbox", {
      name: "反馈内容",
    });

    await user.type(feedbackInput, "太短");
    await user.click(
      within(settingsDialog).getByRole("button", { name: "提交反馈" }),
    );
    expect(within(settingsDialog).getByRole("alert")).toHaveTextContent(
      "请填写 5 到 1000 个字符的反馈",
    );
    expect(feedbackInput).toHaveFocus();
    expect(feedbackInput).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();

    await user.clear(feedbackInput);
    await user.type(feedbackInput, "希望增加更多演出随机事件。");
    await user.click(
      within(settingsDialog).getByRole("button", { name: "提交反馈" }),
    );

    await waitFor(() => {
      expect(within(settingsDialog).getByRole("alert")).toHaveTextContent(
        "反馈暂时未能送达，请稍后再试。",
      );
    });
    expect(feedbackInput).toHaveValue("希望增加更多演出随机事件。");
    expect(feedbackInput).not.toHaveAttribute("aria-invalid");

    const firstRequest = fetchMock.mock.calls[0][1] as RequestInit;
    const firstBody = JSON.parse(String(firstRequest.body)) as Record<
      string,
      unknown
    >;

    await user.click(
      within(settingsDialog).getByRole("button", { name: "关闭设置" }),
    );
    const currentGame = useGameStore.getState().game!;
    act(() => {
      useGameStore.setState({
        game: {
          ...currentGame,
          calendar: {
            ...currentGame.calendar,
            month: 2,
          },
        },
      });
    });
    await user.click(screen.getByRole("button", { name: "设置" }));
    const reopenedDialog = screen.getByRole("dialog", { name: "设置" });
    const reopenedInput = within(reopenedDialog).getByRole("textbox", {
      name: "反馈内容",
    });
    expect(reopenedInput).toHaveValue("希望增加更多演出随机事件。");

    await user.click(
      within(reopenedDialog).getByRole("button", { name: "提交反馈" }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const secondRequest = fetchMock.mock.calls[1][1] as RequestInit;
    const secondBody = JSON.parse(String(secondRequest.body)) as Record<
      string,
      unknown
    >;
    expect(secondBody.submissionId).toBe(firstBody.submissionId);
    expect(secondBody.submittedAt).toBe(firstBody.submittedAt);
    expect(secondBody).toEqual(firstBody);
  });

  it("提交中关闭并重开设置时持续展示进度和最终结果", async () => {
    let resolveFetch!: (response: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
      ),
    );
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    let settingsDialog = screen.getByRole("dialog", { name: "设置" });
    await user.type(
      within(settingsDialog).getByRole("textbox", { name: "反馈内容" }),
      "第一条仍在发送中的反馈。",
    );
    await user.click(
      within(settingsDialog).getByRole("button", { name: "提交反馈" }),
    );
    await user.click(
      within(settingsDialog).getByRole("button", { name: "关闭设置" }),
    );

    await user.click(screen.getByRole("button", { name: "设置" }));
    settingsDialog = screen.getByRole("dialog", { name: "设置" });
    const reopenedInput = within(settingsDialog).getByRole("textbox", {
      name: "反馈内容",
    });
    expect(reopenedInput).toBeDisabled();
    expect(
      within(settingsDialog).getByRole("button", { name: "正在提交" }),
    ).toBeDisabled();

    await act(async () => {
      resolveFetch(Response.json({ ok: true }, { status: 202 }));
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(
        within(settingsDialog).getByRole("status"),
      ).toHaveTextContent("反馈已送达");
    });
    expect(reopenedInput).toHaveValue("");
    expect(reopenedInput).not.toBeDisabled();
  });

  it("头像资源启用后会自动使用 futureAssetPath", () => {
    const avatar = PLAYER_AVATARS.find(
      (item) => item.id === "player-midnight",
    )!;
    const portrait = avatar.portrait as { available: boolean };
    const previousAvailability = portrait.available;
    portrait.available = true;

    try {
      render(<Workstation />);
      expect(
        document.querySelector(
          `img[src="${resolvePublicPath(
            "/assets/portraits/player/player-midnight.webp",
          )}"]`,
        ),
      ).toBeInTheDocument();
    } finally {
      portrait.available = previousAvailability;
    }
  });

  it("乐队结束时显示完整结局档案并可返回首页", async () => {
    const user = userEvent.setup();
    const onReturnHome = vi.fn();
    useGameStore.setState({
      game: {
        ...createTestGame(),
        status: "ended",
        endingReason: "debtBreakup",
      },
    });
    render(<Workstation onReturnHome={onReturnHome} />);

    const dialog = screen.getByRole("dialog", {
      name: "潮汐背面生涯档案",
    });
    expect(within(dialog).getByText("债务危机，乐队解散")).toBeInTheDocument();
    expect(within(dialog).getAllByText("潮汐背面").length).toBeGreaterThan(0);
    expect(
      within(dialog).getByText(
        "没有留下正式专辑，但排练室里的声音仍被成员记得。",
      ),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "返回首页" }),
    );
    expect(onReturnHome).toHaveBeenCalledOnce();
  });

  it("顶栏静音开关与设置音效控件双向同步，并在核心交互触发对应音效", async () => {
    const user = userEvent.setup();
    const onPlaySound = vi.fn();
    render(<Workstation onPlaySound={onPlaySound} />);

    const topbarMute = screen.getByRole("button", { name: "静音" });
    expect(topbarMute).toHaveAttribute("aria-pressed", "false");
    await user.click(topbarMute);
    expect(
      screen.getByRole("button", { name: "取消静音" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });
    const volumeSlider = within(settingsDialog).getByRole("slider", {
      name: "音效音量",
    });
    expect(volumeSlider).toHaveValue("0");

    fireEvent.change(volumeSlider, { target: { value: "65" } });
    expect(within(settingsDialog).getByText("65%")).toBeInTheDocument();
    await user.click(
      within(settingsDialog).getByRole("button", { name: "关闭设置" }),
    );
    expect(screen.getByRole("button", { name: "静音" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    const rehearsalCard = screen
      .getByRole("heading", { name: "排练" })
      .closest("article") as HTMLElement;
    await user.click(within(rehearsalCard).getByRole("button"));
    expect(onPlaySound).toHaveBeenCalledWith("rehearsalBeat");

    await user.click(screen.getByRole("tab", { name: /专辑/ }));
    expect(onPlaySound).toHaveBeenCalledWith("tabSwitch");
  });

  it("发行专辑支持 6 套程序化黑胶封面实时预览并以黑胶封套展示已发行作品", async () => {
    const user = userEvent.setup();
    const onPlaySound = vi.fn();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        band: {
          ...base.band,
          funds: 25_000,
        },
        activeAlbum: {
          id: "album-ready",
          workingTitle: "午夜回声",
          progress: 100,
          quality: 4.5,
          direction: "artistic",
          eventQualityDelta: 0,
          coverId: null,
          startedInMonth: 1,
          creationCheckpointResolved: true,
          arrangementCheckpointResolved: true,
          recordingCheckpointResolved: true,
        },
      },
    });

    render(<Workstation onPlaySound={onPlaySound} />);
    await user.click(screen.getByRole("tab", { name: /专辑/ }));

    expect(
      screen.getByRole("img", { name: "潮汐背面 专辑《午夜回声》封面" }),
    ).toHaveAttribute("data-vinyl-sleeve", "true");

    await user.click(screen.getByRole("button", { name: "发行专辑" }));
    const dialog = screen.getByRole("dialog", { name: "发行专辑" });
    expect(dialog.closest(".bb-dialog-overlay")).toHaveAttribute(
      "data-genre",
      "indie",
    );
    const radios = within(dialog).getAllByRole("radio");
    expect(radios).toHaveLength(6);

    const titleInput = within(dialog).getByLabelText("专辑名称");
    await user.clear(titleInput);
    await user.type(titleInput, "霓虹回响");

    const monolithLabel = within(dialog)
      .getByText("金属巨石")
      .closest("label") as HTMLElement;
    expect(
      within(monolithLabel).getByRole("img", {
        name: "潮汐背面 专辑《霓虹回响》封面",
      }),
    ).toHaveAttribute("data-template", "monolith");

    await user.click(within(monolithLabel).getByRole("radio"));
    await user.click(within(dialog).getByRole("button", { name: "正式发行" }));

    expect(onPlaySound).toHaveBeenCalledWith("albumRelease");
    const resultDialog = screen.getByRole("dialog", { name: "制作专辑" });
    await user.click(
      within(resultDialog).getByRole("button", { name: "继续本月" }),
    );

    const releasedCover = screen.getByRole("img", {
      name: "潮汐背面 专辑《霓虹回响》封面",
    });
    expect(releasedCover).toHaveAttribute("data-template", "monolith");
    expect(releasedCover).toHaveAttribute("data-genre", "indie");
    expect(releasedCover).toHaveAttribute("data-vinyl-sleeve", "true");
    expect(useGameStore.getState().game?.releasedAlbums[0]?.coverId).toBe(
      "indie-monolith",
    );
  });

  it("支持新建专辑选择制作方向，并在专辑页展示方向、媒体乐评与长尾版税状态", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    base.band.albumInspirationBonus = 3;
    base.releasedAlbums = [
      {
        id: "alb-past-1",
        title: "潮汐档案",
        coverId: "indie-vinyl-ring",
        quality: 4.5,
        releasedInMonth: 6,
        listeners: 18_000,
        grossRevenue: 14_000,
        netRevenue: 9_000,
        direction: "artistic",
        criticScore: 8.9,
        criticBlurb: "年度必听之作。完整概念与私人叙事令人回味良久。",
        royaltyMonthsRemaining: 14,
        totalRoyalties: 3_200,
      },
      {
        id: "alb-past-0",
        title: "地下样本",
        coverId: "indie-tape-collage",
        quality: 3,
        releasedInMonth: 1,
        listeners: 4_000,
        grossRevenue: 4_500,
        netRevenue: -500,
        direction: "commercial",
        criticScore: 6.4,
        criticBlurb: "扎实诚恳的阶段答卷。",
        royaltyMonthsRemaining: 0,
        totalRoyalties: 1_800,
      },
    ];
    useGameStore.setState({ game: base });

    render(<Workstation />);
    await user.click(screen.getByRole("tab", { name: /专辑/ }));

    expect(screen.getByText("媒体评分 8.9 / 10")).toBeInTheDocument();
    expect(
      screen.getByText("“年度必听之作。完整概念与私人叙事令人回味良久。”"),
    ).toBeInTheDocument();
    expect(screen.getByText("剩余 14 个月 · 累计 ¥3,200")).toBeInTheDocument();
    expect(
      screen.getByText("长尾期已结束 · 累计 ¥1,800"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "推进制作" }));
    const dialog = screen.getByRole("dialog", { name: "制作专辑" });
    expect(within(dialog).getByText("商业抓耳")).toBeInTheDocument();
    expect(within(dialog).getByText("艺术表达")).toBeInTheDocument();
    expect(within(dialog).getByText("技术标杆")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("radio", { name: /技术标杆/ }),
    );
    await user.click(
      within(dialog).getByRole("button", { name: /普通制作/ }),
    );

    expect(useGameStore.getState().game?.activeAlbum?.direction).toBe(
      "technical",
    );
    expect(screen.getByText("方向：技术标杆")).toBeInTheDocument();
    expect(screen.getByText("专辑灵感 +3")).toBeInTheDocument();
  });

  it("在成员页展示乐队化学反应，在左栏紧凑展示人脉与动态脉搏，并在结算小票展示阶梯运营费、版税与阶段切换", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    base.band.unlockedVenueLevel = 2;
    base.band.funds = 20_000;
    base.band.socialContacts = 24;
    base.band.albumInspirationBonus = 2;
    base.band.conflictPenalty = 3;
    base.calendar.completedMonths = 23;
    base.calendar.year = 2;
    base.calendar.month = 12;
    base.releasedAlbums = [
      {
        id: "alb-royalty",
        title: "夜航录音",
        coverId: "indie-night-route",
        quality: 4,
        releasedInMonth: 18,
        listeners: 20_000,
        grossRevenue: 20_000,
        netRevenue: 15_000,
        direction: "artistic",
        criticScore: 8.2,
        criticBlurb: "耐听的独立摇滚唱片。",
        royaltyMonthsRemaining: 12,
        totalRoyalties: 2_000,
      },
    ];
    useGameStore.setState({ game: base });

    render(<Workstation />);

    // 左栏紧凑脉搏指示器：人脉、专辑灵感、冲突惩罚
    const pulse = screen.getByLabelText("乐队动态脉搏");
    expect(pulse).toHaveTextContent("人脉");
    expect(pulse).toHaveTextContent("24");
    expect(pulse).toHaveTextContent("专辑灵感");
    expect(pulse).toHaveTextContent("+2");
    expect(pulse).toHaveTextContent("冲突惩罚");
    expect(pulse).toHaveTextContent("-3");

    // 阶梯运营费（2 级：固定隔音排练房 · ¥2,500）
    expect(screen.getAllByText(/固定隔音排练房/).length).toBeGreaterThanOrEqual(
      2,
    );
    expect(screen.getAllByText(/¥2,500/).length).toBeGreaterThanOrEqual(2);

    // 成员页化学反应（默认测试阵容含顾言川[可靠] + 魏行之[可靠] -> 铁壁合奏）
    await user.click(screen.getByRole("tab", { name: /成员/ }));
    const chemistrySection = screen.getByRole("region", {
      name: "乐队化学反应",
    });
    expect(within(chemistrySection).getByText("铁壁合奏")).toBeInTheDocument();
    expect(
      within(chemistrySection).getByText("编曲演奏 +3"),
    ).toBeInTheDocument();
    expect(
      within(chemistrySection).getByText("演出判定 +2"),
    ).toBeInTheDocument();

    // 结算第 24 月 -> 展示版税收入、阶梯运营费标签与新阶段横幅
    await user.click(screen.getByRole("button", { name: "结束本月" }));
    const confirmDialog = screen.getByRole("dialog", { name: "结束本月" });
    expect(confirmDialog).toHaveTextContent("月度运营费（固定隔音排练房）");
    expect(confirmDialog).toHaveTextContent("¥2,500");

    await user.click(
      within(confirmDialog).getByRole("button", { name: "确认结算" }),
    );

    const receipt = screen.getByRole("region", { name: "上月账单小票" });
    expect(receipt).toHaveTextContent("流媒体版税");
    expect(receipt).toHaveTextContent(/\+¥/);
    expect(receipt).toHaveTextContent("运营费（固定隔音排练房）");
    expect(receipt).toHaveTextContent("-¥2,500");
    expect(receipt).toHaveTextContent("进入地下发展期（第 3-5 年）");
  });

  it("总览页挂载乐队后台场景横幅，点击成员头像会跳转到成员页并触发切页音效", async () => {
    const user = userEvent.setup();
    const onPlaySound = vi.fn();
    render(<Workstation onPlaySound={onPlaySound} />);

    const banner = screen.getByRole("region", {
      name: "潮汐背面排练室与舞台场景窗",
    });
    expect(within(banner).getByRole("list", { name: "乐队五人阵容场景" })).toBeInTheDocument();
    expect(within(banner).getByLabelText("队友现场对白")).toBeInTheDocument();

    const teammateButton = within(banner).getByRole("button", {
      name: /查看成员 顾言川/,
    });
    await user.click(teammateButton);

    expect(screen.getByRole("tab", { name: /成员/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(onPlaySound).toHaveBeenCalledWith("tabSwitch");
  });
});
