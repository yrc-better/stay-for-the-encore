import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CANDIDATES_BY_ROLE } from "../../data/candidates";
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

  it("returns a complete v4 domain NewGameInput with talentId after confirmation", async () => {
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
            talentId: "gu-yanchuan",
            traits: ["完美主义", "可靠"],
          }),
          expect.objectContaining({ id: "xu-zhiyao", talentId: "xu-zhiyao" }),
          expect.objectContaining({ id: "wei-xingzhi", talentId: "wei-xingzhi" }),
          expect.objectContaining({
            id: "chen-xingyao",
            talentId: "chen-xingyao",
          }),
        ],
      }),
    );
  });

  it("候选人卡片展示专属乐手天赋与缺点，并在阵容预览条实时叠加团队天赋被动", async () => {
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
      name: "已选阵容与天赋构筑预览",
    });
    expect(within(preview).getByText("1 / 5 人")).toBeInTheDocument();
    expect(within(preview).getByText("林遥")).toBeInTheDocument();

    // Protagonist baseline talent passives
    const passiveStrip = within(preview).getByLabelText("已叠加团队天赋被动");
    expect(within(passiveStrip).getByText("安可 +6%")).toBeInTheDocument();
    expect(within(passiveStrip).getByText("聚餐羁绊 +1")).toBeInTheDocument();

    // Candidate card shows v4 talent block instead of old 5 stat progressbars
    const firstGuitarist = CANDIDATES_BY_ROLE.leadGuitar[0]; // gu-yanchuan
    const card = screen.getByRole("button", {
      name: new RegExp(firstGuitarist.name),
    });
    expect(within(card).getByText("双琴校准")).toBeInTheDocument();
    expect(within(card).getByText("主创保底 +1.1分")).toBeInTheDocument();
    expect(within(card).getByText("排练演奏 +2")).toBeInTheDocument();
    expect(within(card).queryByRole("progressbar")).not.toBeInTheDocument();

    await user.click(card);

    expect(within(preview).getByText("2 / 5 人")).toBeInTheDocument();
    expect(within(preview).getByText(firstGuitarist.name)).toBeInTheDocument();
    expect(within(passiveStrip).getByText("排练演奏 +2")).toBeInTheDocument();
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
      screen.queryByRole("region", { name: "已选阵容与天赋构筑预览" }),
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
