import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALBUM_COVERS,
  ALBUM_COVER_VARIANTS,
  ANNUAL_AWARDS_ARTWORK,
  ENDING_ARTWORK,
  EQUIPMENT_ARTWORK,
  ERA_ARTWORK,
  EVENT_POOL_ARTWORK,
  GENRE_ARTWORK,
  LEGACY_PORTRAITS,
  LIVE_MOMENT_ARTWORK,
  OG_HERO_ARTWORK,
  OPENING_ARTWORK,
  SPECIAL_EVENT_IDS,
  SPECIFIC_VENUE_ARTWORK,
  STAGE_PORTRAITS,
  SURPRISE_ARTWORK,
  VENUE_ARTWORK,
  portraitArtwork,
  resolveAlbumCover,
  resolveEndingArtwork,
  resolveEquipmentArtwork,
  resolveEraArtwork,
  resolveEventArtwork,
  resolveLiveMomentArtwork,
  resolveStagePortraitArtwork,
  resolveSurpriseArtwork,
  resolveVenueArtwork,
  type ArtworkResource,
} from "./index";
import { PLAYER_AVATARS } from "./avatars";
import { CANDIDATES } from "./candidates";
import { EQUIPMENT_CATALOG } from "./career";
import { MUSIC_ERA_IDS } from "./eras";
import { EVENTS } from "./events";
import { LIVE_SHOW_MOMENTS } from "./liveMoments";
import { SURPRISE_ACTIONS } from "./surpriseActions";
import { LEVEL_ONE_VENUES } from "./venues";
import { resolvePublicPath } from "../config/runtime";

const root = process.cwd();

function localPath(src: string): string {
  const relativePath = src.startsWith(import.meta.env.BASE_URL)
    ? src.slice(import.meta.env.BASE_URL.length)
    : src.replace(/^\//u, "");

  return join(root, "public", relativePath);
}

function collectDiskImages(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectDiskImages(full));
    } else if (entry.name.endsWith(".webp") || entry.name.endsWith(".png")) {
      results.push(relative(join(root, "public"), full).replaceAll("\\", "/"));
    }
  }
  return results;
}

function webpDimensions(buf: Buffer): { width: number; height: number } {
  const chunk = buf.subarray(12, 16).toString("ascii");
  if (chunk === "VP8X") {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height };
  }
  if (chunk === "VP8 ") {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height };
  }
  throw new Error(`Unsupported WebP chunk: ${chunk}`);
}

function expectWebp(
  resource: ArtworkResource,
  variants: readonly number[] = [],
  trackedFiles?: Set<string>,
) {
  const expectedAssetPrefix = `${import.meta.env.BASE_URL}assets/`;
  expect(resource.src.startsWith(expectedAssetPrefix), resource.src).toBe(true);

  const variantSources = variants.map((width) =>
    resource.src.replace(/\.webp$/u, `-${width}.webp`),
  );
  const sources = [resource.src, ...variantSources];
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
  for (const [index, src] of sources.entries()) {
    const path = localPath(src);
    expect(statSync(path).size, src).toBeGreaterThan(1_500);
    const buf = readFileSync(path);
    expect(buf.subarray(0, 4).toString("ascii"), src).toBe("RIFF");
    expect(buf.subarray(8, 12).toString("ascii"), src).toBe("WEBP");
    const dims = webpDimensions(buf);
    if (index === 0) {
      expect(dims.width, `${src} width`).toBe(resource.width);
      expect(dims.height, `${src} height`).toBe(resource.height);
    } else {
      expect(dims.width, `${src} variant width`).toBe(variants[index - 1]);
    }
    trackedFiles?.add(relative(join(root, "public"), path).replaceAll("\\", "/"));
  }
}

describe("production artwork catalog", () => {
  it("ships all 18 formal portraits, 18 stage spotlight portraits, and four legacy-save portraits", () => {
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

    const expectedStageIds = [
      ...PLAYER_AVATARS.map((avatar) => avatar.id),
      ...CANDIDATES.map((candidate) => candidate.id),
    ];
    expect(Object.keys(STAGE_PORTRAITS)).toHaveLength(18);
    expect(new Set(Object.keys(STAGE_PORTRAITS))).toEqual(
      new Set(expectedStageIds),
    );
    for (const id of expectedStageIds) {
      const stageArtwork = resolveStagePortraitArtwork(id);
      expect(stageArtwork, id).toBeDefined();
      expect(stageArtwork!.width).toBe(1024);
      expect(stageArtwork!.height).toBe(1024);
      expect(stageArtwork!.focalPoint).toBe("50% 36%");
      expect(stageArtwork!.src).toBe(
        resolvePublicPath(`/assets/portraits/stage/${id}-stage.webp`),
      );
      expectWebp(stageArtwork!, [256, 512]);
      expect(resolveStagePortraitArtwork(`${id}-stage`)).toEqual(stageArtwork);
    }
    expect(resolveStagePortraitArtwork("gu-yanchuan", "96px")?.sizes).toBe(
      "96px",
    );
    expect(resolveStagePortraitArtwork("unknown-id")).toBeUndefined();

    const legacy = Object.values(LEGACY_PORTRAITS);
    expect(legacy).toHaveLength(4);
    for (const portrait of legacy) expectWebp(portrait, [256, 512]);
  });

  it("ships all 12 Indie Rock album covers, genre artwork, opening illustrations, and OG hero", () => {
    expect(ALBUM_COVER_VARIANTS).toHaveLength(12);
    const covers = Object.values(ALBUM_COVERS);
    expect(covers).toHaveLength(12);
    expect(new Set(covers.map((cover) => cover.src)).size).toBe(12);
    for (const { id, label } of ALBUM_COVER_VARIANTS) {
      expect(label.trim().length).toBeGreaterThanOrEqual(3);
      const cover = resolveAlbumCover(`indie-${id}`);
      expect(cover, id).toBeDefined();
      expect(cover!.width).toBe(1024);
      expect(cover!.height).toBe(1024);
      expect(resolveAlbumCover(id)).toEqual(cover);
      expect(resolveAlbumCover(`pop-${id}`)).toEqual(cover);
      expectWebp(cover!, [256, 512]);
    }
    expect(resolveAlbumCover("indie-nonexistent")).toBeUndefined();
    expect(resolveAlbumCover(null)).toBeUndefined();

    expect(Object.values(GENRE_ARTWORK)).toHaveLength(1);
    for (const artwork of Object.values(GENRE_ARTWORK)) {
      expectWebp(artwork, [512]);
    }
    expect(Object.values(OPENING_ARTWORK)).toHaveLength(2);
    for (const artwork of Object.values(OPENING_ARTWORK)) {
      expectWebp(artwork, [512]);
    }

    expect(OG_HERO_ARTWORK.src).toBe(resolvePublicPath("/og.png"));
    expect(OG_HERO_ARTWORK.width).toBe(1200);
    expect(OG_HERO_ARTWORK.height).toBe(630);
    const ogPath = localPath(OG_HERO_ARTWORK.src);
    expect(statSync(ogPath).size).toBeGreaterThan(10_000);
    const ogBuf = readFileSync(ogPath);
    expect(ogBuf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
      true,
    );
    expect(ogBuf.readUInt32BE(16)).toBe(1200);
    expect(ogBuf.readUInt32BE(20)).toBe(630);
  });

  it("maps all 92 Indie Rock events to dedicated scenes and keeps all 8 pool fallbacks valid", () => {
    expect(EVENTS).toHaveLength(92);
    expect(Object.values(EVENT_POOL_ARTWORK)).toHaveLength(8);
    expect(SPECIAL_EVENT_IDS.size).toBe(92);

    const eventIds = new Set(EVENTS.map((event) => event.id));
    for (const specialId of SPECIAL_EVENT_IDS) {
      expect(eventIds.has(specialId), `${specialId} missing from EVENTS`).toBe(
        true,
      );
    }

    for (const artwork of Object.values(EVENT_POOL_ARTWORK)) {
      expectWebp(artwork, [512]);
    }

    for (const event of EVENTS) {
      expect(SPECIAL_EVENT_IDS.has(event.id), event.id).toBe(true);
      const artwork = resolveEventArtwork(event);
      expect(artwork.src).toBe(
        resolvePublicPath(`/assets/events/special/${event.id}.webp`),
      );
      expect(artwork.width).toBe(1536);
      expect(artwork.height).toBe(864);
      expectWebp(artwork, [512]);
    }

    const fallbackPoolArtwork = resolveEventArtwork({
      id: "unmapped-custom-event",
      pool: "member",
      title: "自定义事件",
    });
    expect(fallbackPoolArtwork).toBe(EVENT_POOL_ARTWORK.member);
  });

  it("ships all 12 equipment still-lifes matching EQUIPMENT_CATALOG", () => {
    expect(Object.keys(EQUIPMENT_ARTWORK)).toHaveLength(12);
    expect(new Set(Object.keys(EQUIPMENT_ARTWORK))).toEqual(
      new Set(EQUIPMENT_CATALOG.map((item) => item.id)),
    );

    for (const item of EQUIPMENT_CATALOG) {
      const byId = resolveEquipmentArtwork(item.id);
      const bySlotTier = resolveEquipmentArtwork(item.slot, item.tier);
      expect(byId).toBe(bySlotTier);
      expect(byId.src).toBe(
        resolvePublicPath(`/assets/equipment/${item.id}.webp`),
      );
      expect(byId.width).toBe(1024);
      expect(byId.height).toBe(1024);
      expectWebp(byId, [256, 512]);
    }

    expect(resolveEquipmentArtwork("unknown-gear")).toBeUndefined();
    expect(resolveEquipmentArtwork(null)).toBeUndefined();
  });

  it("ships all five venue levels, all three specific level-1 venues, and nine ending posters", () => {
    expect(Object.values(VENUE_ARTWORK)).toHaveLength(5);
    for (const artwork of Object.values(VENUE_ARTWORK)) {
      expectWebp(artwork, [512]);
    }

    expect(Object.keys(SPECIFIC_VENUE_ARTWORK)).toHaveLength(3);
    expect(new Set(Object.keys(SPECIFIC_VENUE_ARTWORK))).toEqual(
      new Set(LEVEL_ONE_VENUES.map((venue) => venue.id)),
    );
    for (const venue of LEVEL_ONE_VENUES) {
      const artwork = resolveVenueArtwork(venue.id, venue.level);
      expect(artwork.src).toBe(
        resolvePublicPath(`/assets/venues/level-1-${venue.id}.webp`),
      );
      expect(artwork.width).toBe(1536);
      expect(artwork.height).toBe(960);
      expectWebp(artwork, [512]);
    }

    expect(resolveVenueArtwork("venue-level-3")).toBe(VENUE_ARTWORK[3]);
    expect(resolveVenueArtwork("unknown-venue", 4)).toBe(VENUE_ARTWORK[4]);
    expect(resolveVenueArtwork(undefined, 2)).toBe(VENUE_ARTWORK[2]);
    expect(resolveVenueArtwork(5)).toBe(VENUE_ARTWORK[5]);

    const endingTitles = Object.keys(ENDING_ARTWORK);
    expect(endingTitles).toHaveLength(9);
    const endings = endingTitles.map(resolveEndingArtwork);
    expect(new Set(endings.map((artwork) => artwork.src)).size).toBe(9);
    for (const artwork of endings) expectWebp(artwork, [512]);
  });

  it("ships all 6 live show moments and 10 surprise action flyers with exact catalog ID matches", () => {
    const liveMomentIds = new Set(LIVE_SHOW_MOMENTS.map((moment) => moment.id));
    expect(Object.keys(LIVE_MOMENT_ARTWORK)).toHaveLength(6);
    for (const [id, artwork] of Object.entries(LIVE_MOMENT_ARTWORK)) {
      expect(liveMomentIds.has(id), `${id} missing from LIVE_SHOW_MOMENTS`).toBe(
        true,
      );
      expect(resolveLiveMomentArtwork(id)).toBe(artwork);
      expect(artwork.src).toBe(resolvePublicPath(`/assets/live/${id}.webp`));
      expect(artwork.width).toBe(1536);
      expect(artwork.height).toBe(864);
      expectWebp(artwork, [512]);
    }
    expect(resolveLiveMomentArtwork("feedback-howl")).toBeUndefined();
    expect(resolveLiveMomentArtwork(null)).toBeUndefined();

    const surpriseIds = new Set(SURPRISE_ACTIONS.map((action) => action.id));
    expect(Object.keys(SURPRISE_ARTWORK)).toHaveLength(10);
    for (const [id, artwork] of Object.entries(SURPRISE_ARTWORK)) {
      expect(surpriseIds.has(id), `${id} missing from SURPRISE_ACTIONS`).toBe(
        true,
      );
      expect(resolveSurpriseArtwork(id)).toBe(artwork);
      expect(artwork.src).toBe(
        resolvePublicPath(`/assets/surprises/${id}.webp`),
      );
      expect(artwork.width).toBe(1536);
      expect(artwork.height).toBe(1024);
      expectWebp(artwork, [512]);
    }
    expect(resolveSurpriseArtwork("wedding-interlude")).toBeUndefined();
    expect(resolveSurpriseArtwork(undefined)).toBeUndefined();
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

  it("accounts for 100% of image assets on disk under public/ with zero orphans", () => {
    const trackedFiles = new Set<string>();

    for (const avatar of PLAYER_AVATARS) {
      expectWebp(portraitArtwork(avatar.portrait), [256, 512], trackedFiles);
    }
    for (const candidate of CANDIDATES) {
      expectWebp(portraitArtwork(candidate.portrait), [256, 512], trackedFiles);
    }
    for (const portrait of Object.values(STAGE_PORTRAITS)) {
      expectWebp(portrait, [256, 512], trackedFiles);
    }
    for (const portrait of Object.values(LEGACY_PORTRAITS)) {
      expectWebp(portrait, [256, 512], trackedFiles);
    }
    for (const cover of Object.values(ALBUM_COVERS)) {
      expectWebp(cover, [256, 512], trackedFiles);
    }
    for (const equipment of Object.values(EQUIPMENT_ARTWORK)) {
      expectWebp(equipment, [256, 512], trackedFiles);
    }
    for (const genre of Object.values(GENRE_ARTWORK)) {
      expectWebp(genre, [512], trackedFiles);
    }
    for (const opening of Object.values(OPENING_ARTWORK)) {
      expectWebp(opening, [512], trackedFiles);
    }
    for (const era of Object.values(ERA_ARTWORK)) {
      expectWebp(era, [512], trackedFiles);
    }
    expectWebp(ANNUAL_AWARDS_ARTWORK, [512], trackedFiles);
    for (const pool of Object.values(EVENT_POOL_ARTWORK)) {
      expectWebp(pool, [512], trackedFiles);
    }
    for (const event of EVENTS) {
      expectWebp(resolveEventArtwork(event), [512], trackedFiles);
    }
    for (const venue of Object.values(VENUE_ARTWORK)) {
      expectWebp(venue, [512], trackedFiles);
    }
    for (const venue of Object.values(SPECIFIC_VENUE_ARTWORK)) {
      expectWebp(venue, [512], trackedFiles);
    }
    for (const title of Object.keys(ENDING_ARTWORK)) {
      expectWebp(resolveEndingArtwork(title), [512], trackedFiles);
    }
    for (const live of Object.values(LIVE_MOMENT_ARTWORK)) {
      expectWebp(live, [512], trackedFiles);
    }
    for (const surprise of Object.values(SURPRISE_ARTWORK)) {
      expectWebp(surprise, [512], trackedFiles);
    }
    trackedFiles.add("og.png");

    const diskImages = collectDiskImages(join(root, "public")).sort();
    expect(trackedFiles.size).toBe(475);
    expect([...trackedFiles].sort()).toEqual(diskImages);
  });
});
