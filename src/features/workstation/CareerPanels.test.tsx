import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resolveEquipmentArtwork,
  resolveVenueArtwork,
} from "../../data/artwork";
import { EQUIPMENT_CATALOG } from "../../data/career";
import { LEVEL_ONE_VENUES } from "../../data/venues";
import { useGameStore } from "../../store";
import { createTestGame } from "../../test/fixtures";
import { CareerManagementPanel, CareerPerformancePanel } from "./CareerPanels";

const storeActions = {
  acceptCommercialOffer: useGameStore.getState().acceptCommercialOffer,
  declineCommercialOffer: useGameStore.getState().declineCommercialOffer,
  signContract: useGameStore.getState().signContract,
  declineContractOffer: useGameStore.getState().declineContractOffer,
  buyEquipment: useGameStore.getState().buyEquipment,
  sellEquipment: useGameStore.getState().sellEquipment,
  endCareer: useGameStore.getState().endCareer,
};

describe("生涯演出与经营面板", () => {
  beforeEach(() => {
    useGameStore.setState({
      game: createTestGame(),
      hydrated: true,
      lastFeedback: null,
      lastMonthSummary: null,
      lastError: null,
      ...storeActions,
    });
  });

  it("在邀约与自主演出卡上同时提供「亲自盯场 (Encore)」与「一键速演」双入口", async () => {
    const user = userEvent.setup();
    const game = createTestGame();
    game.band.rankLevel = 3;
    game.band.unlockedVenueLevel = 3;
    game.band.funds = 50_000;
    game.month.performanceInvitations = [
      {
        id: "invite-1-livehouse",
        venueId: "venue-level-2",
        venueName: "海风 Livehouse",
        title: "海风 Livehouse 演出邀约",
        venueLevel: 2,
        fee: 7_500,
        basePopularity: 2,
        actionPointCost: 2,
        difficulty: 45,
        expiresAtMonth: 1,
      },
    ];
    game.performanceRecords = [
      {
        id: "show-1",
        month: 1,
        title: "校园礼堂演出",
        kind: "invited",
        venueLevel: 1,
        rating: "crowdIgnited",
        difference: 12,
        grossPayment: 3_600,
        upfrontCost: 0,
        netPayment: 3_600,
        popularityChange: 2,
        excellent: true,
      },
    ];
    const onPerform = vi.fn();
    const onQuickPerform = vi.fn();
    const onMessage = vi.fn();

    render(
      <CareerPerformancePanel
        game={game}
        onPerform={onPerform}
        onQuickPerform={onQuickPerform}
        onMessage={onMessage}
      />,
    );

    expect(screen.queryByText("五级场地路线")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "解锁场地" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("当前计划风险").length).toBeGreaterThan(1);
    expect(screen.getByText("校园礼堂演出")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "解锁场地" }));
    expect(
      screen.getByRole("dialog", { name: "五级场地路线" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("已永久解锁")).toHaveLength(3);
    expect(screen.getAllByText("尚未解锁")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "关闭场地路线" }));

    const expectedPlan = {
      kind: "invited",
      invitationId: "invite-1-livehouse",
      venueId: "venue-level-2",
      venueLevel: 2,
      fee: 7_500,
      basePopularity: 2,
      actionPointCost: 2,
      title: "海风 Livehouse 演出邀约",
    };

    await user.click(
      screen.getByRole("button", {
        name: "亲自盯场：海风 Livehouse 演出邀约",
      }),
    );
    expect(onPerform).toHaveBeenCalledWith(expectedPlan);

    await user.click(
      screen.getByRole("button", {
        name: "一键速演：海风 Livehouse 演出邀约",
      }),
    );
    expect(onQuickPerform).toHaveBeenCalledWith(expectedPlan);

    // Self-hosted venue card also exposes both buttons
    await user.click(
      screen.getByRole("button", {
        name: "一键速演：Livehouse自主演出",
      }),
    );
    expect(onQuickPerform).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "selfOrganized",
        venueLevel: 2,
      }),
    );
  });

  it("处理商业、合约和逐级设备，并移除低频生涯操作", async () => {
    const user = userEvent.setup();
    const game = createTestGame();
    game.band.funds = 100_000;
    game.month.commercialOffers = [
      {
        id: "commercial-1-brand",
        kind: "brandPromotion",
        title: "独立耳机品牌宣传",
        description: "拍摄一组排练室宣传物料。",
        payout: 8_000,
        popularityGain: 2,
        belongingChange: -1,
        expiresAtMonth: 1,
      },
    ];
    game.month.contractOffers = [
      {
        id: "contract-1-small",
        kind: "smallLabel",
        title: "小型厂牌发行合约",
        signingBonus: 20_000,
        durationMonths: 18,
        albumsRequired: 1,
        expiresAtMonth: 1,
      },
    ];
    useGameStore.setState({ game });

    const onMessage = vi.fn();
    render(<CareerManagementPanel game={game} onMessage={onMessage} />);

    expect(screen.getByText("¥100,000")).toBeInTheDocument();
    expect(screen.getByText("独立耳机品牌宣传")).toBeInTheDocument();
    expect(screen.getByText("小型厂牌发行合约")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "接受独立耳机品牌宣传" }),
    );
    expect(useGameStore.getState().game?.band.funds).toBe(108_000);
    expect(onMessage).toHaveBeenCalledWith(
      expect.stringContaining("合作款进入公共账户"),
    );

    await user.click(
      screen.getByRole("button", { name: "签署小型厂牌发行合约" }),
    );
    expect(useGameStore.getState().game?.activeContract?.kind).toBe(
      "smallLabel",
    );

    await user.click(
      screen.getByRole("button", { name: "将电吉他升级到进阶" }),
    );
    expect(useGameStore.getState().game?.equipment.guitar).toBe("advanced");

    expect(screen.queryByText("本地存档")).not.toBeInTheDocument();
    expect(screen.queryByText("主动结束生涯")).not.toBeInTheDocument();
  });

  it("在经营面板展示6档阶梯运营费、人脉值与当前风格特性，并在演出履历展示 Encore 标记", () => {
    const game = createTestGame();
    game.band.rankLevel = 3;
    game.band.unlockedVenueLevel = 3;
    game.band.socialContacts = 42;
    game.band.genre = "indie";
    game.performanceRecords = [
      {
        id: "show-encore",
        month: 8,
        title: "海岸音乐节黄昏舞台",
        kind: "invited",
        venueLevel: 3,
        rating: "legendary",
        difference: 22,
        grossPayment: 24_000,
        upfrontCost: 0,
        netPayment: 24_000,
        popularityChange: 9,
        excellent: true,
        encoreAttempted: true,
        encoreSucceeded: true,
      },
    ];
    useGameStore.setState({ game });

    const { unmount } = render(
      <CareerManagementPanel game={game} onMessage={vi.fn()} />,
    );

    expect(
      screen.getAllByText(/半职业工作室与器材维护/).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/¥5,000/).length).toBeGreaterThan(0);
    expect(screen.getByText("行业人脉")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("独立摇滚风格特性")).toBeInTheDocument();
    expect(screen.getByText("作品创作加成 +5")).toBeInTheDocument();

    unmount();

    render(
      <CareerPerformancePanel
        game={game}
        onPerform={vi.fn()}
        onQuickPerform={vi.fn()}
        onMessage={vi.fn()}
      />,
    );
    expect(screen.getByText("Encore 成功")).toBeInTheDocument();
  });

  it("在经营面板展示全部 12 张设备静物插画，并随升级实时更新当前装备与下一档预览图", async () => {
    const user = userEvent.setup();
    const game = createTestGame();
    game.band.funds = 100_000;
    useGameStore.setState({ game });

    const { container, rerender } = render(
      <CareerManagementPanel game={game} onMessage={vi.fn()} />,
    );

    // Every single one of the 12 equipment artworks is rendered in the gear shop
    for (const option of EQUIPMENT_CATALOG) {
      const expectedSrc = resolveEquipmentArtwork(option.slot, option.tier).src;
      expect(
        container.querySelector(`img[src="${expectedSrc}"]`),
      ).toBeInTheDocument();
    }

    // Current equipped summary & next-tier upgrade card display bespoke accessible artworks
    expect(
      screen.getByRole("img", {
        name: resolveEquipmentArtwork("guitar", "starter").alt,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: resolveEquipmentArtwork("guitar", "advanced").alt,
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "将电吉他升级到进阶" }),
    );
    const updatedGame = useGameStore.getState().game!;
    rerender(<CareerManagementPanel game={updatedGame} onMessage={vi.fn()} />);

    expect(
      screen.getByRole("img", {
        name: resolveEquipmentArtwork("guitar", "advanced").alt,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: resolveEquipmentArtwork("guitar", "professional").alt,
      }),
    ).toBeInTheDocument();
  });

  it("在演出邀约、自主演出卡和场地路线预览中使用三座专属一级场地插画", async () => {
    const user = userEvent.setup();
    const game = createTestGame();
    game.band.funds = 20_000;
    game.month.performanceInvitations = LEVEL_ONE_VENUES.map((venue, idx) => ({
      id: `invite-l1-${idx}`,
      venueId: venue.id,
      venueName: venue.name,
      title: `${venue.name}周末专场邀约`,
      venueLevel: 1 as const,
      fee: 2_200,
      basePopularity: 1,
      actionPointCost: 2 as const,
      difficulty: 30,
      expiresAtMonth: 1,
    }));

    const onPerform = vi.fn();
    const onQuickPerform = vi.fn();
    const { container } = render(
      <CareerPerformancePanel
        game={game}
        onPerform={onPerform}
        onQuickPerform={onQuickPerform}
        onMessage={vi.fn()}
      />,
    );

    for (const venue of LEVEL_ONE_VENUES) {
      const artwork = resolveVenueArtwork(venue.id, 1);
      // Rendered on both invitation card and self-hosted venue card
      expect(
        container.querySelectorAll(`img[src="${artwork.src}"]`).length,
      ).toBeGreaterThanOrEqual(2);
    }

    await user.click(
      screen.getByRole("button", { name: "亲自盯场：海岸线酒吧自主演出" }),
    );
    expect(onPerform).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "selfOrganized",
        venueId: "coastline-bar",
        venueLevel: 1,
      }),
    );

    // Venue route preview dialog also displays all 3 specific Level-1 venues
    await user.click(screen.getByRole("button", { name: "解锁场地" }));
    const dialog = screen.getByRole("dialog", { name: "五级场地路线" });
    const l1Preview = within(dialog).getByLabelText("一级常驻场地预览");
    for (const venue of LEVEL_ONE_VENUES) {
      expect(within(l1Preview).getByText(venue.name)).toBeInTheDocument();
      expect(
        l1Preview.querySelector(
          `img[src="${resolveVenueArtwork(venue.id, 1).src}"]`,
        ),
      ).toBeInTheDocument();
    }
  });
});
