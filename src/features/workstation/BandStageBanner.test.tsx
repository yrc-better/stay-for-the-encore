import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { resolvePublicPath } from "../../config/runtime";
import { operatingCostForVenueLevel, type GameState } from "../../domain";
import { createTestGame } from "../../test/fixtures";
import { BandStageBanner, selectBannerSpeech } from "./BandStageBanner";

describe("BandStageBanner", () => {
  it("首月首演前渲染初次排练室背景、五名成员立绘与账目底栏", async () => {
    const user = userEvent.setup();
    const onSelectMember = vi.fn();
    const game = createTestGame();

    const { container } = render(
      <BandStageBanner game={game} onSelectMember={onSelectMember} />,
    );

    const banner = container.querySelector(".stage-banner");
    expect(banner).toHaveAttribute("data-genre", "indie");
    expect(banner).toHaveAttribute("data-scene-mode", "rehearsal");
    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/illustrations/opening/first-rehearsal.webp")}"]`,
      ),
    ).toBeInTheDocument();

    // Era & venue badges
    expect(screen.getByText("初创期")).toBeInTheDocument();
    expect(screen.getByText("1 级 · 初次排练室")).toBeInTheDocument();

    // Active chemistry pills from fixture lineup (顾言川+魏行之=铁壁合奏, 许知遥+陈星遥=老友压舱)
    const chemistryGroup = screen.getByLabelText("乐队化学反应");
    expect(within(chemistryGroup).getByText("铁壁合奏")).toBeInTheDocument();
    expect(within(chemistryGroup).getByText("老友压舱")).toBeInTheDocument();

    // 5-member visual roster with portraits, role labels, and click-to-inspect
    const roster = screen.getByRole("list", { name: "乐队五人阵容场景" });
    expect(within(roster).getAllByRole("listitem")).toHaveLength(5);
    expect(roster.querySelectorAll("img")).toHaveLength(5);

    for (const member of game.members) {
      expect(within(roster).getByText(member.name)).toBeInTheDocument();
    }

    const firstTeammate = game.members[1];
    await user.click(
      within(roster).getByRole("button", {
        name: new RegExp(`查看成员 ${firstTeammate.name}`),
      }),
    );
    expect(onSelectMember).toHaveBeenCalledWith(firstTeammate.id);

    // Compact status ledger footer
    const ledger = screen.getByLabelText("乐队本月关键账目与活跃状态");
    expect(within(ledger).getByText("尚未完成")).toBeInTheDocument();
    expect(within(ledger).getByText("0 个月")).toBeInTheDocument();
    expect(within(ledger).getByText("¥1,000")).toBeInTheDocument();
    expect(within(ledger).getByText("0 张在收")).toBeInTheDocument();
  });

  it("随场馆等级与年份动态切换场地背景、生涯时期、阶梯运营费与在收版税数", () => {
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
        genre: "metal",
        unlockedVenueLevel: 4,
        publicInactivityMonths: 2,
      },
      month: {
        ...base.month,
        hadPublicActivity: true,
      },
      members: base.members.map((member, index) => ({
        ...member,
        status: (["excellent", "good", "normal", "tired", "awful"] as const)[
          index
        ],
      })),
      releasedAlbums: [
        {
          id: "alb-1",
          title: "钢铁回声",
          coverId: "metal-monolith",
          quality: 4.5,
          releasedInMonth: 140,
          listeners: 92_000,
          grossRevenue: 65_000,
          netRevenue: 52_000,
          direction: "technical",
          criticScore: 8.8,
          criticBlurb: "精密而极具力量感的重型杰作。",
          royaltyMonthsRemaining: 6,
          totalRoyalties: 18_000,
        },
        {
          id: "alb-2",
          title: "冷焰",
          coverId: "metal-stage-light",
          quality: 4.0,
          releasedInMonth: 145,
          listeners: 78_000,
          grossRevenue: 54_000,
          netRevenue: 43_000,
          direction: "artistic",
          criticScore: 8.3,
          criticBlurb: "编曲层次分明。",
          royaltyMonthsRemaining: 10,
          totalRoyalties: 9_500,
        },
        {
          id: "alb-3",
          title: "旧铁轨",
          coverId: "metal-city-noise",
          quality: 3.5,
          releasedInMonth: 36,
          listeners: 20_000,
          grossRevenue: 18_000,
          netRevenue: 15_000,
          direction: "artistic",
          criticScore: 7.4,
          criticBlurb: "早期雏形。",
          royaltyMonthsRemaining: 0,
          totalRoyalties: 12_000,
        },
      ],
    };

    const { container } = render(<BandStageBanner game={lateGame} />);

    expect(
      container.querySelector(
        `img[src="${resolvePublicPath("/assets/venues/level-4.webp")}"]`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("成熟期")).toBeInTheDocument();
    expect(screen.getByText("4 级 · 大型剧场与体育馆")).toBeInTheDocument();

    // Status rim auras for all 5 statuses
    for (const status of [
      "excellent",
      "good",
      "normal",
      "tired",
      "awful",
    ] as const) {
      expect(
        container.querySelector(
          `.stage-banner__avatar-aura[data-status="${status}"]`,
        ),
      ).toBeInTheDocument();
    }

    // No clickable buttons when onSelectMember is omitted
    const roster = screen.getByRole("list", { name: "乐队五人阵容场景" });
    expect(within(roster).queryAllByRole("button")).toHaveLength(0);

    // Tiered operating cost (level 4 = ¥15,000) & 2 active royalty streams
    const tier = operatingCostForVenueLevel(4);
    expect(screen.getByText("已完成")).toBeInTheDocument();
    expect(screen.getByText("2 个月")).toBeInTheDocument();
    expect(screen.getByText("¥15,000")).toBeInTheDocument();
    expect(screen.getByText(tier.label)).toBeInTheDocument();
    expect(screen.getByText("2 张在收")).toBeInTheDocument();
  });

  it("情境对白按处境确定性选择，完全不依赖随机", () => {
    const base = createTestGame();

    // Deterministic repeatability
    const first = selectBannerSpeech(base);
    const second = selectBannerSpeech(base);
    expect(first).toEqual(second);
    expect(first.situation).toBe("calmRehearsal");

    // Financial crisis
    const debtGame: GameState = {
      ...base,
      band: { ...base.band, funds: -2_400 },
      financialCrisis: {
        active: true,
        monthsRemaining: 2,
        consecutiveNegativeMonths: 1,
      },
    };
    const debtSpeech = selectBannerSpeech(debtGame);
    expect(debtSpeech.situation).toBe("financialCrisis");
    expect(debtSpeech.situationLabel).toBe("共渡难关");

    // Belonging crisis
    const belongingGame: GameState = {
      ...base,
      belongingCrises: [{ memberId: base.members[2].id, monthsRemaining: 2 }],
    };
    const belongingSpeech = selectBannerSpeech(belongingGame);
    expect(belongingSpeech.situation).toBe("belongingCrisis");
    expect(belongingSpeech.speaker.id).toBe(base.members[2].id);

    // Active album at 100% ready to release
    const readyAlbumGame: GameState = {
      ...base,
      activeAlbum: {
        id: "alb-ready",
        workingTitle: "午夜回声",
        coverId: "indie-night-route",
        startedInMonth: 5,
        progress: 100,
        quality: 4.5,
        direction: "artistic",
        eventQualityDelta: 0,
        creationCheckpointResolved: true,
        arrangementCheckpointResolved: true,
        recordingCheckpointResolved: true,
      },
    };
    const readySpeech = selectBannerSpeech(readyAlbumGame);
    expect(readySpeech.situation).toBe("albumReady");
    expect(readySpeech.line).toContain("午夜回声");

    // Active album in production
    const inProgressAlbumGame: GameState = {
      ...base,
      calendar: { ...base.calendar, completedMonths: 8, year: 1, month: 9 },
      activeAlbum: {
        id: "alb-wip",
        workingTitle: "海风频谱",
        coverId: "indie-city-noise",
        startedInMonth: 6,
        progress: 55,
        quality: null,
        direction: "artistic",
        eventQualityDelta: 0,
        creationCheckpointResolved: true,
        arrangementCheckpointResolved: false,
        recordingCheckpointResolved: false,
      },
    };
    const studioSpeech = selectBannerSpeech(inProgressAlbumGame);
    expect(studioSpeech.situation).toBe("albumProduction");
    expect(studioSpeech.line).toContain("海风频谱");

    // Recent legendary performance (within last 2 months)
    const legendaryGame: GameState = {
      ...base,
      calendar: { ...base.calendar, completedMonths: 25, year: 3, month: 2 },
      performanceRecords: [
        {
          id: "show-25",
          month: 25,
          title: "东郊失真之夜",
          kind: "invited",
          venueLevel: 2,
          rating: "legendary",
          difference: 24,
          grossPayment: 12_000,
          upfrontCost: 0,
          netPayment: 12_000,
          popularityChange: 4,
          excellent: true,
        },
      ],
    };
    const legendarySpeech = selectBannerSpeech(legendaryGame);
    expect(legendarySpeech.situation).toBe("recentLegendary");
    expect(legendarySpeech.line).toContain("东郊失真之夜");

    // Milestone anniversaries (Year 5 / 10 / 15 / 19 / 20)
    for (const year of [5, 10, 15, 19, 20]) {
      const anniversaryGame: GameState = {
        ...base,
        calendar: {
          ...base.calendar,
          completedMonths: (year - 1) * 12 + 2,
          year,
          month: 3,
        },
      };
      const anniversarySpeech = selectBannerSpeech(anniversaryGame);
      expect(anniversarySpeech.situation).toBe("anniversary");
      expect(anniversarySpeech.situationLabel).toBe(`${year} 周年节点`);
    }
  });
});
