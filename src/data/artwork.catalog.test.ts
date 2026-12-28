import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALBUM_COVERS,
  ANNUAL_AWARDS_ARTWORK,
  ENDING_ARTWORK,
  ERA_ARTWORK,
  EVENT_POOL_ARTWORK,
  GENRE_ARTWORK,
  LEGACY_PORTRAITS,
  OPENING_ARTWORK,
  SPECIAL_EVENT_IDS,
  VENUE_ARTWORK,
  portraitArtwork,
  resolveEndingArtwork,
  resolveEraArtwork,
  resolveEventArtwork,
  type ArtworkResource,
} from "./artwork";
import { PLAYER_AVATARS } from "./avatars";
import { CANDIDATES } from "./candidates";
import { MUSIC_ERA_IDS } from "./eras";
import { EVENTS } from "./events";
import { resolvePublicPath } from "../config/runtime";

const root = process.cwd();

function localPath(src: string): string {
  const relativePath = src.startsWith(import.meta.env.BASE_URL)
    ? src.slice(import.meta.env.BASE_URL.length)
    : src.replace(/^\//u, "");

  return join(root, "public", relativePath);
}

function expectWebp(resource: ArtworkResource, variants: readonly number[] = []) {
  const expectedAssetPrefix = `${import.meta.env.BASE_URL}assets/`;
  expect(resource.src.startsWith(expectedAssetPrefix), resource.src).toBe(true);

  const variantSources = variants.map((width) =>
    resource.src.replace(/\.webp$/u, `-${width}.webp`),
  );
  const sources = [
    resource.src,
    ...variantSources,
  ];
  if (variants.length > 0) {
    const declaredSources = resource.srcSet
      ?.split(",")
      .map((entry) => entry.trim().split(/\s+/u)[0]);
    expect(declaredSources, `${resource.src} srcSet`).toEqual([
      ...variantSources,
      resource.src,
    ]);
    expect(resource.sizes, `${resource.src} sizes`).toBeTruthy();
  }
  for (const src of sources) {
    const path = localPath(src);
    expect(statSync(path).size, src).toBeGreaterThan(1_500);
    const header = readFileSync(path).subarray(0, 12);
    expect(header.subarray(0, 4).toString("ascii"), src).toBe("RIFF");
    expect(header.subarray(8, 12).toString("ascii"), src).toBe("WEBP");
  }
}

describe("production artwork catalog", () => {
  it("ships all 18 formal portraits plus four legacy-save portraits", () => {
    const formal = [
      ...PLAYER_AVATARS.map((avatar) => avatar.portrait),
      ...CANDIDATES.map((candidate) => candidate.portrait),
    ];
    expect(formal).toHaveLength(18);
    expect(new Set(formal.map((portrait) => portrait.futureAssetPath)).size).toBe(
      18,
    );
    for (const portrait of formal) {
      expect(portrait.available).toBe(true);
      expectWebp(portraitArtwork(portrait), [256, 512]);
    }

    const legacy = Object.values(LEGACY_PORTRAITS);
    expect(legacy).toHaveLength(4);
    for (const portrait of legacy) expectWebp(portrait, [256, 512]);
  });

  it("ships all Indie Rock album covers, genre artwork, and opening illustrations", () => {
    const covers = Object.values(ALBUM_COVERS);
    expect(covers).toHaveLength(3);
    expect(new Set(covers.map((cover) => cover.src)).size).toBe(3);
    for (const cover of covers) expectWebp(cover, [256, 512]);

    expect(Object.values(GENRE_ARTWORK)).toHaveLength(1);
    for (const artwork of Object.values(GENRE_ARTWORK)) {
      expectWebp(artwork, [512]);
    }
    expect(Object.values(OPENING_ARTWORK)).toHaveLength(2);
    for (const artwork of Object.values(OPENING_ARTWORK)) {
      expectWebp(artwork, [512]);
    }
  });

  it("maps all 92+ Indie Rock events and gives every priority story its own scene", () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(92);
    expect(Object.values(EVENT_POOL_ARTWORK)).toHaveLength(8);
    expect(SPECIAL_EVENT_IDS.size).toBe(22);

    const mapped = EVENTS.map((event) => ({
      event,
      artwork: resolveEventArtwork(event),
    }));
    expect(mapped.every(({ artwork }) => artwork.src.endsWith(".webp"))).toBe(
      true,
    );
    for (const artwork of Object.values(EVENT_POOL_ARTWORK)) {
      expectWebp(artwork, [512]);
    }
    for (const { event, artwork } of mapped) {
      if (SPECIAL_EVENT_IDS.has(event.id)) {
        expect(artwork.src).toBe(
          resolvePublicPath(`/assets/events/special/${event.id}.webp`),
        );
        expectWebp(artwork, [512]);
      }
    }
  });

  it("ships all five venue levels and nine ending posters", () => {
    expect(Object.values(VENUE_ARTWORK)).toHaveLength(5);
    for (const artwork of Object.values(VENUE_ARTWORK)) {
      expectWebp(artwork, [512]);
    }

    const endingTitles = Object.keys(ENDING_ARTWORK);
    expect(endingTitles).toHaveLength(9);
    const endings = endingTitles.map(resolveEndingArtwork);
    expect(new Set(endings.map((artwork) => artwork.src)).size).toBe(9);
    for (const artwork of endings) expectWebp(artwork, [512]);
  });

  it("ships all four v3.0 era banners and the annual awards night illustration", () => {
    const eraResources = MUSIC_ERA_IDS.map((eraId) => resolveEraArtwork(eraId));
    expect(Object.keys(ERA_ARTWORK)).toHaveLength(4);
    expect(new Set(eraResources.map((artwork) => artwork.src)).size).toBe(4);
    for (const artwork of eraResources) {
      expect(artwork.width).toBe(1536);
      expect(artwork.height).toBe(1024);
      expectWebp(artwork, [512]);
    }

    expect(ANNUAL_AWARDS_ARTWORK.width).toBe(1536);
    expect(ANNUAL_AWARDS_ARTWORK.height).toBe(1024);
    expectWebp(ANNUAL_AWARDS_ARTWORK, [512]);
  });
});
