import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { resolvePublicPath } from "../../config/runtime";
import type { AnnualAwardSummary, GameState } from "../../domain";
import { createTestGame } from "../../test/fixtures";
import { AnnualRecapModal } from "./AnnualRecapModal";
import { MembersPanel } from "./MembersPanel";

function createGameWithAnnualRecap(
  recapOverrides: Partial<AnnualAwardSummary> = {},
): GameState {
  const base = createTestGame();
  const teammate = base.members[1]; // gu-yanchuan
  const recap: AnnualAwardSummary = {
    year: 3,
    worksReleasedCount: 2,
    showsPlayedCount: 6,
    bestWorkId: "work-best-y3",
    highlightComment: "把这首歌单曲循环了一整个秋天，下场专场见！",
    netIncomeThisYear: 36_500,
    nominations: ["年度最佳单曲", "年度最佳新声"],
    awardWon: {
      title: "年度最佳单曲",
      cashPrize: 12_000,
      reputationBonus: 6,
      popularityBonus: 7,
    },
    teammateGroupQuote: {
      memberId: teammate.id,
      memberName: teammate.name,
      text: "毕业那张谱子背面写着“等有空再排”。今年又排满了一本。",
    },
    ...recapOverrides,
  };

  return {
    ...base,
    releasedWorks: [
      {
        id: "work-best-y3",
        kind: "single",
        title: "窗外没有海",
        coverId: "indie-stage-light",
        direction: "artistic",
        leadWriterMemberId: teammate.id,
        inspirationIds: [],
        inspirationNames: ["末班车和声"],
        featuredSingleIds: [],
        releasedInMonth: 30,
        eraId: "indieLivehouse",
        criticScore: 8.9,
        chartPeak: 2,
        chartLabel: "独立新声榜 #2",
        comments: [],
        streams: 65_000,
        grossRevenue: 18_000,
        netRevenue: 18_000,
        royaltyMonthsRemaining: 6,
        totalRoyalties: 9_000,
        awardWon: "年度最佳单曲",
      },
    ],
    band: {
      ...base.band,
      rankLevel: 3,
      groupChatLog: [
        {
          id: "chat-1",
          month: 12,
          memberId: teammate.id,
          memberName: teammate.name,
          category: "hangout",
          text: "靠窗那桌，五个座。琴放我这边，避开上菜的路。",
        },
        {
          id: "chat-2",
          month: 36,
          memberId: base.members[2].id,
          memberName: base.members[2].name,
          category: "annualRecap",
          text: "当年说好只替你们弹一场毕业演出的。好在后来谁也没提这茬。",
        },
      ],
    },
    pendingAnnualRecap: recap,
  };
}

describe("AnnualRecapModal", () => {
  it("展示年度统计、金曲大赏获奖奖杯、入围提名、热评与队友年终群聊，并回调进入下一年", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onPlaySound = vi.fn();
    const game = createGameWithAnnualRecap();

    render(
      <AnnualRecapModal
        game={game}
        open
        onClose={onClose}
        onPlaySound={onPlaySound}
      />,
    );

    const dialog = screen.getByRole("dialog", {
      name: "第 3 年年度盘点 & 金曲大赏",
    });

    expect(onPlaySound).toHaveBeenCalledWith("showLegendary");
    expect(
      dialog.querySelector(
        `img[src="${resolvePublicPath("/assets/awards/annual-awards.webp")}"]`,
      ),
    ).toBeInTheDocument();

    // Stats
    expect(within(dialog).getByText("2 部")).toBeInTheDocument();
    expect(within(dialog).getByText("6 场")).toBeInTheDocument();
    expect(within(dialog).getByText("+¥36,500")).toBeInTheDocument();

    // Award won trophy & bonuses
    expect(within(dialog).getByText("🏆 恭喜斩获年度大奖")).toBeInTheDocument();
    expect(within(dialog).getAllByText("年度最佳单曲").length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getByText("奖金 +¥12,000")).toBeInTheDocument();
    expect(within(dialog).getByText("口碑 +6")).toBeInTheDocument();
    expect(within(dialog).getByText("人气 +7")).toBeInTheDocument();

    // Highlight comment & teammate quote
    expect(
      within(dialog).getByText(/把这首歌单曲循环了一整个秋天/),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/毕业那张谱子背面写着/),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "迈入第 4 年" }),
    );
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("未获奖时展示暖心鼓励文案并触发 monthSettle 音效", () => {
    const onPlaySound = vi.fn();
    const game = createGameWithAnnualRecap({
      year: 1,
      awardWon: null,
      nominations: [],
      highlightComment: null,
      netIncomeThisYear: -1_800,
    });

    render(
      <AnnualRecapModal
        game={game}
        open
        onClose={vi.fn()}
        onPlaySound={onPlaySound}
      />,
    );

    expect(onPlaySound).toHaveBeenCalledWith("monthSettle");
    expect(screen.getByText("安静沉淀的一年")).toBeInTheDocument();
    expect(screen.getByText("-¥1,800")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "迈入第 2 年" }),
    ).toBeInTheDocument();
  });
});

describe("MembersPanel (v4 Talent Roster & Group Chat)", () => {
  it("展示 5 位成员的天赋卡、心态徽章、羁绊条、团队被动总览与倒序微信群记录", () => {
    const game = createGameWithAnnualRecap();
    render(<MembersPanel game={game} highlightedMemberId={game.members[1].id} />);

    // Team talent passives & chemistry
    expect(screen.getByLabelText("乐队化学反应")).toBeInTheDocument();
    expect(screen.getByLabelText("全队天赋被动总览")).toBeInTheDocument();

    // Talent names (v4 model, no 5 stat bars)
    expect(screen.getByText(/专属天赋 · 全场接唱/)).toBeInTheDocument();
    expect(screen.getByText(/专属天赋 · 双琴校准/)).toBeInTheDocument();
    expect(screen.getByText(/专属天赋 · 老地方见/)).toBeInTheDocument();
    expect(screen.getByText(/专属天赋 · 人形节拍器/)).toBeInTheDocument();
    expect(screen.getByText(/专属天赋 · 宵夜和弦/)).toBeInTheDocument();

    // Bond meters & mood badges
    expect(screen.getAllByText(/心态：/).length).toBe(5);
    expect(screen.getAllByText("羁绊好感").length).toBe(5);

    // Group chat newest first
    const chatList = screen.getByRole("list", { name: "乐队微信群消息" });
    const items = within(chatList).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("许知遥");
    expect(items[0]).toHaveTextContent("当年说好只替你们弹一场毕业演出的");
    expect(items[1]).toHaveTextContent("顾言川");
  });
});
