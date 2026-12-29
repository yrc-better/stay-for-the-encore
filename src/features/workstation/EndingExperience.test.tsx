import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as soundEngine from "../../audio/soundEngine";
import { resolvePublicPath } from "../../config/runtime";
import {
  resolveAlbumCover,
  resolveStagePortraitArtwork,
  resolveVenueArtwork,
} from "../../data/artwork";
import type { GameState } from "../../domain";
import { createTestGame } from "../../test/fixtures";
import { EndingExperience } from "./EndingExperience";
import * as exportPosterModule from "./exportEndingPoster";

function createEndedGame(): GameState {
  const base = createTestGame();
  const memberSummaries = base.members.map((member, index) => ({
    memberId: member.id,
    name: member.name,
    role: member.role,
    headline: `成员结语 ${index + 1}`,
    bond: 84 - index * 9,
  }));

  return {
    ...base,
    status: "ended",
    endingReason: "twentiethAnniversary",
    calendar: {
      ...base.calendar,
      completedMonths: 240,
      year: 20,
      month: 12,
    },
    band: {
      ...base.band,
      rankLevel: 6,
      reputation: 91,
      catalogBuyoutActive: true,
      awardsHistory: [
        {
          year: 8,
          worksReleasedCount: 2,
          showsPlayedCount: 5,
          bestWorkId: "work-tide",
          highlightComment: "独立摇滚代表作，情绪克制而充满穿透力。",
          netIncomeThisYear: 82_000,
          nominations: ["年度最佳专辑"],
          awardWon: {
            title: "年度最佳专辑",
            cashPrize: 25_000,
            reputationBonus: 9,
            popularityBonus: 8,
          },
          teammateGroupQuote: {
            memberId: base.members[1].id,
            memberName: base.members[1].name,
            text: "今年又排满了一本谱子。",
          },
        },
        {
          year: 14,
          worksReleasedCount: 1,
          showsPlayedCount: 6,
          bestWorkId: null,
          highlightComment: null,
          netIncomeThisYear: 110_000,
          nominations: ["年度最具影响力现场"],
          awardWon: {
            title: "年度最具影响力现场",
            cashPrize: 15_000,
            reputationBonus: 6,
            popularityBonus: 6,
          },
          teammateGroupQuote: {
            memberId: base.members[2].id,
            memberName: base.members[2].name,
            text: "五个人一直都在。",
          },
        },
      ],
    },
    releasedWorks: [
      {
        id: "work-tide",
        kind: "album",
        title: "逆流而上",
        coverId: "indie-stage-light",
        direction: "artistic",
        leadWriterMemberId: base.members[1].id,
        inspirationIds: ["basement-wish-list"],
        inspirationNames: ["退租那面墙"],
        featuredSingleIds: [],
        releasedInMonth: 37,
        eraId: "indieLivehouse",
        criticScore: 9.1,
        chartPeak: 2,
        chartLabel: "华语畅销专辑榜 #2",
        comments: [
          {
            author: "黑胶档案员",
            stance: "critic",
            text: "独立摇滚代表作，情绪克制而充满穿透力。",
            likes: 1820,
          },
        ],
        streams: 128_000,
        grossRevenue: 98_000,
        netRevenue: 74_000,
        royaltyMonthsRemaining: 0,
        totalRoyalties: 48_000,
        awardWon: "年度最佳专辑",
      },
    ],
    performanceRecords: [
      {
        id: "show-final",
        month: 126,
        title: "万人体育馆终场",
        kind: "invited",
        venueLevel: 5,
        rating: "legendary",
        difference: 32,
        grossPayment: 180_000,
        upfrontCost: 0,
        netPayment: 180_000,
        popularityChange: 12,
        excellent: true,
        encoreAttempted: true,
        encoreSucceeded: true,
      },
    ],
    history: [
      ...base.history,
      {
        id: "first-release",
        month: 37,
        type: "work",
        title: "发行《逆流而上》",
        description: "第一张正式专辑被越来越多人听见。",
      },
      {
        id: "final-show",
        month: 126,
        type: "milestone",
        title: "万人体育馆终场",
        description: "乐队留下了被反复谈起的一晚。",
      },
    ],
    endingSummary: {
      title: "长青乐队",
      reason: "twentiethAnniversary",
      tags: ["五个人走到了最后", "留下神作", "金曲常客", "不会展示的第四项"],
      representativeWorkId: "work-tide",
      keyPerformanceId: "show-final",
      finalRankLevel: 6,
      finalRankTitle: "时代传奇",
      awardsWonCount: 2,
      memberSummaries,
      biography:
        "潮汐背面共同走过了二十年，作品与舞台让五个人始终拥有同一个坐标。",
    },
  };
}

describe("EndingExperience", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("展示完整 v4 结局档案、终局咖位、金曲获奖数、代表作品榜单/热评与导出海报出口", async () => {
    const user = userEvent.setup();
    const onReturnHome = vi.fn();
    const onRestart = vi.fn();
    const game = createEndedGame();

    render(
      <EndingExperience
        game={game}
        onReturnHome={onReturnHome}
        onRestart={onRestart}
      />,
    );

    const dialog = screen.getByRole("dialog", {
      name: "潮汐背面生涯档案",
    });
    expect(within(dialog).getByText("长青乐队")).toBeInTheDocument();
    expect(within(dialog).getByText("时代传奇")).toBeInTheDocument();
    expect(within(dialog).getByText("老歌版权已买断")).toBeInTheDocument();
    expect(within(dialog).getByText("乐队走过二十周年")).toBeInTheDocument();
    expect(within(dialog).getByText("五个人走到了最后")).toBeInTheDocument();
    expect(within(dialog).getByText("留下神作")).toBeInTheDocument();
    expect(within(dialog).getByText("金曲常客")).toBeInTheDocument();
    expect(
      within(dialog).queryByText("不会展示的第四项"),
    ).not.toBeInTheDocument();

    // v4 Band Chemistry badges
    const chemistry = within(dialog).getByLabelText("乐队化学反应");
    expect(within(chemistry).getByText("铁壁合奏")).toBeInTheDocument();
    expect(within(chemistry).getByText("老友压舱")).toBeInTheDocument();

    // Hero meta strip: awards, reputation, royalties
    expect(within(dialog).getByText("2 座奖杯")).toBeInTheDocument();
    expect(within(dialog).getByText("91 / 100")).toBeInTheDocument();
    expect(within(dialog).getByText("¥48,000")).toBeInTheDocument();

    // Awards shelf
    const awardsShelf = within(dialog).getByLabelText("金曲大赏获奖记录");
    expect(
      within(awardsShelf).getByText("第 8 年 · 年度最佳专辑"),
    ).toBeInTheDocument();
    expect(
      within(awardsShelf).getByText("第 14 年 · 年度最具影响力现场"),
    ).toBeInTheDocument();

    // Representative work: criticScore / 10, chartLabel, comment quote
    expect(within(dialog).getByText("《逆流而上》")).toBeInTheDocument();
    expect(within(dialog).getByText("乐评 9.1 / 10")).toBeInTheDocument();
    expect(within(dialog).getByText("华语畅销专辑榜 #2")).toBeInTheDocument();
    expect(within(dialog).getByText("累计版税 ¥48,000")).toBeInTheDocument();
    expect(
      within(dialog).getByText(/独立摇滚代表作，情绪克制而充满穿透力。/),
    ).toBeInTheDocument();

    const workCover = within(dialog).getByRole("img", {
      name: "潮汐背面 专辑《逆流而上》封面",
    });
    expect(workCover).toHaveAttribute("data-template", "stage-light");
    expect(workCover).toHaveAttribute("data-cover-mode", "illustrated");
    expect(workCover).toHaveAttribute("data-genre", "indie");
    expect(workCover).toHaveAttribute("data-vinyl-sleeve", "true");
    expect(workCover.querySelector("img.bb-vinyl-cover__photo")).toHaveAttribute(
      "src",
      resolveAlbumCover("indie-stage-light")?.src,
    );
    expect(
      dialog.querySelector(
        `img[src="${resolvePublicPath("/assets/venues/level-5.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(
      dialog.querySelector(
        `img[src="${resolvePublicPath(
          "/assets/endings/evergreen-band.webp",
        )}"]`,
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Encore 返场封神")).toBeInTheDocument();

    const memberList = within(dialog).getByRole("list", {
      name: "五名成员最终状态",
    });
    expect(within(memberList).getAllByRole("listitem")).toHaveLength(5);
    expect(memberList.querySelectorAll("img")).toHaveLength(5);
    expect(within(memberList).getByText("羁绊 84")).toBeInTheDocument();
    for (const member of game.members) {
      expect(within(memberList).getByText(member.name)).toBeInTheDocument();
      const stageArtwork = resolveStagePortraitArtwork(
        member.avatarId || member.id,
      );
      expect(stageArtwork).toBeDefined();
      expect(
        memberList.querySelector(`img[src="${stageArtwork!.src}"]`),
      ).toBeInTheDocument();
    }

    const returnButton = within(dialog).getByRole("button", {
      name: "返回首页",
    });
    expect(returnButton).toHaveFocus();

    await user.click(
      within(dialog).getByRole("button", { name: "重新组建乐队" }),
    );
    await user.click(returnButton);
    expect(onRestart).toHaveBeenCalledOnce();
    expect(onReturnHome).toHaveBeenCalledOnce();
  });

  it("点击保存纪念海报触发导出流程、播放音效并显示成功或失败状态反馈", async () => {
    const user = userEvent.setup();
    const playSoundSpy = vi
      .spyOn(soundEngine, "playSound")
      .mockImplementation(() => undefined);

    let resolveExport!: (value: exportPosterModule.PosterDownloadResult) => void;
    const downloadSpy = vi
      .spyOn(exportPosterModule, "downloadEndingPoster")
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveExport = resolve;
          }),
      );

    const game = createEndedGame();
    render(
      <EndingExperience game={game} onReturnHome={() => undefined} />,
    );

    const dialog = screen.getByRole("dialog", { name: "潮汐背面生涯档案" });
    const exportButton = within(dialog).getByRole("button", {
      name: "保存纪念海报（PNG）",
    });

    await user.click(exportButton);

    expect(playSoundSpy).toHaveBeenCalledWith("uiClick");
    expect(downloadSpy).toHaveBeenCalledWith(game);
    expect(
      within(dialog).getByRole("button", { name: "正在生成海报…" }),
    ).toBeDisabled();

    resolveExport({
      ok: true,
      filename: "潮汐背面-乐队生涯纪念海报.png",
    });

    await waitFor(() => {
      expect(within(dialog).getByRole("status")).toHaveTextContent(
        "已保存纪念海报：潮汐背面-乐队生涯纪念海报.png",
      );
    });
    expect(playSoundSpy).toHaveBeenCalledWith("albumRelease");

    downloadSpy.mockResolvedValueOnce({
      ok: false,
      error: "画布不可用",
    });
    await user.click(
      within(dialog).getByRole("button", { name: "保存纪念海报（PNG）" }),
    );

    await waitFor(() => {
      expect(within(dialog).getByRole("alert")).toHaveTextContent(
        "海报导出失败：画布不可用",
      );
    });
  });

  it("旧迁移档没有 endingSummary 时仍安全展示可读取记录", () => {
    const base = createTestGame();
    const legacyGame: GameState = {
      ...base,
      status: "ended",
      endingReason: "playerEnded",
      endingSummary: null,
      calendar: {
        ...base.calendar,
        completedMonths: 28,
        year: 3,
        month: 5,
      },
    };

    render(
      <EndingExperience game={legacyGame} onReturnHome={() => undefined} />,
    );

    const dialog = screen.getByRole("dialog", {
      name: "潮汐背面生涯档案",
    });
    expect(within(dialog).getByText("乐队生涯档案")).toBeInTheDocument();
    expect(
      within(dialog).getByText("队长决定结束乐队生涯"),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("旧档迁移")).toBeInTheDocument();
    expect(
      within(dialog).getByText(/没有保留完整的结局摘要/),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "没有留下正式录音作品，但排练室里的声音仍被成员记得。",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "重新组建乐队" }),
    ).not.toBeInTheDocument();
  });

  it("舞台高光立绘不可用时优雅回退至基础/旧版立绘，并支持一级专属场地关键演出插画", () => {
    const base = createEndedGame();
    const withLegacyMember: GameState = {
      ...base,
      members: base.members.map((member, index) =>
        index === 1
          ? { ...member, id: "legacy-lin-xia", avatarId: "legacy-lin-xia" }
          : member,
      ),
      performanceRecords: [
        {
          ...base.performanceRecords[0],
          id: "show-coastline",
          title: "海岸线酒吧告别之夜",
          venueLevel: 1,
        },
      ],
      endingSummary: base.endingSummary
        ? {
            ...base.endingSummary,
            keyPerformanceId: "show-coastline",
          }
        : null,
    };

    render(
      <EndingExperience game={withLegacyMember} onReturnHome={() => undefined} />,
    );

    const dialog = screen.getByRole("dialog", { name: "潮汐背面生涯档案" });
    expect(
      dialog.querySelector(
        `img[src="${resolvePublicPath("/assets/portraits/legacy/legacy-lin-xia.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(
      dialog.querySelector(
        `img[src="${resolveVenueArtwork("coastline-bar", 1).src}"]`,
      ),
    ).toBeInTheDocument();
  });
});
