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
import { FEEDBACK_API_URL } from "../../config/runtime";
import { useGameStore } from "../../store";
import { createTestGame } from "../../test/fixtures";
import {
  Workstation,
  type V4AlbumsPanelProps,
  type V4EndingExperienceProps,
  type V4MembersPanelProps,
} from "./Workstation";

const originalPerformAction = useGameStore.getState().performAction;

/** Lightweight slot renderers for sibling-owned panels (`ui-modals-v4`) so Workstation tests verify exact v4 prop contracts cleanly both before and after branch merge. */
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

function renderWorkstation(
  props: Parameters<typeof Workstation>[0] = {},
) {
  return render(
    <Workstation
      renderMembersPanel={(p) => <StubMembersPanel {...p} />}
      renderAlbumsPanel={(p) => <StubAlbumsPanel {...p} />}
      renderEndingExperience={(p) => <StubEndingExperience {...p} />}
      {...props}
    />,
  );
}

describe("后台工作站 v3.0", () => {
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

  it("展示音乐时代徽章、6档咖位进度、5项核心大面板并支持6大核心行动与内联双按钮", async () => {
    const user = userEvent.setup();
    renderWorkstation();

    expect(screen.getAllByText("潮汐背面").length).toBeGreaterThan(0);
    expect(screen.getByText("Y1-5 独立潮")).toBeInTheDocument();
    expect(screen.getAllByText("1/6 地下草台").length).toBeGreaterThan(0);

    // Left rail rank progress & 5 core meters + inspiration counter
    const leftRail = screen.getByRole("complementary", { name: "乐队档案" });
    expect(within(leftRail).getByText("Livehouse熟面孔")).toBeInTheDocument();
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

    // Tab renamed to 作品
    expect(screen.getByRole("tab", { name: /作品/ })).toBeInTheDocument();

    // 1. Execute 乐队排练
    const rehearsalCard = screen
      .getByRole("heading", { name: "乐队排练" })
      .closest("article") as HTMLElement;
    await user.click(
      within(rehearsalCard).getByRole("button", { name: "执行" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGameStore.getState().game?.month.actionPointsRemaining).toBe(2);
    expect(
      within(rehearsalCard).getByRole("button", { name: "本月已执行" }),
    ).toBeDisabled();

    // 2. Execute 宣发 / 混圈 inline dual-button choice (混圈 ¥0)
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

    // 3. Execute 聚餐休整 -> triggers group chat bar inline
    const hangoutCard = screen
      .getByRole("heading", { name: "聚餐休整" })
      .closest("article") as HTMLElement;
    await user.click(
      within(hangoutCard).getByRole("button", { name: "执行" }),
    );
    expect(useGameStore.getState().game?.month.actionPointsRemaining).toBe(0);
    expect(useGameStore.getState().game?.band.funds).toBe(9_500);
    expect(
      screen.getByRole("complementary", { name: "乐队群聊气泡" }),
    ).toBeInTheDocument();

    const liveFeed = screen.getByRole("region", { name: "本月实时动态" });
    expect(liveFeed).toHaveTextContent("聚餐休整");
    expect(liveFeed).toHaveTextContent("混圈攒人脉");
    expect(liveFeed).toHaveTextContent("乐队排练");
  });

  it("支持展示与执行本月限定机缘卡（含动态 AP 与预付资金检验）", async () => {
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

    // 10_000 - 500 + 3_800 = 13_300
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

    // Next month: advance single to step 2/2 -> ready to release (0 AP)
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

    // Even if AP is 0, ready work can be released at 0 AP!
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

    // Real ReleaseBlindBoxModal appears automatically and clears pendingReleaseWorkId on close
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

    // Rehearsal runs (energy 30 -> 16 < 25), so sideGig auto-halts cleanly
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

  it("左栏点击阵容速览成员跳转成员页并传递 highlightedMemberId", async () => {
    const user = userEvent.setup();
    renderWorkstation();

    const rosterStrip = screen.getByRole("region", { name: "乐队阵容速览" });
    await user.click(
      within(rosterStrip).getByRole("button", { name: /查看成员 林遥/ }),
    );

    expect(screen.getByRole("tab", { name: /成员/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("highlighted-member")).toHaveTextContent(
      useGameStore.getState().game!.members[0].id,
    );
  });

  it("剩余行动点大于 0 时弹出确认弹窗，AP 为 0 时直接结算并展示上月账单小票", async () => {
    const user = userEvent.setup();
    renderWorkstation();

    await user.click(screen.getByRole("button", { name: "结束本月" }));
    const confirmDialog = screen.getByRole("dialog", { name: "结束本月" });
    expect(confirmDialog).toHaveTextContent("3 点，月末预计恢复全队精力");

    await user.click(
      within(confirmDialog).getByRole("button", { name: "确认结算" }),
    );

    const game = useGameStore.getState().game;
    expect(game?.calendar.month).toBe(2);
    expect(game?.band.funds).toBe(9_000);
    expect(game?.month.actionPointsRemaining).toBe(3);

    const receipt = screen.getByRole("region", { name: "上月账单小票" });
    expect(receipt).toHaveTextContent("第 1 月");
    expect(receipt).toHaveTextContent("-¥1,000");
    expect(receipt).toHaveTextContent("¥9,000");
    expect(receipt).toHaveTextContent("精力恢复");

    // AP = 0 -> instant settle without confirm dialog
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
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGameStore.getState().game?.calendar.month).toBe(3);
  });

  it("演出页支持「一键速演」即时结算进右栏动态，以及「亲自盯场」3步 Encore 弹窗", async () => {
    const user = userEvent.setup();
    const onPlaySound = vi.fn();
    renderWorkstation({ onPlaySound });

    await user.click(screen.getByRole("tab", { name: "演出" }));

    // 1. Quick perform instant settlement
    const quickBtn = screen.getAllByRole("button", {
      name: /一键速演：.*自主演出/,
    })[0];
    await user.click(quickBtn);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGameStore.getState().game?.performanceRecords).toHaveLength(1);
    expect(
      screen.getByRole("region", { name: "本月实时动态" }),
    ).toHaveTextContent("一键速演");

    // Reset month actions to test 3-step Encore modal too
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

  it("支持键盘快捷键 1-5 与 E、顶栏快捷保存以及设置内主动结束与反馈提交", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    renderWorkstation();

    await user.keyboard("3");
    expect(screen.getByRole("tab", { name: /作品/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("1");
    expect(screen.getByRole("tab", { name: /总览/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // Quick save
    await user.click(screen.getByRole("button", { name: "快捷保存" }));
    expect(screen.getByRole("region", { name: "存档状态" })).toHaveTextContent(
      "当前进度已保存。",
    );

    // Open settings -> submit feedback -> end career
    await user.click(screen.getByRole("button", { name: "设置" }));
    const settingsDialog = screen.getByRole("dialog", { name: "设置" });
    await user.type(
      within(settingsDialog).getByRole("textbox", { name: "反馈内容" }),
      "3.0 新节奏很爽，灵感写歌开盲盒很有意思。",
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

  it("真实集成（无 stub）：MembersPanel、AlbumsPanel 与 EndingExperience 直接挂载运行", async () => {
    const user = userEvent.setup();
    render(<Workstation />);

    await user.click(screen.getByRole("tab", { name: /成员/ }));
    expect(screen.getByText(/乐队微信群/)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /作品/ }));
    expect(screen.getByText(/灵感口袋/)).toBeInTheDocument();
  });
});
