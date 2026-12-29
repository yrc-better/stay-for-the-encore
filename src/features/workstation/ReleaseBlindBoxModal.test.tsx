import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { resolveAlbumCover } from "../../data/artwork";
import type { GameState, ReleasedWork } from "../../domain";
import { createTestGame } from "../../test/fixtures";
import { ReleaseBlindBoxModal } from "./ReleaseBlindBoxModal";

function createGameWithPendingRelease(
  overrides: Partial<ReleasedWork> = {},
): GameState {
  const base = createTestGame();
  const work: ReleasedWork = {
    id: "work-single-3-1",
    kind: "single",
    title: "暴雨末班车",
    coverId: "indie-night-route",
    direction: "artistic",
    leadWriterMemberId: base.members[1].id, // gu-yanchuan
    inspirationIds: ["last-bus-harmony", "sixth-stool"],
    inspirationNames: ["末班车和声", "第六张塑料凳"],
    featuredSingleIds: [],
    releasedInMonth: 3,
    eraId: "indieLivehouse",
    criticScore: 9.1,
    chartPeak: 3,
    chartLabel: "独立新声榜 #3",
    comments: [
      {
        author: "鼓楼东大街常驻",
        stance: "fan",
        text: "副歌第二段吉他切进来的时候直接起鸡皮疙瘩！",
        likes: 1240,
      },
      {
        author: "地铁九号线耳机党",
        stance: "casual",
        text: "随机播到的，意外很耐听，顺手收藏了。",
        likes: 386,
      },
      {
        author: "独立唱片手记",
        stance: "critic",
        text: "克制而精准的双吉他编排，完成度远超同期新团。",
        likes: 842,
      },
      {
        author: "只听黑胶的老炮",
        stance: "hater",
        text: "混音有点太干净了，少了点地下室的毛刺感。",
        likes: 95,
      },
    ],
    streams: 42_600,
    grossRevenue: 11_400,
    netRevenue: 11_400,
    royaltyMonthsRemaining: 9,
    totalRoyalties: 0,
    awardWon: null,
    ...overrides,
  };

  return {
    ...base,
    releasedWorks: [work],
    pendingReleaseWorkId: work.id,
  };
}

describe("ReleaseBlindBoxModal", () => {
  it("渲染神作开盲盒（>=8.8）、黑胶封面、主创天赋、4条热评、收益预期，并触发 showLegendary 音效", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onPlaySound = vi.fn();
    const game = createGameWithPendingRelease({ criticScore: 9.1 });

    render(
      <ReleaseBlindBoxModal
        game={game}
        open
        onClose={onClose}
        onPlaySound={onPlaySound}
      />,
    );

    const dialog = screen.getByRole("dialog", {
      name: /单曲上线开盲盒.*暴雨末班车/,
    });

    expect(onPlaySound).toHaveBeenCalledWith("showLegendary");
    const cover = within(dialog).getByRole("img", {
      name: "潮汐背面 专辑《暴雨末班车》封面",
    });
    expect(cover).toHaveAttribute("data-vinyl-sleeve", "true");
    expect(cover).toHaveAttribute("data-cover-mode", "illustrated");
    expect(cover.querySelector("img.bb-vinyl-cover__photo")).toHaveAttribute(
      "src",
      resolveAlbumCover("indie-night-route")?.src,
    );

    expect(within(dialog).getByText("9.1")).toBeInTheDocument();
    expect(within(dialog).getByText("神作")).toBeInTheDocument();
    expect(within(dialog).getByText("独立新声榜 #3")).toBeInTheDocument();
    expect(within(dialog).getByText(/顾言川.*双琴校准/)).toBeInTheDocument();
    expect(within(dialog).getByText("末班车和声")).toBeInTheDocument();
    expect(within(dialog).getByText("第六张塑料凳")).toBeInTheDocument();

    // 4 listener comments with stances & formatted likes
    expect(within(dialog).getByText("鼓楼东大街常驻")).toBeInTheDocument();
    expect(within(dialog).getByText("死忠粉")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("点赞 1240")).toHaveTextContent("1.2k");
    expect(within(dialog).getByText("路人")).toBeInTheDocument();
    expect(within(dialog).getByText("乐评人")).toBeInTheDocument();
    expect(within(dialog).getByText("黑粉")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("点赞 95")).toHaveTextContent("95");

    // Economics strip
    expect(within(dialog).getByText("42,600")).toBeInTheDocument();
    expect(within(dialog).getByText("+¥11,400")).toBeInTheDocument();
    expect(within(dialog).getByText("9 个月")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "收下反响，继续排练" }),
    );
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("普通评分与翻车评分触发 albumRelease 音效并展示对应评分档位标签", () => {
    const onPlaySoundSolid = vi.fn();
    const { rerender } = render(
      <ReleaseBlindBoxModal
        game={createGameWithPendingRelease({
          id: "work-solid",
          kind: "album",
          criticScore: 7.9,
          netRevenue: 24_000,
          royaltyMonthsRemaining: 18,
        })}
        open
        onClose={vi.fn()}
        onPlaySound={onPlaySoundSolid}
      />,
    );

    expect(onPlaySoundSolid).toHaveBeenCalledWith("albumRelease");
    expect(screen.getByText("佳作")).toBeInTheDocument();
    expect(screen.getByText("正式专辑")).toBeInTheDocument();

    const onPlaySoundFlop = vi.fn();
    rerender(
      <ReleaseBlindBoxModal
        game={createGameWithPendingRelease({
          id: "work-flop",
          criticScore: 4.8,
          chartPeak: null,
          chartLabel: "暂未入榜",
          netRevenue: -2_200,
        })}
        open
        onClose={vi.fn()}
        onPlaySound={onPlaySoundFlop}
      />,
    );

    expect(onPlaySoundFlop).toHaveBeenCalledWith("albumRelease");
    expect(screen.getByText("翻车")).toBeInTheDocument();
    expect(screen.getByText("暂未入榜")).toBeInTheDocument();
    expect(screen.getByText("-¥2,200")).toBeInTheDocument();
  });

  it("open 为 false 或没有 pendingReleaseWorkId 时不渲染", () => {
    const base = createTestGame();
    const { container } = render(
      <ReleaseBlindBoxModal game={base} open onClose={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("支持新增手绘封面（如 midnight-mart）与几何印刷模板封面（如 indie-vinyl-ring）", () => {
    const { rerender } = render(
      <ReleaseBlindBoxModal
        game={createGameWithPendingRelease({
          id: "work-midnight-mart",
          title: "三点便利店",
          coverId: "indie-midnight-mart",
        })}
        open
        onClose={vi.fn()}
        onPlaySound={vi.fn()}
      />,
    );

    const illustratedCover = screen.getByRole("img", {
      name: "潮汐背面 专辑《三点便利店》封面",
    });
    expect(illustratedCover).toHaveAttribute("data-cover-mode", "illustrated");
    expect(illustratedCover).toHaveAttribute(
      "data-cover-variant",
      "midnight-mart",
    );
    expect(
      illustratedCover.querySelector("img.bb-vinyl-cover__photo"),
    ).toHaveAttribute("src", resolveAlbumCover("indie-midnight-mart")?.src);

    rerender(
      <ReleaseBlindBoxModal
        game={createGameWithPendingRelease({
          id: "work-vinyl-ring",
          title: "同心圆实验",
          coverId: "indie-vinyl-ring",
        })}
        open
        onClose={vi.fn()}
        onPlaySound={vi.fn()}
      />,
    );

    const proceduralCover = screen.getByRole("img", {
      name: "潮汐背面 专辑《同心圆实验》封面",
    });
    expect(proceduralCover).toHaveAttribute("data-cover-mode", "procedural");
    expect(
      proceduralCover.querySelector("img.bb-vinyl-cover__photo"),
    ).not.toBeInTheDocument();
  });
});
