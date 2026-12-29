import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { resolvePublicPath } from "../../config/runtime";
import type { GameState } from "../../domain";
import { createTestGame } from "../../test/fixtures";
import { BandStageBanner, selectBannerSpeech } from "./BandStageBanner";

describe("BandStageBanner", () => {
  it("首月首演前渲染初次排练室背景、单行时代风口条、五人互动立绘与对白气泡（无底部4格账目栏）", async () => {
    const user = userEvent.setup();
    const onSelectMember = vi.fn();
    const game = createTestGame();

    const { container } = render(
      <BandStageBanner game={game} onSelectMember={onSelectMember} />,
    );

    const banner = container.querySelector(".stage-banner");
    expect(banner).toHaveAttribute("data-genre", "indie");
    expect(banner).toHaveAttribute("data-era", "indieLivehouse");
    expect(banner).toHaveAttribute("data-scene-mode", "rehearsal");
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/illustrations/opening/first-rehearsal.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/eras/era-1.webp")}"]`,
      ),
    ).toBeInTheDocument();

    // Venue badge present; redundant rank/genre/bottom-ledger removed
    expect(screen.getByText("1 级 · 初次排练室")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("乐队本月关键账目与活跃状态"),
    ).not.toBeInTheDocument();

    // Single-line Music Era Strip (uses hotDirection + hotMoodTags, no hotGenres)
    const eraStrip = screen.getByLabelText("当前音乐时代浪潮");
    expect(
      within(eraStrip).getByText("Livehouse 与豆瓣独立潮"),
    ).toBeInTheDocument();
    expect(within(eraStrip).getByText("ERA 1/4")).toBeInTheDocument();
    expect(
      within(eraStrip).getByText(/风口：艺术表达 · 深夜 \/ 夜归 \/ 毕业以后/),
    ).toBeInTheDocument();

    // Active chemistry pills
    const chemistryGroup = screen.getByLabelText("乐队化学反应");
    expect(within(chemistryGroup).getByText("铁壁合奏")).toBeInTheDocument();
    expect(within(chemistryGroup).getByText("老友压舱")).toBeInTheDocument();

    // 5-member visual roster centerpiece
    const roster = screen.getByRole("list", { name: "乐队五人阵容场景" });
    expect(within(roster).getAllByRole("listitem")).toHaveLength(5);
    expect(roster.querySelectorAll("img")).toHaveLength(5);

    const firstTeammate = game.members[1];
    await user.click(
      within(roster).getByRole("button", {
        name: new RegExp(`查看成员 ${firstTeammate.name}`),
      }),
    );
    expect(onSelectMember).toHaveBeenCalledWith(firstTeammate.id);
  });

  it("随音乐时代、场地等级与成员心态动态更新横幅场景、风口标签与立绘光环", () => {
    const base = createTestGame();
    const lateGame: GameState = {
      ...base,
      calendar: {
        ...base.calendar,
        completedMonths: 150,
        year: 13,
        month: 7,
      },
      band: {
        ...base.band,
        genre: "indie",
        rankLevel: 4,
        currentEraId: "festivalRevival",
        unlockedVenueLevel: 4,
        monthsSinceLastShow: 2,
      },
      month: {
        ...base.month,
        hadPublicActivity: true,
      },
      members: base.members.map((member, index) => ({
        ...member,
        mood: (["hyped", "steady", "strained", "burnt", "steady"] as const)[
          index
        ],
      })),
      releasedWorks: [
        {
          id: "work-1",
          kind: "album",
          title: "海风与电流",
          coverId: "indie-monolith",
          direction: "technical",
          leadWriterMemberId: base.members[0].id,
          inspirationIds: [],
          inspirationNames: [],
          featuredSingleIds: [],
          releasedInMonth: 140,
          eraId: "festivalRevival",
          criticScore: 8.8,
          chartPeak: 2,
          chartLabel: "摇滚硬核榜 #2",
          comments: [],
          streams: 120_000,
          grossRevenue: 65_000,
          netRevenue: 52_000,
          royaltyMonthsRemaining: 6,
          totalRoyalties: 18_000,
          awardWon: null,
        },
      ],
    };

    const { container } = render(<BandStageBanner game={lateGame} />);

    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/venues/level-4.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/eras/era-3.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("4 级 · 大型剧场与体育馆")).toBeInTheDocument();
    expect(screen.getByText("音乐节大爆发与怀旧潮")).toBeInTheDocument();
    expect(
      screen.getByText(/风口：技术标杆 · 万人合唱 \/ 江湖义气 \/ 暴雨/),
    ).toBeInTheDocument();

    for (const mood of ["hyped", "steady", "strained", "burnt"] as const) {
      expect(
        container.querySelector(
          `.stage-banner__avatar-aura[data-mood="${mood}"]`,
        ),
      ).toBeInTheDocument();
    }

    // Hyped member renders Stage Spotlight Portrait with stage glow mode
    expect(
      container.querySelectorAll('.stage-banner__member-card[data-portrait-mode="stage"]'),
    ).toHaveLength(1);
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/portraits/stage/player-midnight-stage.webp")}"]`,
      ),
    ).toBeInTheDocument();

    const roster = screen.getByRole("list", { name: "乐队五人阵容场景" });
    expect(within(roster).queryAllByRole("button")).toHaveLength(0);
  });

  it("亢奋队友切换舞台高光立绘，且一级场馆在最近演过特定一级场地后显示对应场馆背景", () => {
    const base = createTestGame();
    const coastlineGame: GameState = {
      ...base,
      calendar: {
        ...base.calendar,
        completedMonths: 2,
        year: 1,
        month: 3,
      },
      band: {
        ...base.band,
        unlockedVenueLevel: 1,
      },
      members: base.members.map((member, index) => ({
        ...member,
        mood: index === 1 ? "hyped" : "steady",
      })),
      performanceRecords: [
        {
          id: "show-1",
          month: 2,
          title: "海岸线酒吧自主演出",
          kind: "selfOrganized",
          venueLevel: 1,
          rating: "steady",
          difference: 6,
          grossPayment: 3_000,
          upfrontCost: 2_000,
          netPayment: 1_000,
          popularityChange: 2,
          excellent: false,
        },
      ],
    };

    const { container, rerender } = render(
      <BandStageBanner game={coastlineGame} />,
    );

    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/venues/level-1-coastline-bar.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("1 级 · 海岸线酒吧")).toBeInTheDocument();

    const hypedTeammate = coastlineGame.members[1];
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath(`/assets/portraits/stage/${hypedTeammate.avatarId}-stage.webp`)}"]`,
      ),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll(
        '.stage-banner__member-card[data-portrait-mode="stage"]',
      ),
    ).toHaveLength(1);
    expect(
      container.querySelectorAll(
        '.stage-banner__member-card[data-portrait-mode="rehearsal"]',
      ),
    ).toHaveLength(4);

    // Explicit venueId on performance record also resolves specific Level-1 venue
    const warehouseRecord = {
      ...coastlineGame.performanceRecords[0],
      id: "show-2",
      title: "周末小型拼盘",
      venueId: "distortion-warehouse",
    };
    rerender(
      <BandStageBanner
        game={{
          ...coastlineGame,
          performanceRecords: [warehouseRecord],
        }}
      />,
    );
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/venues/level-1-distortion-warehouse.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("1 级 · 失真仓库")).toBeInTheDocument();

    // Once Level 2+ is unlocked, keep higher venue tier backdrop instead of Level-1 bar
    rerender(
      <BandStageBanner
        game={{
          ...coastlineGame,
          band: { ...coastlineGame.band, unlockedVenueLevel: 2 },
        }}
      />,
    );
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/venues/level-2.webp")}"]`,
      ),
    ).toBeInTheDocument();
  });

  it("情境对白按群聊、危机、待发作品、爆单、低精力、周年与时代确定性响应", () => {
    const base = createTestGame();

    const first = selectBannerSpeech(base);
    expect(first).toEqual(selectBannerSpeech(base));
    expect(first.situation).toBe("calmRehearsal");

    // 1. Group chat message takes highest priority
    const chatGame: GameState = {
      ...base,
      month: {
        ...base.month,
        groupChatMessage: {
          id: "chat-1",
          month: 1,
          memberId: base.members[1].id,
          memberName: base.members[1].name,
          category: "hangout",
          text: "烧烤摊老板又送了咱一盘毛豆！",
        },
      },
    };
    const chatSpeech = selectBannerSpeech(chatGame);
    expect(chatSpeech.situation).toBe("groupChat");
    expect(chatSpeech.line).toBe("烧烤摊老板又送了咱一盘毛豆！");
    expect(chatSpeech.speaker.id).toBe(base.members[1].id);

    // 2. Financial crisis
    const debtGame: GameState = {
      ...base,
      band: { ...base.band, funds: -2_400 },
      financialCrisis: {
        active: true,
        monthsRemaining: 2,
        consecutiveNegativeMonths: 1,
      },
    };
    expect(selectBannerSpeech(debtGame).situation).toBe("financialCrisis");

    // 3. Belonging crisis
    const belongingGame: GameState = {
      ...base,
      belongingCrises: [{ memberId: base.members[2].id, monthsRemaining: 2 }],
    };
    const belongingSpeech = selectBannerSpeech(belongingGame);
    expect(belongingSpeech.situation).toBe("belongingCrisis");
    expect(belongingSpeech.speaker.id).toBe(base.members[2].id);

    // 4. Work ready to release
    const readyWorkGame: GameState = {
      ...base,
      activeWork: {
        id: "work-ready",
        kind: "single",
        workingTitle: "午夜回声",
        direction: "artistic",
        leadWriterMemberId: base.members[1].id,
        inspirationIds: [],
        inspirationNames: [],
        featuredSingleIds: [],
        stepsCompleted: 2,
        totalSteps: 2,
        eventQualityDelta: 0,
        startedInMonth: 1,
      },
    };
    const readySpeech = selectBannerSpeech(readyWorkGame);
    expect(readySpeech.situation).toBe("workReady");
    expect(readySpeech.line).toContain("午夜回声");

    // 5. Low energy warning
    const lowEnergyGame: GameState = {
      ...base,
      calendar: { ...base.calendar, completedMonths: 6, year: 1, month: 7 },
      band: { ...base.band, energy: 22 },
    };
    expect(selectBannerSpeech(lowEnergyGame).situation).toBe("lowEnergy");

    // 6. Recent hit work
    const hitGame: GameState = {
      ...base,
      calendar: { ...base.calendar, completedMonths: 10, year: 1, month: 11 },
      releasedWorks: [
        {
          id: "hit-1",
          kind: "single",
          title: "暴雨末班车",
          coverId: "indie-night-route",
          direction: "artistic",
          leadWriterMemberId: base.members[0].id,
          inspirationIds: [],
          inspirationNames: [],
          featuredSingleIds: [],
          releasedInMonth: 10,
          eraId: "indieLivehouse",
          criticScore: 8.9,
          chartPeak: 2,
          chartLabel: "独立新声榜 #2",
          comments: [],
          streams: 80_000,
          grossRevenue: 30_000,
          netRevenue: 30_000,
          royaltyMonthsRemaining: 8,
          totalRoyalties: 0,
          awardWon: null,
        },
      ],
    };
    const hitSpeech = selectBannerSpeech(hitGame);
    expect(hitSpeech.situation).toBe("recentHit");
    expect(hitSpeech.line).toContain("暴雨末班车");

    // 7. Era flavor in later months
    const eraFlavorGame: GameState = {
      ...base,
      calendar: { ...base.calendar, completedMonths: 70, year: 6, month: 11 },
      band: { ...base.band, currentEraId: "shortVideoBoom" },
    };
    expect(selectBannerSpeech(eraFlavorGame).situation).toBe("eraFlavor");
  });
});
