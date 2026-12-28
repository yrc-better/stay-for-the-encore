import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES_BY_ROLE } from "../../data/candidates";
import { NAME_SUGGESTIONS } from "../../data/nameSuggestions";
import { OpeningFlow } from "./OpeningFlow";

describe("OpeningFlow (3-step Indie Rock flow)", () => {
  it("renders Step 1 (毕业之夜) with graduation illustration, indie story copy, 6 avatars, and validates protagonist name", async () => {
    const user = userEvent.setup();
    render(<OpeningFlow onComplete={vi.fn()} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "毕业之夜" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "没有资源，没有背景，只有一间排练室和几首没人听过的歌。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /大学教学楼天台/ }),
    ).toBeInTheDocument();

    // 3-step progress indicator only (no genre step)
    const progressNav = screen.getByRole("navigation", { name: "开局进度" });
    expect(within(progressNav).getByText("1 / 3")).toBeInTheDocument();
    expect(within(progressNav).getByText("毕业之夜")).toBeInTheDocument();
    expect(within(progressNav).getByText("拉起五人阵容")).toBeInTheDocument();
    expect(within(progressNav).getByText("取队名，开排")).toBeInTheDocument();
    expect(within(progressNav).queryByText(/风格/)).not.toBeInTheDocument();

    // All 6 player avatars are shown
    for (const avatar of PLAYER_AVATARS) {
      expect(
        screen.getByRole("button", { name: new RegExp(avatar.label) }),
      ).toBeInTheDocument();
    }

    // Empty name validation
    await user.click(screen.getByRole("button", { name: "下一步" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "请先写下主角的名字。",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "毕业之夜" }),
    ).toBeInTheDocument();
  });

  it("validates protagonist name length <= 16 when restored via initialState", async () => {
    const user = userEvent.setup();
    render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "identity",
          protagonistName: "这是一个超过十六个字符的非常非常长的主角名字",
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "下一步" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "主角姓名最多 16 个字符。",
    );
  });

  it("completes the full 3-step Indie Rock flow and always submits genre: 'indie'", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<OpeningFlow onComplete={onComplete} />);

    // Step 1: identity
    await user.type(screen.getByLabelText("你的名字"), "林遥");
    await user.click(screen.getByRole("button", { name: /青灰长发/ }));
    await user.click(screen.getByRole("button", { name: "下一步" }));

    // Step 2: lineup (single tabbed recruitment workspace — no genre step in between!)
    expect(
      screen.getByRole("heading", { level: 1, name: "拉起五人阵容" }),
    ).toBeInTheDocument();

    // Select Lead Guitar -> jump via 下一个空位 -> Bass -> Drums -> Keyboard
    await user.click(screen.getByRole("button", { name: /顾言川/ }));
    await user.click(screen.getByRole("button", { name: /下一个空位：贝斯/ }));

    await user.click(screen.getByRole("button", { name: /许知遥/ }));
    await user.click(screen.getByRole("button", { name: /下一个空位：鼓手/ }));

    await user.click(screen.getByRole("button", { name: /魏行之/ }));
    await user.click(screen.getByRole("button", { name: /下一个空位：键盘/ }));

    await user.click(screen.getByRole("button", { name: /陈星遥/ }));
    expect(screen.getByText("全员已就位")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "下一步" }));

    // Step 3: launch
    expect(
      screen.getByRole("heading", { level: 1, name: "取队名，开排" }),
    ).toBeInTheDocument();

    // Pick an indie suggestion
    const firstSuggestion = NAME_SUGGESTIONS.indie.bandNames[0];
    await user.click(screen.getByRole("button", { name: firstSuggestion }));
    expect(screen.getByLabelText("乐队名称")).toHaveValue(firstSuggestion);

    // Preview card renders firstRehearsal art, band name, 5 portraits, and traits
    const previewCard = screen.getByLabelText("五人阵容与排练室预览");
    expect(within(previewCard).getByText(firstSuggestion)).toBeInTheDocument();
    expect(
      within(previewCard).getByRole("img", { name: /温暖钨丝灯照亮的排练室/ }),
    ).toBeInTheDocument();
    const roster = within(previewCard).getByLabelText("乐队五人合影");
    for (const memberName of ["林遥", "顾言川", "许知遥", "魏行之", "陈星遥"]) {
      expect(within(roster).getByText(memberName)).toBeInTheDocument();
    }
    expect(within(previewCard).getByText(/铁壁合奏/)).toBeInTheDocument();
    expect(within(previewCard).getByText(/老友压舱/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "推开排练室的门" }));

    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        bandName: firstSuggestion,
        genre: "indie",
        protagonist: {
          name: "林遥",
          avatarId: "player-seafoam",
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

  it("supports tabbed role switching, expandable candidate dossier (<details>), and live lineup/chemistry/passives summary", async () => {
    const user = userEvent.setup();
    render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "lineup",
          protagonistName: "林遥",
          protagonistAvatarId: "player-midnight",
        }}
      />,
    );

    const preview = screen.getByRole("region", {
      name: "已选阵容与天赋构筑预览",
    });
    expect(within(preview).getByText("1 / 5 人")).toBeInTheDocument();
    expect(within(preview).getByText("林遥")).toBeInTheDocument();

    // Protagonist baseline talent passives shown in compact summary
    const passiveSummary = within(preview).getByLabelText("已叠加团队天赋被动");
    expect(passiveSummary).toHaveTextContent("安可 +6%");
    expect(passiveSummary).toHaveTextContent("聚餐羁绊 +1");

    // Candidate card shows clean scannable info with collapsed dossier by default
    const firstGuitarist = CANDIDATES_BY_ROLE.leadGuitar[0]; // 顾言川
    const cardArticle = screen.getByRole("article", {
      name: `${firstGuitarist.name}候选档案`,
    });
    const selectButton = within(cardArticle).getByRole("button", {
      name: new RegExp(firstGuitarist.name),
    });
    expect(within(selectButton).getByText("双琴校准")).toBeInTheDocument();
    expect(
      within(selectButton).getByText(
        "让顾言川主创能抬高评分下限，跟他排练还能多涨演奏。",
      ),
    ).toBeInTheDocument();

    // Expandable <details> starts closed and does NOT select candidate when toggled
    const detailsEl = cardArticle.querySelector("details");
    expect(detailsEl).not.toBeNull();
    expect(detailsEl?.open).toBe(false);

    await user.click(within(cardArticle).getByText("展开档案"));
    expect(detailsEl?.open).toBe(true);
    expect(selectButton).toHaveAttribute("aria-pressed", "false");
    expect(within(cardArticle).getByText("主创保底 +1.1分")).toBeInTheDocument();
    expect(within(cardArticle).getByText("排练演奏 +2")).toBeInTheDocument();
    expect(
      within(cardArticle).getByText(/精力低于三十还在抠泛音/),
    ).toBeInTheDocument();
    expect(
      within(cardArticle).getByText(firstGuitarist.biography),
    ).toBeInTheDocument();

    // Select 顾言川 -> updates lineup strip and passives
    await user.click(selectButton);
    expect(selectButton).toHaveAttribute("aria-pressed", "true");
    expect(within(preview).getByText("2 / 5 人")).toBeInTheDocument();
    expect(passiveSummary).toHaveTextContent("排练演奏 +2");

    // Switch directly to Drums tab and pick 魏行之 -> unlocks 铁壁合奏 chemistry
    const drumsTab = within(preview).getByRole("tab", { name: /鼓手/ });
    await user.click(drumsTab);
    expect(drumsTab).toHaveAttribute("aria-selected", "true");

    const chemistrySummary = within(preview).getByLabelText("乐队化学反应预览");
    expect(within(chemistrySummary).queryByText("铁壁合奏")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /魏行之/ }));
    expect(within(chemistrySummary).getByText("铁壁合奏")).toBeInTheDocument();
    expect(chemistrySummary).toHaveTextContent("编曲演奏 +3");
  });

  it("blocks advancing from Step 2 when roles are missing and lists missing roles clearly", async () => {
    const user = userEvent.setup();
    render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "lineup",
          protagonistName: "林遥",
          selectedMemberIds: {
            leadGuitar: "gu-yanchuan",
            drums: "wei-xingzhi",
          },
        }}
      />,
    );

    // Because leadGuitar is filled, initial activeRole defaults to first empty slot (bass)
    expect(screen.getByRole("tab", { name: /贝斯/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "下一步" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "还需要邀请：贝斯、键盘。",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "拉起五人阵容" }),
    ).toBeInTheDocument();
  });

  it("supports random Indie Rock name shuffling (换一个), band name validation, and going back across steps", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(
      <OpeningFlow
        onComplete={onComplete}
        initialState={{
          step: "launch",
          protagonistName: "林遥",
          protagonistAvatarId: "player-midnight",
          selectedMemberIds: {
            leadGuitar: "gu-yanchuan",
            bass: "xu-zhiyao",
            drums: "wei-xingzhi",
            keyboard: "chen-xingyao",
          },
        }}
      />,
    );

    // Empty band name validation
    await user.click(screen.getByRole("button", { name: "推开排练室的门" }));
    expect(screen.getByRole("alert")).toHaveTextContent("请给乐队取一个名字。");
    expect(onComplete).not.toHaveBeenCalled();

    // All Indie Rock suggestions are clickable
    for (const suggestion of NAME_SUGGESTIONS.indie.bandNames) {
      expect(
        screen.getByRole("button", { name: suggestion }),
      ).toBeInTheDocument();
    }

    // Clicking "换一个" always picks a valid indie band name and changes it on repeat clicks
    const bandInput = screen.getByLabelText("乐队名称") as HTMLInputElement;
    await user.click(screen.getByRole("button", { name: "换一个" }));
    const firstPicked = bandInput.value;
    expect(NAME_SUGGESTIONS.indie.bandNames).toContain(firstPicked);

    await user.click(screen.getByRole("button", { name: "换一个" }));
    const secondPicked = bandInput.value;
    expect(NAME_SUGGESTIONS.indie.bandNames).toContain(secondPicked);
    expect(secondPicked).not.toBe(firstPicked);

    // Going back to lineup and then identity preserves all state
    await user.click(screen.getByRole("button", { name: "返回" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "拉起五人阵容" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "返回" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "毕业之夜" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("你的名字")).toHaveValue("林遥");
  });

  it("validates band name length <= 24, supports keyboard navigation on role tabs, completed step jump, and onCancel", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    const { unmount } = render(
      <OpeningFlow onComplete={vi.fn()} onCancel={onCancel} />,
    );
    await user.click(screen.getByRole("button", { name: "返回首页" }));
    expect(onCancel).toHaveBeenCalledOnce();
    unmount();

    // Step 2 keyboard navigation + auto-focusing missing role on validation failure
    const { unmount: unmountLineup } = render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "lineup",
          protagonistName: "林遥",
          activeRole: "keyboard",
          selectedMemberIds: {
            leadGuitar: "gu-yanchuan",
            drums: "wei-xingzhi",
            keyboard: "chen-xingyao",
          },
        }}
      />,
    );

    const keyboardTab = screen.getByRole("tab", { name: /键盘/ });
    expect(keyboardTab).toHaveAttribute("aria-selected", "true");

    keyboardTab.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /主音吉他/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: /键盘/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // Clicking 下一步 while keyboard is filled but bass is empty jumps to bass & shows error
    await user.click(screen.getByRole("button", { name: "下一步" }));
    expect(screen.getByRole("alert")).toHaveTextContent("还需要邀请：贝斯。");
    expect(screen.getByRole("tab", { name: /贝斯/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    unmountLineup();

    // Step 3 band name > 24 chars & clicking completed step pill in progress nav
    render(
      <OpeningFlow
        onComplete={vi.fn()}
        initialState={{
          step: "launch",
          protagonistName: "林遥",
          bandName: "这是一个超过二十四个字符的超级超级超级长乐队名称测试",
          selectedMemberIds: {
            leadGuitar: "gu-yanchuan",
            bass: "xu-zhiyao",
            drums: "wei-xingzhi",
            keyboard: "chen-xingyao",
          },
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "推开排练室的门" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "乐队名称最多 24 个字符。",
    );

    const progressNav = screen.getByRole("navigation", { name: "开局进度" });
    await user.click(within(progressNav).getByRole("button", { name: /毕业之夜/ }));
    expect(
      screen.getByRole("heading", { level: 1, name: "毕业之夜" }),
    ).toBeInTheDocument();
  });
});
