import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PROCEDURAL_ALBUM_COVER_TEMPLATES } from "../../components";
import { ALBUM_COVER_VARIANTS, resolveAlbumCover } from "../../data/artwork";
import { useGameStore } from "../../store/gameStore";
import { createTestGame } from "../../test/fixtures";
import { AlbumsPanel } from "./AlbumsPanel";
import { ComposeWorkDialog } from "./ComposeWorkDialog";

describe("ComposeWorkDialog", () => {
  afterEach(() => {
    useGameStore.getState().clearCurrentGame();
    vi.restoreAllMocks();
  });

  it("State A（立项）：支持单曲/专辑切换、灵感词条隐藏+0加成、主创天赋展示，并调用 startWork 完成第 1 步", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    // Put two known inspirations: sixth-stool (viral: 0!) and last-bus-harmony (era+genre match)
    const gameWithInspirations = {
      ...base,
      band: {
        ...base.band,
        inspirations: [
          {
            instanceId: "insp-test-1",
            templateId: "sixth-stool", // bonuses: creativity 3, viral 0, reputation 4
            name: "第六张塑料凳",
            moodTag: "宵夜",
            rarity: "common" as const,
            acquiredMonth: 1,
          },
          {
            instanceId: "insp-test-2",
            templateId: "last-bus-harmony", // bonuses: creativity 6, viral 6, reputation 5
            name: "末班车和声",
            moodTag: "夜归",
            rarity: "rare" as const,
            acquiredMonth: 1,
          },
        ],
      },
    };
    useGameStore.setState({ game: gameWithInspirations, hydrated: true });

    const onClose = vi.fn();
    const onPlaySound = vi.fn();

    render(
      <ComposeWorkDialog
        game={gameWithInspirations}
        open
        onClose={onClose}
        onPlaySound={onPlaySound}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "写歌与作品立项工作台" });

    // Check +0 bonus is hidden on sixth-stool (viral = 0)
    const stoolButton = within(dialog).getByRole("button", {
      name: /第六张塑料凳/,
    });
    expect(within(stoolButton).getByText("创作 +3")).toBeInTheDocument();
    expect(within(stoolButton).getByText("口碑 +4")).toBeInTheDocument();
    expect(within(stoolButton).queryByText("传播 +0")).not.toBeInTheDocument();

    // Select both inspirations & switch lead writer to gu-yanchuan (leadWriterScoreFloor: 1.1)
    await user.click(stoolButton);
    await user.click(
      within(dialog).getByRole("button", { name: /末班车和声/ }),
    );
    await user.type(
      within(dialog).getByLabelText(/暂定作品名/),
      "夜雨排练室",
    );

    const guButton = within(dialog).getByRole("button", { name: /顾言川/ });
    expect(within(guButton).getByText("主创保底 +1.1分")).toBeInTheDocument();
    await user.click(guButton);

    await user.click(
      within(dialog).getByRole("button", { name: "立项并完成第 1 步（1 AP）" }),
    );

    expect(onClose).toHaveBeenCalledOnce();
    expect(onPlaySound).toHaveBeenCalledWith("albumProgress");

    const updated = useGameStore.getState().game;
    expect(updated?.activeWork).not.toBeNull();
    expect(updated?.activeWork?.kind).toBe("single");
    expect(updated?.activeWork?.workingTitle).toBe("夜雨排练室");
    expect(updated?.activeWork?.leadWriterMemberId).toBe("gu-yanchuan");
    expect(updated?.activeWork?.stepsCompleted).toBe(1);
    expect(updated?.activeWork?.inspirationNames).toEqual([
      "第六张塑料凳",
      "末班车和声",
    ]);
  });

  it("State B（推进）与 State C（0 AP 立即发行并支持 12 款手绘封面 + 6 款几何模板切换）全流程打通", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    const stateInProgress = {
      ...base,
      activeWork: {
        id: "work-single-1-1",
        kind: "single" as const,
        workingTitle: "午夜总线",
        direction: "artistic" as const,
        leadWriterMemberId: base.members[0].id,
        inspirationIds: ["sixth-stool"],
        inspirationNames: ["第六张塑料凳"],
        featuredSingleIds: [],
        stepsCompleted: 1,
        totalSteps: 2 as const,
        eventQualityDelta: 0,
        startedInMonth: 1,
      },
    };
    useGameStore.setState({ game: stateInProgress, hydrated: true });

    const onClose = vi.fn();
    const { rerender } = render(
      <ComposeWorkDialog game={stateInProgress} open onClose={onClose} />,
    );

    // State B: Advance step 1 -> 2
    await user.click(screen.getByRole("button", { name: "推进下一步（1 AP）" }));
    const readyState = useGameStore.getState().game!;
    expect(readyState.activeWork?.stepsCompleted).toBe(2);

    // Rerender with readyState -> State C (0 AP release)
    rerender(<ComposeWorkDialog game={readyState} open onClose={onClose} />);

    const releaseDialog = screen.getByRole("dialog", {
      name: /发行单曲.*0 AP/,
    });

    // Default tab shows all 12 illustrated indie record sleeves
    const illustratedTab = within(releaseDialog).getByRole("tab", {
      name: "手绘唱片封面 (12)",
    });
    const proceduralTab = within(releaseDialog).getByRole("tab", {
      name: "几何印刷模板 (6)",
    });
    expect(illustratedTab).toHaveAttribute("aria-selected", "true");
    const illustratedRadios = within(releaseDialog).getAllByRole("radio");
    expect(illustratedRadios).toHaveLength(ALBUM_COVER_VARIANTS.length);
    expect(illustratedRadios).toHaveLength(12);
    expect(
      releaseDialog.querySelectorAll("img.bb-vinyl-cover__photo"),
    ).toHaveLength(12);

    // Switching to geometric print tab shows all 6 procedural templates
    await user.click(proceduralTab);
    expect(proceduralTab).toHaveAttribute("aria-selected", "true");
    const proceduralRadios = within(releaseDialog).getAllByRole("radio");
    expect(proceduralRadios).toHaveLength(
      PROCEDURAL_ALBUM_COVER_TEMPLATES.length,
    );
    expect(proceduralRadios).toHaveLength(6);
    expect(
      releaseDialog.querySelectorAll("img.bb-vinyl-cover__photo"),
    ).toHaveLength(0);

    // Switch back to illustrated sleeves and pick a new Phase 2 cover (雨夜立交桥)
    await user.click(illustratedTab);
    await user.click(within(releaseDialog).getByText("雨夜立交桥"));
    expect(
      within(releaseDialog).getByText("当前已选：手绘 · 雨夜立交桥"),
    ).toBeInTheDocument();

    const titleInput = within(releaseDialog).getByLabelText("正式单曲名");
    await user.clear(titleInput);
    await user.type(titleInput, "凌晨环线");

    await user.click(
      within(releaseDialog).getByRole("button", {
        name: "立即发行并开盲盒（0 AP）",
      }),
    );

    expect(onClose).toHaveBeenCalledOnce();
    const afterRelease = useGameStore.getState().game!;
    expect(afterRelease.activeWork).toBeNull();
    expect(afterRelease.releasedWorks).toHaveLength(1);
    expect(afterRelease.releasedWorks[0].title).toBe("凌晨环线");
    expect(afterRelease.releasedWorks[0].coverId).toBe("indie-rainy-overpass");
    expect(afterRelease.pendingReleaseWorkId).toBe(
      afterRelease.releasedWorks[0].id,
    );
  });
});

describe("AlbumsPanel (v4 Works & Inspiration Pocket)", () => {
  it("展示在制作品、灵感口袋舍弃操作、以及按全部/单曲/专辑筛选的作品履历", async () => {
    const user = userEvent.setup();
    const base = createTestGame();
    const game = {
      ...base,
      activeWork: {
        id: "work-album-2",
        kind: "album" as const,
        workingTitle: "潮汐档案",
        direction: "artistic" as const,
        leadWriterMemberId: base.members[1].id,
        inspirationIds: [],
        inspirationNames: ["退租那面墙"],
        featuredSingleIds: [],
        stepsCompleted: 4,
        totalSteps: 4 as const,
        eventQualityDelta: 0,
        startedInMonth: 5,
      },
      releasedWorks: [
        {
          id: "w-single-1",
          kind: "single" as const,
          title: "首单样本",
          coverId: "indie-stage-light",
          direction: "commercial" as const,
          leadWriterMemberId: base.members[0].id,
          inspirationIds: [],
          inspirationNames: [],
          featuredSingleIds: [],
          releasedInMonth: 2,
          eraId: "indieLivehouse" as const,
          criticScore: 8.2,
          chartPeak: 9,
          chartLabel: "独立新声榜 #9",
          comments: [
            {
              author: "夜班听众",
              stance: "fan" as const,
              text: "第一首就这么抓耳！",
              likes: 420,
            },
          ],
          streams: 18_500,
          grossRevenue: 4_800,
          netRevenue: 4_800,
          royaltyMonthsRemaining: 6,
          totalRoyalties: 1_200,
          awardWon: null,
        },
        {
          id: "w-album-1",
          kind: "album" as const,
          title: "首专样本",
          coverId: "indie-vinyl-ring",
          direction: "artistic" as const,
          leadWriterMemberId: base.members[1].id,
          inspirationIds: [],
          inspirationNames: [],
          featuredSingleIds: [],
          releasedInMonth: 10,
          eraId: "indieLivehouse" as const,
          criticScore: 9.0,
          chartPeak: 2,
          chartLabel: "华语畅销专辑榜 #2",
          comments: [],
          streams: 72_000,
          grossRevenue: 32_000,
          netRevenue: 28_000,
          royaltyMonthsRemaining: 14,
          totalRoyalties: 12_000,
          awardWon: "年度最佳专辑",
        },
      ],
    };

    const onOpenCompose = vi.fn();
    const onAbandonWork = vi.fn();
    const onDiscardInspiration = vi.fn();
    const onOpenRelease = vi.fn();

    render(
      <AlbumsPanel
        game={game}
        onOpenCompose={onOpenCompose}
        onAbandonWork={onAbandonWork}
        onDiscardInspiration={onDiscardInspiration}
        onOpenRelease={onOpenRelease}
      />,
    );

    // Ready work triggers 0 AP release button
    await user.click(screen.getByRole("button", { name: "立即发行（0 AP）" }));
    expect(onOpenRelease).toHaveBeenCalledOnce();

    // Discard starter inspiration
    const starterName = game.band.inspirations[0].name;
    await user.click(
      screen.getByRole("button", { name: `舍弃灵感 ${starterName}` }),
    );
    expect(onDiscardInspiration).toHaveBeenCalledWith(
      game.band.inspirations[0].instanceId,
    );

    // Filter discography tabs & verify illustrated vs procedural cover rendering
    expect(screen.getByText("《首单样本》")).toBeInTheDocument();
    expect(screen.getByText("《首专样本》")).toBeInTheDocument();
    expect(screen.getByText("年度最佳专辑")).toBeInTheDocument();

    const singleCover = screen.getByRole("img", {
      name: "潮汐背面 专辑《首单样本》封面",
    });
    expect(singleCover).toHaveAttribute("data-cover-mode", "illustrated");
    expect(
      singleCover.querySelector("img.bb-vinyl-cover__photo"),
    ).toHaveAttribute("src", resolveAlbumCover("indie-stage-light")?.src);

    const albumCover = screen.getByRole("img", {
      name: "潮汐背面 专辑《首专样本》封面",
    });
    expect(albumCover).toHaveAttribute("data-cover-mode", "procedural");

    await user.click(screen.getByRole("button", { name: "单曲（1）" }));
    expect(screen.getByText("《首单样本》")).toBeInTheDocument();
    expect(screen.queryByText("《首专样本》")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "专辑（1）" }));
    expect(screen.queryByText("《首单样本》")).not.toBeInTheDocument();
    expect(screen.getByText("《首专样本》")).toBeInTheDocument();
  });
});
