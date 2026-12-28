import { describe, expect, it } from "vitest";
import { CANDIDATES } from "./candidates";
import { ERA_REALISM_EVENTS } from "./eraRealismEvents";
import {
  BAND_RANKS,
  BAND_RANK_LEVELS,
  MUSIC_ERAS,
  MUSIC_ERA_IDS,
  getBandRankByLevel,
  getMusicEraById,
  getMusicEraForMonth,
  getNextBandRank,
} from "./eras";
import { EVENTS } from "./events";
import { INSPIRATIONS } from "./inspirations";
import { MEMBER_TALENTS } from "./memberTalents";
import { RELEASE_COMMENTS } from "./releaseComments";
import { SURPRISE_ACTIONS } from "./surpriseActions";

const VALID_GENRES = new Set(["indie"]);
const VALID_DIRECTIONS = new Set(["commercial", "artistic", "technical"]);
const VALID_ERAS = new Set<string>(MUSIC_ERA_IDS);
const VALID_RARITIES = new Set(["common", "rare", "epic"]);
const VALID_INSPIRATION_SOURCES = new Set([
  "rehearsal",
  "liveShow",
  "sideGig",
  "hangoutRest",
  "event",
  "surprise",
]);
const VALID_COMMENT_TIERS = ["masterpiece", "solid", "mixed", "flop"] as const;
const VALID_COMMENT_STANCES = ["fan", "casual", "critic", "hater"] as const;
const VALID_COMMENT_PLACEHOLDERS = new Set(["title", "band", "genre"]);
const VALID_RANKS = new Set<number>(BAND_RANK_LEVELS);
const VALID_ERA_EVENT_POOLS = new Set([
  "member",
  "album",
  "performance",
  "equipment",
  "publicOpinion",
  "industry",
  "life",
  "genre",
]);
const VALID_ERA_CORE_STATS = new Set([
  "creativity",
  "musicianship",
  "popularity",
  "reputation",
  "energy",
  "socialContacts",
]);
const VALID_BOND_TARGETS = new Set([
  "all",
  "randomBandmate",
  "leadGuitar",
  "bass",
  "drums",
  "keyboard",
]);

describe("v3.0 内容数据层契约", () => {
  it("完整校验 48 条音乐灵感词条的 ID、枚举、稀疏度与数值范围", () => {
    expect(INSPIRATIONS).toHaveLength(48);

    const ids = INSPIRATIONS.map((item) => item.id);
    expect(new Set(ids).size).toBe(INSPIRATIONS.length);

    const seenRarities = new Set<string>();
    const seenDirections = new Set<string>();
    const seenEras = new Set<string>();
    const seenSources = new Set<string>();

    for (const item of INSPIRATIONS) {
      expect(item.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(item.name.trim().length).toBeGreaterThanOrEqual(3);
      expect(item.moodTag.trim().length).toBeGreaterThanOrEqual(2);
      expect(item.flavor.trim().length).toBeGreaterThanOrEqual(12);
      expect(VALID_RARITIES.has(item.rarity), item.id).toBe(true);
      seenRarities.add(item.rarity);

      expect(item.sources.length, item.id).toBeGreaterThan(0);
      for (const source of item.sources) {
        expect(VALID_INSPIRATION_SOURCES.has(source), `${item.id}:${source}`).toBe(
          true,
        );
        seenSources.add(source);
      }

      expect(item.favoredDirections.length, item.id).toBeGreaterThanOrEqual(1);
      expect(item.favoredDirections.length, item.id).toBeLessThanOrEqual(2);
      for (const direction of item.favoredDirections) {
        expect(
          VALID_DIRECTIONS.has(direction),
          `${item.id}:${direction}`,
        ).toBe(true);
        seenDirections.add(direction);
      }

      expect(item.favoredEras.length, item.id).toBeGreaterThan(0);
      for (const era of item.favoredEras) {
        expect(VALID_ERAS.has(era), `${item.id}:${era}`).toBe(true);
        seenEras.add(era);
      }

      const [minCreativity, maxCreativity] =
        item.rarity === "common"
          ? [2, 4]
          : item.rarity === "rare"
            ? [5, 7]
            : [8, 12];
      expect(item.bonuses.creativity, item.id).toBeGreaterThanOrEqual(
        minCreativity,
      );
      expect(item.bonuses.creativity, item.id).toBeLessThanOrEqual(maxCreativity);
      expect(item.bonuses.viral, item.id).toBeGreaterThanOrEqual(0);
      expect(item.bonuses.viral, item.id).toBeLessThanOrEqual(12);
      expect(item.bonuses.reputation, item.id).toBeGreaterThanOrEqual(0);
      expect(item.bonuses.reputation, item.id).toBeLessThanOrEqual(12);
    }

    expect(seenRarities).toEqual(VALID_RARITIES);
    expect(seenDirections).toEqual(VALID_DIRECTIONS);
    expect(seenEras).toEqual(VALID_ERAS);
    expect(seenSources).toEqual(VALID_INSPIRATION_SOURCES);
  });

  it("完整校验 40 张本月限定机缘卡的 ID、咖位门槛、AP 与效果字段", () => {
    expect(SURPRISE_ACTIONS).toHaveLength(40);

    const ids = SURPRISE_ACTIONS.map((action) => action.id);
    expect(new Set(ids).size).toBe(SURPRISE_ACTIONS.length);

    const seenMinRanks = new Set<number>();
    const seenEras = new Set<string>();
    let universalCount = 0;

    for (const action of SURPRISE_ACTIONS) {
      expect(action.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(action.title.trim().length).toBeGreaterThanOrEqual(4);
      expect(action.badge.trim().length).toBeGreaterThanOrEqual(2);
      expect(action.description.trim().length).toBeGreaterThanOrEqual(12);
      expect(action.resultCopy.trim().length).toBeGreaterThanOrEqual(12);
      expect([1, 2]).toContain(action.apCost);
      expect(action.fundsCost).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(action.energyDelta)).toBe(true);

      expect(VALID_RANKS.has(action.minRank), action.id).toBe(true);
      seenMinRanks.add(action.minRank);
      if (action.maxRank !== undefined) {
        expect(VALID_RANKS.has(action.maxRank), action.id).toBe(true);
        expect(action.maxRank, action.id).toBeGreaterThanOrEqual(action.minRank);
      }

      if (action.eras === undefined) {
        universalCount += 1;
      } else {
        expect(action.eras.length, action.id).toBeGreaterThan(0);
        for (const era of action.eras) {
          expect(VALID_ERAS.has(era), `${action.id}:${era}`).toBe(true);
          seenEras.add(era);
        }
      }

      if (action.effects.dropInspirationRarity !== undefined) {
        expect(
          VALID_RARITIES.has(action.effects.dropInspirationRarity),
          action.id,
        ).toBe(true);
      }

      const effectValues = Object.values(action.effects).filter(
        (value) => value !== undefined,
      );
      expect(
        effectValues.length > 0 || action.energyDelta > 0,
        `${action.id} 必须至少提供一项实际收益`,
      ).toBe(true);
    }

    expect(universalCount).toBeGreaterThanOrEqual(4);
    expect(seenMinRanks).toEqual(VALID_RANKS);
    expect(seenEras).toEqual(VALID_ERAS);
  });

  it("完整校验 13 份乐手天赋卡（12 候选队友 + player）与群聊语录", () => {
    expect(MEMBER_TALENTS).toHaveLength(13);

    const expectedIds = new Set([
      ...CANDIDATES.map((candidate) => candidate.id),
      "player",
    ]);
    const actualIds = MEMBER_TALENTS.map((profile) => profile.memberId);
    expect(new Set(actualIds).size).toBe(13);
    expect(new Set(actualIds)).toEqual(expectedIds);

    for (const profile of MEMBER_TALENTS) {
      expect(profile.talentName.trim().length).toBeGreaterThanOrEqual(3);
      expect(profile.summary.trim().length).toBeGreaterThanOrEqual(12);
      expect(profile.drawbackHint.trim().length).toBeGreaterThanOrEqual(10);

      const { effects } = profile;
      const numericBonuses = [
        effects.leadWriterScoreFloor,
        effects.leadWriterViralBonus,
        effects.leadWriterReputationBonus,
        effects.rehearsalMusicianshipBonus,
        effects.encoreBonusPercent,
        effects.hangoutEnergyBonus,
        effects.hangoutBondBonus,
        effects.sideGigPayoutBonusPercent,
        effects.inspirationDropBonusPercent,
      ].filter((value): value is number => value !== undefined);

      expect(
        numericBonuses.some((value) => value > 0),
        `${profile.memberId} 至少应包含一项正向天赋增益`,
      ).toBe(true);

      if (effects.leadWriterScoreFloor !== undefined) {
        expect(effects.leadWriterScoreFloor).toBeGreaterThan(0);
        expect(effects.leadWriterScoreFloor).toBeLessThanOrEqual(1.5);
      }
      if (effects.leadWriterViralBonus !== undefined) {
        expect(effects.leadWriterViralBonus).toBeGreaterThan(0);
        expect(effects.leadWriterViralBonus).toBeLessThanOrEqual(0.5);
      }
      if (effects.leadWriterReputationBonus !== undefined) {
        expect(effects.leadWriterReputationBonus).toBeGreaterThan(0);
        expect(effects.leadWriterReputationBonus).toBeLessThanOrEqual(15);
      }
      if (effects.encoreBonusPercent !== undefined) {
        expect(effects.encoreBonusPercent).toBeGreaterThan(0);
        expect(effects.encoreBonusPercent).toBeLessThanOrEqual(25);
      }
      if (effects.sideGigPayoutBonusPercent !== undefined) {
        expect(effects.sideGigPayoutBonusPercent).toBeGreaterThan(0);
        expect(effects.sideGigPayoutBonusPercent).toBeLessThanOrEqual(30);
      }
      if (effects.inspirationDropBonusPercent !== undefined) {
        expect(effects.inspirationDropBonusPercent).toBeGreaterThan(0);
        expect(effects.inspirationDropBonusPercent).toBeLessThanOrEqual(25);
      }

      const { groupChatLines } = profile;
      expect(groupChatLines.hangout.length, profile.memberId).toBeGreaterThanOrEqual(
        3,
      );
      expect(
        groupChatLines.releaseHit.length,
        profile.memberId,
      ).toBeGreaterThanOrEqual(2);
      expect(
        groupChatLines.lowMoney.length,
        profile.memberId,
      ).toBeGreaterThanOrEqual(2);
      expect(
        groupChatLines.annualRecap.length,
        profile.memberId,
      ).toBeGreaterThanOrEqual(2);

      for (const line of [
        ...groupChatLines.hangout,
        ...groupChatLines.releaseHit,
        ...groupChatLines.lowMoney,
        ...groupChatLines.annualRecap,
      ]) {
        expect(line.trim().length, profile.memberId).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("完整校验 80 条发行开盲盒热评覆盖全部 4 评分档 × 4 立场与占位符契约", () => {
    expect(RELEASE_COMMENTS).toHaveLength(80);

    const ids = RELEASE_COMMENTS.map((comment) => comment.id);
    expect(new Set(ids).size).toBe(RELEASE_COMMENTS.length);

    const bucketCounts = new Map<string, number>();

    for (const comment of RELEASE_COMMENTS) {
      expect(comment.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(VALID_COMMENT_TIERS).toContain(comment.tier);
      expect(VALID_COMMENT_STANCES).toContain(comment.stance);
      expect(comment.authorHandles.length, comment.id).toBeGreaterThanOrEqual(3);
      expect(new Set(comment.authorHandles).size, comment.id).toBe(
        comment.authorHandles.length,
      );
      for (const handle of comment.authorHandles) {
        expect(handle.trim().length, comment.id).toBeGreaterThan(0);
      }
      expect(comment.text.trim().length, comment.id).toBeGreaterThanOrEqual(10);

      if (comment.workKind !== undefined) {
        expect(["single", "album"]).toContain(comment.workKind);
      }
      for (const genre of comment.genres ?? []) {
        expect(VALID_GENRES.has(genre), `${comment.id}:${genre}`).toBe(true);
      }
      for (const era of comment.eras ?? []) {
        expect(VALID_ERAS.has(era), `${comment.id}:${era}`).toBe(true);
      }

      const placeholders = [...comment.text.matchAll(/\{([a-zA-Z0-9_]+)\}/gu)].map(
        (match) => match[1],
      );
      for (const key of placeholders) {
        expect(
          VALID_COMMENT_PLACEHOLDERS.has(key),
          `${comment.id} 包含未约定占位符 {${key}}`,
        ).toBe(true);
      }

      const bucketKey = `${comment.tier}:${comment.stance}`;
      bucketCounts.set(bucketKey, (bucketCounts.get(bucketKey) ?? 0) + 1);
    }

    for (const tier of VALID_COMMENT_TIERS) {
      for (const stance of VALID_COMMENT_STANCES) {
        expect(
          bucketCounts.get(`${tier}:${stance}`) ?? 0,
          `缺少热评桶 ${tier}:${stance}`,
        ).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("完整校验 4 大音乐时代浪潮与 6 档显性乐队咖位常量及辅助函数", () => {
    expect(MUSIC_ERAS).toHaveLength(4);
    expect(MUSIC_ERAS.map((era) => era.id)).toEqual([...MUSIC_ERA_IDS]);

    let expectedStart = 1;
    for (const era of MUSIC_ERAS) {
      expect(era.startMonth).toBe(expectedStart);
      expect(era.endMonth).toBe(expectedStart + 59);
      expectedStart = era.endMonth + 1;

      expect(era.title.trim().length).toBeGreaterThan(0);
      expect(era.subtitle.trim().length).toBeGreaterThan(0);
      expect(era.trendSummary.trim().length).toBeGreaterThan(0);
      expect(VALID_DIRECTIONS.has(era.hotDirection), era.id).toBe(true);
      expect(era.hotMoodTags.length).toBeGreaterThan(0);
      for (const multiplier of Object.values(era.marketMultipliers)) {
        expect(Number.isFinite(multiplier) && multiplier > 0, era.id).toBe(true);
      }
      expect(getMusicEraById(era.id)).toBe(era);
    }
    expect(expectedStart).toBe(241);

    expect(getMusicEraForMonth(0).id).toBe("indieLivehouse");
    expect(getMusicEraForMonth(1).id).toBe("indieLivehouse");
    expect(getMusicEraForMonth(60).id).toBe("indieLivehouse");
    expect(getMusicEraForMonth(61).id).toBe("shortVideoBoom");
    expect(getMusicEraForMonth(120).id).toBe("shortVideoBoom");
    expect(getMusicEraForMonth(121).id).toBe("festivalRevival");
    expect(getMusicEraForMonth(180).id).toBe("festivalRevival");
    expect(getMusicEraForMonth(181).id).toBe("aiAndLegacy");
    expect(getMusicEraForMonth(240).id).toBe("aiAndLegacy");
    expect(getMusicEraForMonth(241).id).toBe("aiAndLegacy");

    expect(BAND_RANKS).toHaveLength(6);
    expect(BAND_RANKS.map((rank) => rank.level)).toEqual([...BAND_RANK_LEVELS]);
    expect(BAND_RANKS.map((rank) => rank.title)).toEqual([
      "地下草台",
      "Livehouse熟面孔",
      "独立新锐",
      "音乐节常客",
      "主流一线",
      "时代传奇",
    ]);

    for (let index = 0; index < BAND_RANKS.length; index += 1) {
      const rank = BAND_RANKS[index];
      expect(getBandRankByLevel(rank.level)).toBe(rank);
      expect(rank.sideGigPayoutRange[0]).toBeLessThan(
        rank.sideGigPayoutRange[1],
      );
      expect(rank.monthlyOperatingCost).toBeGreaterThan(0);
      expect(rank.unlockSummary.length).toBeGreaterThanOrEqual(2);

      if (index > 0) {
        const prev = BAND_RANKS[index - 1];
        expect(rank.requirements.minPopularity).toBeGreaterThan(
          prev.requirements.minPopularity,
        );
        expect(rank.requirements.minReputation).toBeGreaterThan(
          prev.requirements.minReputation,
        );
        expect(rank.requirements.minReleasedWorks).toBeGreaterThan(
          prev.requirements.minReleasedWorks,
        );
        expect(rank.sideGigPayoutRange[0]).toBeGreaterThan(
          prev.sideGigPayoutRange[0],
        );
        expect(rank.monthlyOperatingCost).toBeGreaterThan(
          prev.monthlyOperatingCost,
        );
        expect(rank.unlockedVenueLevel).toBeGreaterThanOrEqual(
          prev.unlockedVenueLevel,
        );
      }
    }

    expect(getNextBandRank(1)?.level).toBe(2);
    expect(getNextBandRank(5)?.level).toBe(6);
    expect(getNextBandRank(6)).toBeNull();
  });

  it("完整校验 24 个时代人间真实事件结构与目录合入契约", () => {
    expect(ERA_REALISM_EVENTS).toHaveLength(24);
    expect(EVENTS.length).toBeGreaterThanOrEqual(92);

    const eventIdSet = new Set(EVENTS.map((event) => event.id));
    const eraEventIds = ERA_REALISM_EVENTS.map((event) => event.id);
    expect(new Set(eraEventIds).size).toBe(24);

    for (const event of ERA_REALISM_EVENTS) {
      expect(eventIdSet.has(event.id), `${event.id} 未合入 EVENTS`).toBe(true);
      expect(VALID_ERA_EVENT_POOLS.has(event.pool), event.id).toBe(true);
      expect(event.once).toBe(true);
      expect(event.weight).toBeGreaterThan(0);

      const eraMatch = /^era([1-4])-/u.exec(event.id);
      expect(eraMatch, event.id).not.toBeNull();
      const eraOrder = Number(eraMatch![1]) as 1 | 2 | 3 | 4;
      const expectedEra = MUSIC_ERAS[eraOrder - 1];
      expect(event.minMonth, event.id).toBe(expectedEra.startMonth);
      expect(event.maxMonth, event.id).toBe(expectedEra.endMonth);

      expect(event.choices).toHaveLength(2);
      const tones = new Set<string>();
      for (const choice of event.choices) {
        expect(choice.outcomes).toHaveLength(2);
        for (const outcome of choice.outcomes) {
          tones.add(outcome.tone);
          expect(outcome.weight).toBeGreaterThan(0);
          expect(outcome.effects.length).toBeGreaterThan(0);
          for (const effect of outcome.effects) {
            if (effect.type === "coreStat") {
              expect(
                VALID_ERA_CORE_STATS.has(effect.stat),
                `${outcome.id}:${effect.stat}`,
              ).toBe(true);
            } else if (effect.type === "bond") {
              expect(
                VALID_BOND_TARGETS.has(effect.target),
                `${outcome.id}:${effect.target}`,
              ).toBe(true);
            } else if (effect.type === "dropInspiration") {
              expect(
                VALID_RARITIES.has(effect.rarity),
                `${outcome.id}:${effect.rarity}`,
              ).toBe(true);
            } else if (effect.type === "funds") {
              expect(effect.amount).not.toBe(0);
            } else if (effect.type === "storyTag") {
              expect(["add", "remove"]).toContain(effect.operation);
              expect(effect.tag.trim().length).toBeGreaterThan(0);
            }
          }
        }
      }
      expect(tones, event.id).toEqual(new Set(["positive", "negative", "neutral"]));
    }
  });
});
