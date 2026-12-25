import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AttributeMeter } from "./AttributeMeter";
import { ArtworkImage } from "./ArtworkImage";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import {
  PROCEDURAL_ALBUM_COVER_TEMPLATES,
  ProceduralAlbumCover,
  formatAlbumCoverId,
  resolveProceduralAlbumCover,
} from "./ProceduralAlbumCover";
import { ProceduralAlbumCover as ExportedProceduralAlbumCover } from "..";
import { Tabs } from "./Tabs";

describe("UI foundation", () => {
  it("lazy-loads responsive artwork and falls back after a request error", () => {
    const { container } = render(
      <ArtworkImage
        artwork={{
          src: "/art.webp",
          srcSet: "/art-512.webp 512w, /art.webp 1536w",
          sizes: "90vw",
          alt: "排练室插图",
          width: 1536,
          height: 864,
          focalPoint: "60% 40%",
        }}
      />,
    );

    const wrapper = screen.getByRole("img", { name: "排练室插图" });
    const image = container.querySelector("img");
    expect(image).toHaveAttribute("loading", "lazy");
    expect(image).toHaveAttribute("decoding", "async");
    expect(image).toHaveAttribute(
      "srcset",
      "/art-512.webp 512w, /art.webp 1536w",
    );
    expect(image).toHaveStyle({ objectPosition: "60% 40%" });

    fireEvent.error(image!);
    expect(wrapper).toHaveTextContent("插图暂不可用");
  });

  it("exposes loading state on buttons", () => {
    render(<Button loading loadingLabel="保存中">保存</Button>);

    const button = screen.getByRole("button", { name: "保存中" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("clamps attribute values for assistive technology", () => {
    render(<AttributeMeter label="演奏力" value={128} />);

    expect(screen.getByRole("progressbar", { name: "演奏力" })).toHaveAttribute(
      "aria-valuenow",
      "100"
    );
  });

  it("supports arrow-key tab navigation", async () => {
    const user = userEvent.setup();
    render(
      <Tabs
        ariaLabel="工作区"
        items={[
          { id: "overview", label: "总览", content: "总览内容" },
          { id: "members", label: "成员", content: "成员内容" }
        ]}
      />
    );

    const overviewTab = screen.getByRole("tab", { name: "总览" });
    overviewTab.focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "成员" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("成员内容");
  });

  it("closes dialogs with Escape and restores the trigger focus", async () => {
    const user = userEvent.setup();

    function DialogFixture() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            打开规则
          </button>
          <Dialog open={open} onClose={() => setOpen(false)} title="游戏规则">
            规则内容
          </Dialog>
        </>
      );
    }

    render(<DialogFixture />);
    const trigger = screen.getByRole("button", { name: "打开规则" });
    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "游戏规则" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("renders procedural vinyl album covers with real metadata and optional vinyl sleeve", () => {
    expect(ExportedProceduralAlbumCover).toBe(ProceduralAlbumCover);

    const { container, rerender } = render(
      <ProceduralAlbumCover
        title="午夜排练室"
        bandName="晚风电台"
        genre="indie"
        coverId="indie-city-noise"
        releaseLabel="Y03 · LP01"
        showVinylSleeve
      />,
    );

    const cover = screen.getByRole("img", {
      name: "晚风电台 专辑《午夜排练室》封面",
    });
    expect(cover).toHaveAttribute("data-template", "city-noise");
    expect(cover).toHaveAttribute("data-genre", "indie");
    expect(cover).toHaveAttribute("data-vinyl-sleeve", "true");
    expect(cover).toHaveTextContent("午夜排练室");
    expect(cover).toHaveTextContent("晚风电台");
    expect(cover).toHaveTextContent("Y03 · LP01");
    expect(container.querySelector(".bb-vinyl-cover__disc")).toBeInTheDocument();

    rerender(
      <ProceduralAlbumCover
        title="写给二十岁的最后一首安可曲"
        bandName="失真电报"
        coverId="pop-stage-light"
        showVinylSleeve={false}
      />,
    );

    const nextCover = screen.getByRole("img", {
      name: "失真电报 专辑《写给二十岁的最后一首安可曲》封面",
    });
    expect(nextCover).toHaveAttribute("data-template", "stage-light");
    expect(nextCover).toHaveAttribute("data-genre", "pop");
    expect(
      container.querySelector(".bb-vinyl-cover__disc"),
    ).not.toBeInTheDocument();
  });

  it("deterministically maps legacy, bare, and genre-prefixed cover IDs across all 6 templates", () => {
    expect(PROCEDURAL_ALBUM_COVER_TEMPLATES).toHaveLength(6);
    expect(formatAlbumCoverId("metal", "monolith")).toBe("metal-monolith");

    // Existing genre-prefixed cover IDs
    expect(resolveProceduralAlbumCover("pop-stage-light")).toMatchObject({
      genre: "pop",
      template: "stage-light",
    });
    expect(resolveProceduralAlbumCover("punk-night-route")).toMatchObject({
      genre: "punk",
      template: "night-route",
    });

    // Explicit genre overrides prefix palette while preserving template
    expect(
      resolveProceduralAlbumCover("pop-tape-collage", "metal"),
    ).toMatchObject({
      genre: "metal",
      template: "tape-collage",
    });

    // Bare template IDs
    expect(resolveProceduralAlbumCover("vinyl-ring", "indie")).toMatchObject({
      genre: "indie",
      template: "vinyl-ring",
    });

    // Legacy & simulation cover IDs map deterministically
    const legacyA = resolveProceduralAlbumCover("legacy-cover", "punk");
    const legacyB = resolveProceduralAlbumCover("legacy-cover", "punk");
    expect(legacyA).toEqual(legacyB);
    expect(legacyA.genre).toBe("punk");

    const nullFallbackA = resolveProceduralAlbumCover(null, "pop", "同题专辑|乐队");
    const nullFallbackB = resolveProceduralAlbumCover(null, "pop", "同题专辑|乐队");
    expect(nullFallbackA).toEqual(nullFallbackB);

    // Render all 6 templates × 4 genres cleanly with unique SVG defs IDs
    const genres = ["pop", "indie", "punk", "metal"] as const;
    const { container } = render(
      <div>
        {PROCEDURAL_ALBUM_COVER_TEMPLATES.map((tpl, idx) => (
          <ProceduralAlbumCover
            key={tpl.id}
            title={`测试专辑 ${idx + 1}`}
            bandName="测试乐队"
            genre={genres[idx % genres.length]}
            coverId={tpl.id}
            releaseLabel={`LP0${idx + 1}`}
          />
        ))}
      </div>,
    );

    const filters = Array.from(container.querySelectorAll("filter"));
    const filterIds = filters.map((el) => el.getAttribute("id"));
    expect(filterIds).toHaveLength(6);
    expect(new Set(filterIds).size).toBe(6);
  });
});
