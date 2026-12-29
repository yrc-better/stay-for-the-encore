import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ALBUM_COVER_VARIANTS, resolveAlbumCover } from "../../data/artwork";
import { AttributeMeter } from "./AttributeMeter";
import { ArtworkImage } from "./ArtworkImage";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import {
  PROCEDURAL_ALBUM_COVER_TEMPLATES,
  ProceduralAlbumCover,
  formatAlbumCoverId,
  formatIllustratedAlbumCoverId,
  formatProceduralOnlyCoverId,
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
    expect(nextCover).toHaveAttribute("data-genre", "indie");
    expect(
      container.querySelector(".bb-vinyl-cover__disc"),
    ).not.toBeInTheDocument();
  });

  it("deterministically maps legacy, bare, and genre-prefixed cover IDs across all 6 templates", () => {
    expect(PROCEDURAL_ALBUM_COVER_TEMPLATES).toHaveLength(6);
    expect(formatAlbumCoverId("indie", "monolith")).toBe("indie-monolith");

    // Legacy genre-prefixed cover IDs preserve template and normalize to indie
    expect(resolveProceduralAlbumCover("pop-stage-light")).toMatchObject({
      genre: "indie",
      template: "stage-light",
    });
    expect(resolveProceduralAlbumCover("punk-night-route")).toMatchObject({
      genre: "indie",
      template: "night-route",
    });

    // Explicit indie genre preserves template
    expect(
      resolveProceduralAlbumCover("pop-tape-collage", "indie"),
    ).toMatchObject({
      genre: "indie",
      template: "tape-collage",
    });

    // Bare template IDs
    expect(resolveProceduralAlbumCover("vinyl-ring", "indie")).toMatchObject({
      genre: "indie",
      template: "vinyl-ring",
    });

    // Legacy & simulation cover IDs map deterministically
    const legacyA = resolveProceduralAlbumCover("legacy-cover", "indie");
    const legacyB = resolveProceduralAlbumCover("legacy-cover", "indie");
    expect(legacyA).toEqual(legacyB);
    expect(legacyA.genre).toBe("indie");

    const nullFallbackA = resolveProceduralAlbumCover(
      null,
      "indie",
      "同题专辑|乐队",
    );
    const nullFallbackB = resolveProceduralAlbumCover(
      null,
      "indie",
      "同题专辑|乐队",
    );
    expect(nullFallbackA).toEqual(nullFallbackB);

    // Render all 6 templates cleanly with unique SVG defs IDs
    const { container } = render(
      <div>
        {PROCEDURAL_ALBUM_COVER_TEMPLATES.map((tpl, idx) => (
          <ProceduralAlbumCover
            key={tpl.id}
            title={`测试专辑 ${idx + 1}`}
            bandName="测试乐队"
            genre="indie"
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

  it("renders all 12 illustrated indie album covers with typography scrim and falls back to procedural SVG on image error", () => {
    expect(ALBUM_COVER_VARIANTS).toHaveLength(12);

    const { container } = render(
      <div>
        {ALBUM_COVER_VARIANTS.map((variant, idx) => (
          <ProceduralAlbumCover
            key={variant.id}
            title={`手绘专辑 ${idx + 1}`}
            bandName="潮汐背面"
            genre="indie"
            coverId={formatIllustratedAlbumCoverId("indie", variant.id)}
            releaseLabel={`Y01 · LP${String(idx + 1).padStart(2, "0")}`}
          />
        ))}
      </div>,
    );

    const covers = container.querySelectorAll(".bb-vinyl-cover");
    expect(covers).toHaveLength(12);
    for (const [idx, variant] of ALBUM_COVER_VARIANTS.entries()) {
      const coverEl = covers[idx];
      expect(coverEl).toHaveAttribute("data-cover-mode", "illustrated");
      expect(coverEl).toHaveAttribute("data-cover-variant", variant.id);
      const photo = coverEl.querySelector("img.bb-vinyl-cover__photo");
      const expectedArtwork = resolveAlbumCover(`indie-${variant.id}`);
      expect(photo).toHaveAttribute("src", expectedArtwork?.src);
    }

    // Trigger image error on the first illustrated cover -> graceful procedural fallback
    const firstCover = covers[0];
    const firstPhoto = firstCover.querySelector("img.bb-vinyl-cover__photo")!;
    fireEvent.error(firstPhoto);
    expect(firstCover).toHaveAttribute("data-cover-mode", "procedural");
    expect(
      firstCover.querySelector("img.bb-vinyl-cover__photo"),
    ).not.toBeInTheDocument();

    // Procedural-only and legacy non-illustrated cover IDs stay procedural
    const { container: proceduralContainer } = render(
      <div>
        <ProceduralAlbumCover
          title="几何测试"
          bandName="潮汐背面"
          genre="indie"
          coverId={formatProceduralOnlyCoverId("indie", "stage-light")}
        />
        <ProceduralAlbumCover
          title="复古测试"
          bandName="潮汐背面"
          genre="indie"
          coverId="indie-halftone"
        />
        <ProceduralAlbumCover
          title="胶带测试"
          bandName="潮汐背面"
          genre="indie"
          coverId="indie-tape"
        />
      </div>,
    );

    const proceduralCovers =
      proceduralContainer.querySelectorAll(".bb-vinyl-cover");
    expect(proceduralCovers).toHaveLength(3);
    for (const el of proceduralCovers) {
      expect(el).toHaveAttribute("data-cover-mode", "procedural");
      expect(
        el.querySelector("img.bb-vinyl-cover__photo"),
      ).not.toBeInTheDocument();
    }
  });
});
