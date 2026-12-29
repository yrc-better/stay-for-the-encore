import {
  act,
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
import { FEEDBACK_API_URL, resolvePublicPath } from "../../config/runtime";
import { useGameStore } from "../../store";
import { createTestGame } from "../../test/fixtures";
import {
  Workstation,
  type V4AlbumsPanelProps,
  type V4EndingExperienceProps,
  type V4MembersPanelProps,
} from "./Workstation";

const originalPerformAction = useGameStore.getState().performAction;

function StubMembersPanel({
  game,
  highlightedMemberId,
}: V4MembersPanelProps) {
  return (
    <section aria-label="成员与天赋面板">
      <h3>成员与天赋</h3>
      <p>共 {game.members.length} 位成员</p>
      {highlightedMemberId && (
        <p data-testid="highlighted-member">{highlightedMemberId}</p>
      )}
    </section>
  );
}

function StubAlbumsPanel({
  game,
  onOpenCompose,
  onAbandonWork,
  onDiscardInspiration,
  onOpenRelease,
}: V4AlbumsPanelProps) {
  return (
    <section aria-label="作品与灵感面板">
      <h3>作品与灵感</h3>
      <p>已发作品 {game.releasedWorks.length} 部</p>
      <button type="button" onClick={onOpenCompose}>
        立项新作
      </button>
      {game.activeWork && (
        <button type="button" onClick={onAbandonWork}>
          放弃在制
        </button>
      )}
      {onOpenRelease && (
        <button type="button" onClick={onOpenRelease}>
          打开发行
        </button>
      )}
      {game.band.inspirations[0] && (
        <button
          type="button"
          onClick={() =>
            onDiscardInspiration(game.band.inspirations[0].instanceId)
          }
        >
          舍弃首条灵感
        </button>
      )}
    </section>
  );
}

function StubEndingExperience({ game, onReturnHome }: V4EndingExperienceProps) {
  return (
    <div role="dialog" aria-label={`${game.band.name}生涯档案`}>
      <h2>{game.endingSummary?.title ?? "生涯终章"}</h2>
      <button type="button" onClick={onReturnHome}>
        返回首页
      </button>
    </div>
  );
}

function renderWorkstation(props: Parameters<typeof Workstation>[0] = {}) {
  return render(
    <Workstation
      renderMembersPanel={(p) => <StubMembersPanel {...p} />}
      renderAlbumsPanel={(p) => <StubAlbumsPanel {...p} />}
      renderEndingExperience={(p) => <StubEndingExperience {...p} />}
      {...props}
    />,
  );
}

describe("后台工作站 Plan A（4-Tab 零重复精简架构）", () => {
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

  it("渲染精简顶栏、瘦身左栏、4大主标签、去重舞台与6大核心行动（含内联双按钮与零重复群聊）", async () => {
    const user = userEvent.setup();
    renderWorkstation();

    // 1. Minimal Topbar: Band Name, Date, Funds, AP, End Month, icon-only utilities (NO genre/era/rank badges)
    const topbar = screen.getByRole("banner", { name: "工作站顶栏" });
    expect(within(topbar).getByRole("heading", { name: "潮汐背面" })).toBeInTheDocument();
    expect(within(topbar).getByText("第 1 年 1 月")).toBeInTheDocument();
    expect(within(topbar).getByLabelText("公共资金 ¥10,000")).toHaveAttribute(
      "data-negative",
      "false",
    );
    expect(within(topbar).getByLabelText("剩余行动点 3/3")).toBeInTheDocument();
    expect(within(topbar).getByRole("button", { name: "结束本月" })).toBeInTheDocument();
    expect(within(topbar).getByRole("button", { name: "快捷保存" })).toBeInTheDocument();
    expect(within(topbar).getByRole("button", { name: "规则" })).toBeInTheDocument();
    expect(within(topbar).getByRole("button", { name: "设置" })).toBeInTheDocument();
    expect(within(topbar).queryByText("Y1-5 独立潮")).not.toBeInTheDocument();
    expect(within(topbar).queryByText("1/6 地下草台")).not.toBeInTheDocument();

    // 2. 4 Clean Navigation Tabs
    const navTabs = within(
      screen.getByRole("tablist", { name: "乐队工作区" }),
    ).getAllByRole("tab");
    expect(navTabs).toHaveLength(4);
    expect(screen.getByRole("tab", { name: /排练室/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /作品/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /演出/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /乐队/ })).toBeInTheDocument();

    // 3. Slim Left Rail: Rank card + collapsible details + 5 Core Meters + shortcuts (NO duplicate roster or funds!)
    const leftRail = screen.getByRole("complementary", { name: "乐队档案" });
    expect(within(leftRail).getByText("1/6 地下草台")).toBeInTheDocument();
    expect(within(leftRail).getByText("Livehouse熟面孔")).toBeInTheDocument();
    const detailsSummary = within(leftRail).getByText("查看晋升条件");
    expect(detailsSummary).toBeInTheDocument();
    const detailsEl = detailsSummary.closest("details") as HTMLDetailsElement;
    expect(detailsEl.open).toBe(false);
    await user.click(detailsSummary);
    expect(detailsEl.open).toBe(true);
    expect(
      within(leftRail).getByRole("progressbar", { name: "创作" }),
    ).toBeInTheDocument();
    expect(
      within(leftRail).getByRole("progressbar", { name: "演奏" }),
    ).toBeInTheDocument();
    expect(
      within(leftRail).getByRole("progressbar", { name: "人气" }),
    ).toBeInTheDocument();
    expect(
      within(leftRail).getByRole("progressbar", { name: "口碑" }),
    ).toBeInTheDocument();
    expect(
      within(leftRail).getByRole("progressbar", { name: "精力" }),
    ).toBeInTheDocument();
    expect(within(leftRail).getByText("1/8")).toBeInTheDocument();
    expect(
      within(leftRail).queryByRole("region", { name: "乐队阵容速览" }),
    ).not.toBeInTheDocument();
    expect(within(leftRail).queryByText("公共资金")).not.toBeInTheDocument();

    // 4. Focused Right Rail: NO duplicate AP block
    const rightRail = screen.getByRole("complementary", { name: "本月动态" });
    expect(within(rightRail).queryByText("剩余行动点")).not.toBeInTheDocument();

    // 5. Execute 乐队排练
    const rehearsalCard = screen
      .getByRole("heading", { name: "乐队排练" })
      .closest("article") as HTMLElement;
    await user.click(
      within(rehearsalCard).getByRole("button", { name: "执行" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGameStore.getState().game?.month.actionPointsRemaining).toBe(2);
    expect(within(topbar).getByLabelText("剩余行动点 2/3")).toBeInTheDocument();
    expect(
      within(rehearsalCard).getByRole("button", { name: "本月已执行" }),
    ).toBeDisabled();

    // 6. Execute 宣发 / 混圈 inline dual-button choice (混圈 ¥0)
    const promoteCard = screen
      .getByRole("heading", { name: "宣发 / 混圈" })
      .closest("article") as HTMLElement;
    expect(
      within(promoteCard).getByRole("button", { name: "买推广 ¥1,000" }),
    ).toBeInTheDocument();
    await user.click(
      within(promoteCard).getByRole("button", { name: "混圈 ¥0" }),
    );
    expect(useGameStore.getState().game?.month.actionPointsRemaining).toBe(1);
    expect(useGameStore.getState().game?.band.socialContacts).toBeGreaterThan(
      5,
    );

    // 7. Execute 聚餐休整 -> group chat renders in Stage Banner speech bubble (NO duplicate ws-group-chat-bar!)
    const hangoutCard = screen
      .getByRole("heading", { name: "聚餐休整" })
      .closest("article") as HTMLElement;
    await user.click(
      within(hangoutCard).getByRole("button", { name: "执行" }),
    );
    expect(useGameStore.getState().game?.month.actionPointsRemaining).toBe(0);
    expect(useGameStore.getState().game?.band.funds).toBe(9_500);
    expect(within(topbar).getByLabelText("公共资金 ¥9,500")).toBeInTheDocument();
    expect(
      screen.queryByRole("complementary", { name: "乐队群聊气泡" }),
    ).not.toBeInTheDocument();
    const bannerSpeech = screen.getByLabelText("队友现场对白");
    expect(bannerSpeech).toHaveTextContent(/群聊/);

    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(liveFeed).toHaveTextContent("聚餐休整");
    expect(liveFeed).toHaveTextContent("混圈攒人脉");
    expect(liveFeed).toHaveTextContent("乐队排练");
  });

  it("支持展示与执行本月限定机缘贴纸卡（含动态 AP 与预付资金检验）", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          monthlySurpriseActions: [
            {
              templateId: "wedding-interlude",
              title: "给前同事婚礼垫场",
              badge: "随份子",
              description: "新娘让你们在上热菜前唱一首，报酬当场结。",
              apCost: 1,
              fundsCost: 500,
              energyDelta: -8,
              effects: { funds: 3_800, socialContacts: 2 },
              resultCopy: "司仪结账时直夸你们懂事。",
            },
            {
              templateId: "tour-van-share",
              title: "跟隔壁团拼车跑邻省",
              badge: "周末巡演",
              description: "周五下班就走，周一打卡前能回来。",
              apCost: 2,
              fundsCost: 1_600,
              energyDelta: -18,
              effects: { funds: 6_000, popularity: 2 },
              resultCopy: "周一早上直接从面包车钻进写字楼。",
            },
          ],
        },
      },
    });

    renderWorkstation();

    const card = screen.getByRole("article", {
      name: "限定机缘：给前同事婚礼垫场",
    });
    expect(within(card).getByText("预付 ¥500")).toBeInTheDocument();
    expect(within(card).getByText("1 AP")).toBeInTheDocument();

    await user.click(
      within(card).getByRole("button", { name: "把握机缘 (-1 AP)" }),
    );

    expect(useGameStore.getState().game?.band.funds).toBe(13_300);
    expect(useGameStore.getState().game?.month.actionPointsRemaining).toBe(2);
    expect(
      within(card).getByRole("button", { name: "本月已体验" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("region", { name: "本月实时动态" }),
    ).toHaveTextContent("司仪结账时直夸你们懂事。");
  });

  it("支持立项单曲 -> 推进完工 -> 0 AP 发行开盲盒 -> 关闭盲盒完整闭环", async () => {
    const user = userEvent.setup();
    renderWorkstation();

    const composeCard = screen
      .getByRole("heading", { name: "写歌 / 制作" })
      .closest("article") as HTMLElement;
    await user.click(
      within(composeCard).getByRole("button", { name: "立项单曲 / 专辑" }),
    );

    const composeDialog = screen.getByRole("dialog", {
      name: "写歌与作品立项工作台",
    });
    await user.click(
      within(composeDialog).getByRole("button", {
        name: "立项并完成第 1 步（1 AP）",
      }),
    );

    expect(useGameStore.getState().game?.activeWork?.stepsCompleted).toBe(1);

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
        },
      });
    });

    await user.click(
      within(composeCard).getByRole("button", { name: "推进制作 (2/2)" }),
    );
    expect(useGameStore.getState().game?.activeWork?.stepsCompleted).toBe(2);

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

    await user.click(
      within(composeCard).getByRole("button", { name: "立即发行 (0 AP)" }),
    );
    const releaseDialog = screen.getByRole("dialog", {
      name: /发行单曲 · 立即开盲盒/,
    });
    await user.click(
      within(releaseDialog).getByRole("button", {
        name: /立即发行并开盲盒/,
      }),
    );

    expect(useGameStore.getState().game?.releasedWorks).toHaveLength(1);
    expect(useGameStore.getState().game?.pendingReleaseWorkId).not.toBeNull();

    const blindBox = screen.getByRole("dialog", { name: /单曲上线开盲盒/ });
    expect(
      within(blindBox).getByRole("heading", { name: /听众热评墙/ }),
    ).toBeInTheDocument();
    await user.click(
      within(blindBox).getByRole("button", { name: "收下反响，继续排练" }),
    );
    expect(useGameStore.getState().game?.pendingReleaseWorkId).toBeNull();
  });

  it("支持「沿用上月常规安排」并在低精力时自动停下提示", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        band: {
          ...base.band,
          energy: 30,
          lastRoutinePlan: [{ type: "rehearsal" }, { type: "sideGig" }],
        },
      },
    });
    renderWorkstation();

    const repeatBtn = screen.getByRole("button", { name: "沿用上月常规安排" });
    expect(repeatBtn).toBeEnabled();
    await user.click(repeatBtn);

    expect(useGameStore.getState().game?.month.usedActions).toEqual([
      "rehearsal",
    ]);
    expect(screen.getByRole("region", { name: "存档状态" })).toHaveTextContent(
      "全队精力低于 25",
    );
  });

  it("支持触发与关闭年度盘点 & 金曲大赏弹窗", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        pendingAnnualRecap: {
          year: 1,
          worksReleasedCount: 2,
          showsPlayedCount: 4,
          bestWorkId: null,
          highlightComment: "循环一整晚",
          netIncomeThisYear: 12_000,
          nominations: ["年度最佳新声"],
          awardWon: {
            title: "年度最佳新声",
            cashPrize: 6_000,
            reputationBonus: 5,
            popularityBonus: 5,
          },
          teammateGroupQuote: {
            memberId: base.members[1].id,
            memberName: base.members[1].name,
            text: "第一年能拿奖，值回所有通宵了！",
          },
        },
      },
    });

    renderWorkstation();

    const annualDialog = screen.getByRole("dialog", {
      name: "第 1 年年度盘点 & 金曲大赏",
    });
    expect(
      within(annualDialog).getAllByText(/年度最佳新声/).length,
    ).toBeGreaterThan(0);

    await user.click(
      within(annualDialog).getByRole("button", { name: "迈入第 2 年" }),
    );
    expect(useGameStore.getState().game?.pendingAnnualRecap).toBeNull();
  });

  it("支持乐队中心双向直达：点击舞台立绘跳转「乐队 -> 成员与天赋」，点击设备栏或商业/厂牌通告跳转「乐队 -> 设备与厂牌」", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          commercialOffers: [
            {
              id: "comm-1",
              kind: "brandPromotion",
              title: "独立咖啡馆联名曲",
              description: "写一段 30 秒店播旋律。",
              payout: 6_000,
              popularityGain: 2,
              belongingChange: 0,
              expiresAtMonth: 1,
            },
          ],
        },
      },
    });
    renderWorkstation();

    // 1. Click member portrait in Stage Banner -> Band -> 成员与天赋 with highlight
    const stageRoster = screen.getByRole("list", { name: "乐队五人阵容场景" });
    await user.click(
      within(stageRoster).getByRole("button", { name: /查看成员 林遥/ }),
    );

    expect(screen.getByRole("tab", { name: /^乐队/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /成员与天赋/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("highlighted-member")).toHaveTextContent(
      useGameStore.getState().game!.members[0].id,
    );

    // 2. Click gear strip in Left Rail -> Band -> 设备与厂牌
    const leftRail = screen.getByRole("complementary", { name: "乐队档案" });
    await user.click(
      within(leftRail).getByRole("button", { name: /随身设备/ }),
    );
    expect(screen.getByRole("tab", { name: /设备与厂牌/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("heading", { name: "经营、合约与设备" }),
    ).toBeInTheDocument();

    // 3. Return to 排练室, then click commercial notice in Right Rail -> Band -> 设备与厂牌
    await user.click(screen.getByRole("tab", { name: /排练室/ }));
    const noticeBoard = screen.getByRole("region", { name: "本月通告" });
    await user.click(
      within(noticeBoard).getByRole("button", {
        name: "前往设备与厂牌处理独立咖啡馆联名曲",
      }),
    );
    expect(screen.getByRole("tab", { name: /^乐队/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /设备与厂牌/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("月末结算时自动弹出轻量「月末结算小票」弹层，支持「进入下个月」与右栏底部「上月账单」重开", async () => {
    const user = userEvent.setup();
    renderWorkstation();

    // AP = 3 -> opens confirm dialog first
    await user.click(screen.getByRole("button", { name: "结束本月 (E)" }));
    const confirmDialog = screen.getByRole("dialog", { name: "结束本月" });
    expect(confirmDialog).toHaveTextContent("3 点，月末预计恢复全队精力");

    await user.click(
      within(confirmDialog).getByRole("button", { name: "确认结算" }),
    );

    const game = useGameStore.getState().game;
    expect(game?.calendar.month).toBe(2);
    expect(game?.band.funds).toBe(9_000);

    // Settlement receipt modal auto-pops once for newly completed month 1
    const settlementDialog = await screen.findByRole("dialog", {
      name: "月末结算小票",
    });
    expect(settlementDialog).toHaveTextContent("第 1 月");
    expect(settlementDialog).toHaveTextContent("-¥1,000");
    expect(settlementDialog).toHaveTextContent("¥9,000");
    expect(settlementDialog).toHaveTextContent("精力恢复");

    await user.click(
      within(settlementDialog).getByRole("button", { name: "进入下个月" }),
    );
    expect(
      screen.queryByRole("dialog", { name: "月末结算小票" }),
    ).not.toBeInTheDocument();

    // Right rail does NOT permanently occupy space with MonthReceiptCard, only subtle "上月账单" button
    const rightRail = screen.getByRole("complementary", { name: "本月动态" });
    expect(
      within(rightRail).queryByLabelText("上月账单小票"),
    ).not.toBeInTheDocument();
    await user.click(
      within(rightRail).getByRole("button", { name: "上月账单" }),
    );
    expect(
      screen.getByRole("dialog", { name: "月末结算小票" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "进入下个月" }));

    // AP = 0 -> instant settle without confirm dialog, auto-pops Month 2 receipt
    act(() => {
      const current = useGameStore.getState().game!;
      useGameStore.setState({
        game: {
          ...current,
          month: { ...current.month, actionPointsRemaining: 0 },
        },
      });
    });

    await user.click(screen.getByRole("button", { name: "结束本月" }));
    expect(useGameStore.getState().game?.calendar.month).toBe(3);
    const month2Receipt = await screen.findByRole("dialog", {
      name: "月末结算小票",
    });
    expect(month2Receipt).toHaveTextContent("第 2 月");
    await user.click(
      within(month2Receipt).getByRole("button", { name: "进入下个月" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("右栏本月动态仅展示最新 3 条，超出时提供「查看全部 (N)」按钮打开完整动态弹窗", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          feedback: [1, 2, 3, 4].map((num) => ({
            actionId: "rehearsal" as const,
            title: `行动记录 ${num}`,
            messages: [`第 ${num} 条排练日志`],
            actionPointsSpent: 1,
            effects: [],
          })),
        },
      },
    });

    renderWorkstation();

    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(liveFeed).toHaveTextContent("行动记录 4");
    expect(liveFeed).toHaveTextContent("行动记录 3");
    expect(liveFeed).toHaveTextContent("行动记录 2");
    expect(liveFeed).not.toHaveTextContent("行动记录 1");

    await user.click(
      within(liveFeed).getByRole("button", { name: "查看全部 (4)" }),
    );
    const dynamicsDialog = screen.getByRole("dialog", { name: "本月动态" });
    expect(dynamicsDialog).toHaveTextContent("行动记录 1");
    expect(dynamicsDialog).toHaveTextContent("行动记录 4");
  });

  it("演出页支持「一键速演」即时结算进右栏动态，以及「亲自盯场」3步 Encore 弹窗", async () => {
    const user = userEvent.setup();
    const onPlaySound = vi.fn();
    renderWorkstation({ onPlaySound });

    await user.click(screen.getByRole("tab", { name: "演出" }));

    const quickBtn = screen.getAllByRole("button", {
      name: /一键速演：.*自主演出/,
    })[0];
    await user.click(quickBtn);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGameStore.getState().game?.performanceRecords).toHaveLength(1);
    expect(
      screen.getByRole("region", { name: "本月实时动态" }),
    ).toHaveTextContent("一键速演");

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
        },
      });
    });

    const encoreEntryBtn = screen.getAllByRole("button", {
      name: /亲自盯场：.*自主演出/,
    })[0];
    await user.click(encoreEntryBtn);

    const liveDialog = screen.getByRole("dialog", { name: /自主演出/ });
    expect(within(liveDialog).getByText("1 登台策略")).toBeInTheDocument();
    await user.click(
      within(liveDialog).getByRole("button", { name: /稳妥经典歌单/ }),
    );
    const momentSection = within(liveDialog).getByRole("region", {
      name: "处理现场突发瞬间",
    });
    await user.click(within(momentSection).getAllByRole("button")[0]);

    const encoreSection = within(liveDialog).queryByRole("region", {
      name: "Encore 返场抉择",
    });
    if (encoreSection) {
      await user.click(
        within(encoreSection).getByRole("button", { name: /准时谢幕/ }),
      );
    }

    expect(
      within(liveDialog).getByRole("region", { name: "演出结算战报" }),
    ).toBeInTheDocument();
    await user.click(
      within(liveDialog).getByRole("button", { name: "回到后台" }),
    );
    expect(useGameStore.getState().game?.performanceRecords).toHaveLength(2);
  });

  it("支持键盘快捷键 1-4 与 E、顶栏快捷保存以及设置内主动结束与反馈提交", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    renderWorkstation();

    await user.keyboard("2");
    expect(screen.getByRole("tab", { name: /作品/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("4");
    expect(screen.getByRole("tab", { name: /^乐队/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("1");
    expect(screen.getByRole("tab", { name: /排练室/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // Keyboard shortcut E opens end-month confirm when AP > 0
    await user.keyboard("e");
    const confirmDialog = screen.getByRole("dialog", { name: "结束本月" });
    await user.click(
      within(confirmDialog).getByRole("button", { name: "继续安排" }),
    );

    // Quick save (icon-only utility button)
    await user.click(screen.getByRole("button", { name: "快捷保存" }));
    expect(screen.getByRole("region", { name: "存档状态" })).toHaveTextContent(
      "当前进度已保存。",
    );

    // Open settings -> submit feedback -> end career
    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });
    await user.type(
      within(settingsDialog).getByRole("textbox", { name: "反馈内容" }),
      "4标签排练室界面清爽多了，视觉重点非常突出。",
    );
    await user.click(
      within(settingsDialog).getByRole("button", { name: "提交反馈" }),
    );
    await waitFor(() => {
      expect(
        within(settingsDialog).getByText(/反馈已送达/),
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      FEEDBACK_API_URL,
      expect.objectContaining({ method: "POST" }),
    );

    await user.click(
      within(settingsDialog).getByRole("button", { name: "主动结束" }),
    );
    await user.click(
      within(settingsDialog).getByRole("button", { name: "确认结束" }),
    );

    expect(useGameStore.getState().game?.status).toBe("ended");
    expect(
      screen.getByRole("dialog", { name: "潮汐背面生涯档案" }),
    ).toBeInTheDocument();
  });

  it("作品页正确透传 V4AlbumsPanelProps 契约（立项、发行、放弃作品、舍弃灵感）", async () => {
    const user = userEvent.setup();
    renderWorkstation();

    await user.click(screen.getByRole("tab", { name: /作品/ }));
    expect(useGameStore.getState().game?.band.inspirations).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "舍弃首条灵感" }));
    expect(useGameStore.getState().game?.band.inspirations).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "立项新作" }));
    const composeDialog = screen.getByRole("dialog", {
      name: "写歌与作品立项工作台",
    });
    await user.click(
      within(composeDialog).getByRole("button", {
        name: "立项并完成第 1 步（1 AP）",
      }),
    );
    expect(useGameStore.getState().game?.activeWork).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "放弃在制" }));
    const abandonDialog = screen.getByRole("dialog", { name: "放弃当前单曲" });
    await user.click(
      within(abandonDialog).getByRole("button", { name: "确认放弃" }),
    );
    expect(useGameStore.getState().game?.activeWork).toBeNull();
  });

  it("真实集成（无 stub）：乐队中心分段切换 MembersPanel / CareerManagementPanel 与 AlbumsPanel 均正常挂载", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("tab", { name: /^乐队/ }));
    expect(screen.getByText(/乐队微信群/)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /设备与厂牌/ }));
    expect(screen.getByText(/乐队核心设备链/)).toBeInTheDocument();

    expect(screen.getByRole("tab", { name: /作品/ })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /作品/ }));
    expect(screen.getByText(/灵感口袋/)).toBeInTheDocument();
  });

  it("负资金时顶栏资金高亮为负态，且年末大赏弹窗开启时不叠加月末小票弹层", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        calendar: {
          ...base.calendar,
          year: 1,
          month: 12,
          completedMonths: 11,
        },
        band: {
          ...base.band,
          funds: -1_200,
        },
        month: {
          ...base.month,
          actionPointsRemaining: 0,
        },
      },
    });

    renderWorkstation();

    const topbar = screen.getByRole("banner", { name: "工作站顶栏" });
    expect(within(topbar).getByLabelText("公共资金 -¥1,200")).toHaveAttribute(
      "data-negative",
      "true",
    );

    // Finish Month 12 -> AnnualRecapModal opens, NOT MonthSettlementDialog
    await user.click(within(topbar).getByRole("button", { name: "结束本月" }));
    expect(
      await screen.findByRole("dialog", { name: "第 1 年年度盘点 & 金曲大赏" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "月末结算小票" }),
    ).not.toBeInTheDocument();
  });

  it("限定机缘贴纸卡为标志性奇遇渲染拍立得横幅插画，其余卡片保持无图样式", () => {
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          monthlySurpriseActions: [
            {
              templateId: "bathhouse-nap",
              title: "核销快过期的洗浴券",
              badge: "深夜补觉",
              description: "五个人穿着浴服倒在休息厅集体睡了个回笼觉。",
              apCost: 1,
              fundsCost: 0,
              energyDelta: 24,
              effects: { bondAll: 4 },
              resultCopy: "谁也没提排练，醒来后腰都不酸了。",
            },
            {
              templateId: "wedding-interlude",
              title: "给前同事婚礼垫场",
              badge: "随份子",
              description: "新娘让你们在上热菜前唱一首，报酬当场结。",
              apCost: 1,
              fundsCost: 500,
              energyDelta: -8,
              effects: { funds: 3_800 },
              resultCopy: "司仪结账时直夸你们懂事。",
            },
          ],
        },
      },
    });

    renderWorkstation();

    const illustratedCard = screen.getByRole("article", {
      name: "限定机缘：核销快过期的洗浴券",
    });
    expect(illustratedCard).toHaveAttribute("data-has-artwork", "true");
    expect(
      illustratedCard.querySelector(
        `img[src="${resolvePublicPath("/assets/surprises/bathhouse-nap.webp")}"]`,
      ),
    ).toBeInTheDocument();

    const textOnlyCard = screen.getByRole("article", {
      name: "限定机缘：给前同事婚礼垫场",
    });
    expect(textOnlyCard).toHaveAttribute("data-has-artwork", "false");
    expect(textOnlyCard.querySelector("img")).toBeNull();
  });

  it("成员面板支持排练态与舞台态立绘切换（亢奋成员默认舞台高光）及全员一键切换", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        members: base.members.map((member, index) => ({
          ...member,
          mood: index === 1 ? "hyped" : "steady",
        })),
      },
    });

    const { container } = render(<Workstation />);
    await user.click(screen.getByRole("tab", { name: /^乐队/ }));

    const rosterSection = screen.getByRole("region", {
      name: "乐队成员天赋与羁绊",
    });
    const memberCards = rosterSection.querySelectorAll(".mp-member-card");
    expect(memberCards).toHaveLength(5);

    const playerCard = memberCards[0] as HTMLElement;
    const hypedCard = memberCards[1] as HTMLElement;

    // Hyped member defaults to stage portrait; steady leader defaults to rehearsal portrait
    expect(hypedCard).toHaveAttribute("data-portrait-mode", "stage");
    expect(within(hypedCard).getByText("舞台高光")).toBeInTheDocument();
    expect(
      hypedCard.querySelector(
        `img[src="${resolvePublicPath(`/assets/portraits/stage/${base.members[1].avatarId}-stage.webp`)}"]`,
      ),
    ).toBeInTheDocument();

    expect(playerCard).toHaveAttribute("data-portrait-mode", "rehearsal");
    expect(within(playerCard).getByText("排练日常")).toBeInTheDocument();

    // Toggle player card from rehearsal -> stage
    await user.click(
      within(playerCard).getByRole("button", { name: /切换 林遥 立绘模式/ }),
    );
    expect(playerCard).toHaveAttribute("data-portrait-mode", "stage");
    expect(within(playerCard).getByText("舞台高光")).toBeInTheDocument();
    expect(
      playerCard.querySelector(
        `img[src="${resolvePublicPath("/assets/portraits/stage/player-midnight-stage.webp")}"]`,
      ),
    ).toBeInTheDocument();

    // Batch header switch: all -> rehearsal, then all -> stage
    const batchSwitch = screen.getByRole("group", { name: "全员立绘模式切换" });
    await user.click(within(batchSwitch).getByRole("button", { name: "排练态" }));
    expect(
      container.querySelectorAll('.mp-member-card[data-portrait-mode="rehearsal"]'),
    ).toHaveLength(5);

    await user.click(within(batchSwitch).getByRole("button", { name: "舞台态" }));
    expect(
      container.querySelectorAll('.mp-member-card[data-portrait-mode="stage"]'),
    ).toHaveLength(5);
  });

  it("LiveShowModal 解析特定一级场馆背景、16:9 舞台名场面插画（含回退）及五人舞台高光阵容条", () => {
    const base = createTestGame();
    useGameStore.setState({
      game: {
        ...base,
        month: {
          ...base.month,
          activePerformance: {
            plan: {
              kind: "invited",
              venueId: "coastline-bar",
              venueLevel: 1,
              fee: 1_800,
              basePopularity: 1,
              actionPointCost: 2,
              title: "海岸线酒吧演出邀约",
            },
            stage: "moment",
            approach: "steadySetlist",
            momentId: "snapped-high-e",
            momentTitle: "高音弦在副歌前崩断",
            momentText: "主音吉他在推弦顶点啪的一声绷断了一弦。",
            momentOptions: [
              {
                id: "reposition-solo",
                label: "临场换把位顶完 Solo",
                hint: "演奏力检定",
                checkStat: "musicianship",
                difficultyDelta: 6,
                statusDelta: 0,
                belongingDelta: 1,
                popularityBonus: 1,
              },
            ],
            chosenMomentOptionId: null,
            momentOutcomeText: null,
            accumulatedDifferenceBonus: 3,
            accumulatedPopularityBonus: 0,
            accumulatedBelongingDelta: 0,
            accumulatedStatusDelta: 0,
            preliminaryDifference: null,
            preliminaryRating: null,
            encoreAttempted: false,
            encoreSucceeded: null,
          },
        },
      },
    });

    renderWorkstation();

    const dialog = screen.getByRole("dialog", { name: "海岸线酒吧演出邀约" });

    // Specific Level-1 venue backdrop
    expect(
      dialog.querySelector(
        `.live-show__hero-art img[src="${resolvePublicPath("/assets/venues/level-1-coastline-bar.webp")}"]`,
      ),
    ).toBeInTheDocument();

    // Performing 5-piece band strip uses Stage Spotlight Portraits
    const bandStrip = within(dialog).getByRole("list", { name: "登台演出阵容" });
    expect(within(bandStrip).getAllByRole("listitem")).toHaveLength(5);
    expect(
      bandStrip.querySelectorAll(
        '.live-show__band-member[data-portrait-mode="stage"]',
      ),
    ).toHaveLength(5);
    expect(
      bandStrip.querySelector(
        `img[src="${resolvePublicPath("/assets/portraits/stage/player-midnight-stage.webp")}"]`,
      ),
    ).toBeInTheDocument();

    // Bespoke 16:9 Live Show Moment artwork
    const momentScene = dialog.querySelector(".live-show__moment-scene");
    expect(momentScene).toHaveAttribute("data-artwork-source", "moment");
    expect(
      momentScene?.querySelector(
        `img[src="${resolvePublicPath("/assets/live/snapped-high-e.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("舞台名场面")).toBeInTheDocument();

    // Non-illustrated moment falls back cleanly to specific venue artwork
    act(() => {
      const current = useGameStore.getState().game!;
      useGameStore.setState({
        game: {
          ...current,
          month: {
            ...current.month,
            activePerformance: {
              ...current.month.activePerformance!,
              plan: {
                ...current.month.activePerformance!.plan,
                venueId: "north-city-hall",
                title: "北城大学礼堂演出邀约",
              },
              momentId: "feedback-howl",
              momentTitle: "返听音箱刺耳回授",
            },
          },
        },
      });
    });

    const updatedDialog = screen.getByRole("dialog", {
      name: "北城大学礼堂演出邀约",
    });
    const fallbackScene = updatedDialog.querySelector(
      ".live-show__moment-scene",
    );
    expect(fallbackScene).toHaveAttribute("data-artwork-source", "venue");
    expect(
      fallbackScene?.querySelector(
        `img[src="${resolvePublicPath("/assets/venues/level-1-north-city-hall.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(within(updatedDialog).getByText("现场直击")).toBeInTheDocument();
  });
});
