import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CANDIDATES_BY_ROLE } from "../../data/candidates";
import {
  calculateBandAttributes,
  PROTAGONIST_INITIAL_STATS,
  type Member,
} from "../../domain";
import { OpeningFlow } from "./OpeningFlow";

describe("OpeningFlow", () => {
  it("validates the protagonist name before moving forward", async () => {
    const user = userEvent.setup();
    render(<OpeningFlow onComplete={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "下一步" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "请先写下主角的名字",
    );
    expect(
      screen.getByRole("heading", { name: "从毕业那天开始" }),
    ).toBeInTheDocument();
  });

  it("returns a complete domain NewGameInput after confirmation", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<OpeningFlow onComplete={onComplete} />);

    await user.type(screen.getByLabelText("你的名字"), "林遥");
    await user.click(screen.getByRole("button", { name: "下一步" }));

    await user.click(screen.getByRole("button", { name: /流行/ }));
    await user.click(screen.getByRole("button", { name: "下一步" }));

    for (const candidateName of ["顾言川", "许知遥", "魏行之", "陈星遥"]) {
      await user.click(
        screen.getByRole("button", { name: new RegExp(candidateName) }),
      );
      await user.click(screen.getByRole("button", { name: "下一步" }));
    }

    await user.type(screen.getByLabelText("乐队名称"), "霓虹来信");
    await user.click(screen.getByRole("button", { name: "下一步" }));
    await user.click(screen.getByRole("button", { name: "确认成立" }));

    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        bandName: "霓虹来信",
        genre: "pop",
        protagonist: {
          name: "林遥",
          avatarId: "player-neon",
        },
        selectedMembers: [
          expect.objectContaining({
            id: "gu-yanchuan",
            stats: expect.objectContaining({
              creativity: 58,
              popularity: 31,
            }),
            traits: ["完美主义", "可靠"],
          }),
          expect.objectContaining({ id: "xu-zhiyao" }),
          expect.objectContaining({ id: "wei-xingzhi" }),
          expect.objectContaining({ id: "chen-xingyao" }),
        ],
      }),
    );
  });

  it("renders a live lineup preview and projected band attributes during recruitment steps", async () => {
    const user = userEvent.setup();
    render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "leadGuitar",
          protagonistName: "林遥",
          protagonistAvatarId: "player-midnight",
          genre: "indie",
        }}
      />,
    );

    const preview = screen.getByRole("region", {
      name: "已选阵容与乐队初态预测",
    });
    expect(within(preview).getByText("1 / 5 人")).toBeInTheDocument();
    expect(within(preview).getByText("林遥")).toBeInTheDocument();

    const firstGuitarist = CANDIDATES_BY_ROLE.leadGuitar[0];
    await user.click(
      screen.getByRole("button", { name: new RegExp(firstGuitarist.name) }),
    );

    expect(within(preview).getByText("2 / 5 人")).toBeInTheDocument();
    expect(within(preview).getByText(firstGuitarist.name)).toBeInTheDocument();

    const expectedMembers: Member[] = [
      {
        id: "player",
        name: "林遥",
        age: 22,
        role: "leader",
        avatarId: "player-midnight",
        biography: "",
        quote: "",
        traits: [],
        stats: { ...PROTAGONIST_INITIAL_STATS },
        isPlayer: true,
        status: "normal",
        hiddenTags: [],
      },
      {
        id: firstGuitarist.id,
        name: firstGuitarist.name,
        age: firstGuitarist.age,
        role: firstGuitarist.role,
        avatarId: firstGuitarist.id,
        biography: firstGuitarist.biography,
        quote: firstGuitarist.quote,
        traits: firstGuitarist.tags.map((tag) => tag.label),
        stats: {
          professional: firstGuitarist.stats.professional,
          creativity: firstGuitarist.stats.creation,
          performance: firstGuitarist.stats.performance,
          popularity: firstGuitarist.stats.heat,
          belonging: firstGuitarist.stats.belonging,
        },
        isPlayer: false,
        status: "normal",
        hiddenTags: [],
      },
    ];
    const expected = calculateBandAttributes(expectedMembers, {
      basePopularity: 0,
      funds: 10_000,
      conflictPenalty: 0,
      temporaryTeamBonus: 0,
    });

    const forecast = within(preview).getByLabelText("预计乐队四维");
    expect(
      within(forecast).getByRole("progressbar", { name: "创作力" }),
    ).toHaveAttribute("aria-valuenow", String(expected.creativity));
    expect(
      within(forecast).getByRole("progressbar", { name: "演奏力" }),
    ).toHaveAttribute("aria-valuenow", String(expected.musicianship));
    expect(
      within(forecast).getByRole("progressbar", { name: "舞台力" }),
    ).toHaveAttribute("aria-valuenow", String(expected.stagecraft));
    expect(
      within(forecast).getByRole("progressbar", { name: "团魂" }),
    ).toHaveAttribute("aria-valuenow", String(expected.teamSpirit));
  });

  it("supports going back from a restored opening state", async () => {
    const user = userEvent.setup();
    render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "genre",
          protagonistName: "林遥",
          protagonistAvatarId: "player-midnight",
        }}
      />,
    );

    expect(
      screen.queryByRole("region", { name: "已选阵容与乐队初态预测" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "返回" }));

    expect(
      screen.getByRole("heading", { name: "从毕业那天开始" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("你的名字")).toHaveValue("林遥");
  });

  it("招募队友时在阵容预测条实时展示激活的乐队化学反应徽章", async () => {
    const user = userEvent.setup();
    render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "drums",
          protagonistName: "林遥",
          protagonistAvatarId: "player-midnight",
          genre: "indie",
          selectedMemberIds: {
            leadGuitar: "gu-yanchuan", // 可靠
            bass: "xu-zhiyao",
          },
        }}
      />,
    );

    const chemistryPreview = screen.getByLabelText("乐队化学反应预览");
    expect(
      within(chemistryPreview).queryByText("铁壁合奏"),
    ).not.toBeInTheDocument();

    // 选择魏行之（自律/可靠）-> 与顾言川共同触发「铁壁合奏」
    await user.click(screen.getByRole("button", { name: /魏行之/ }));

    expect(
      within(chemistryPreview).getByText("铁壁合奏"),
    ).toBeInTheDocument();
    expect(
      within(chemistryPreview).getByText(/编曲演奏 \+3/),
    ).toBeInTheDocument();
  });
});
