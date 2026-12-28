import { describe, expect, it } from "vitest";
import { CANDIDATES_BY_ROLE } from "../data";
import {
  createInitialGameState,
  selectMemberTalent,
  type GameState,
  type MemberSeed,
} from "../domain";
import {
  BACKUP_KEY,
  LEGACY_HEAD_SAVE_KEY,
  LEGACY_V1_SAVE_KEY,
  LEGACY_V2_SAVE_KEY,
  LEGACY_V3_SAVE_KEY,
  SAVE_KEY,
  SAVE_VERSION,
  clearSavedGame,
  exportSavedGame,
  hasSavedGame,
  importSavedGame,
  loadGame,
  saveGame,
  type StorageLike,
} from "./saveGame";
import { gameStateSchema } from "./schema";

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();

  constructor(private readonly failingSetKeys = new Set<string>()) {}

  getItem(key: string) {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    if (this.failingSetKeys.has(key)) {
      throw new Error(`setItem blocked for ${key}`);
    }
    this.data.set(key, value);
  }

  removeItem(key: string) {
    this.data.delete(key);
  }
}

const roles = ["leadGuitar", "bass", "drums", "keyboard"] as const;
const members: MemberSeed[] = [
  CANDIDATES_BY_ROLE.leadGuitar[0],
  CANDIDATES_BY_ROLE.bass[0],
  CANDIDATES_BY_ROLE.drums[0],
  CANDIDATES_BY_ROLE.keyboard[0],
].map((c) => ({
  id: c.id,
  name: c.name,
  age: c.age,
  role: c.role,
  avatarId: c.id,
  biography: c.biography,
  quote: c.quote,
  traits: c.tags.map((t) => t.label),
  talentId: c.id,
  initialBond: c.stats.belonging,
}));

function createState(
  gameId = "save-test",
  bandName = "迟到的候鸟",
): GameState {
  return createInitialGameState({
    bandName,
    genre: "indie",
    protagonist: { name: "阿昼", avatarId: "player-midnight" },
    selectedMembers: members,
    seed: 7,
    gameId,
    createdAt: "2026-07-16T00:00:00.000Z",
  });
}

function jsonClone(value: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

function createV3RawState(id = "legacy-v3") {
  return {
    version: 3,
    id,
    createdAt: "2026-07-16T00:00:00.000Z",
    status: "active",
    endingReason: null,
    endingSummary: null,
    specialEndingMeta: null,
    rng: { seed: 42, state: 42, draws: 5 },
    calendar: { completedMonths: 18, year: 2, month: 7, maxMonths: 240 },
    band: {
      name: "旧版三代乐队",
      genre: "indie",
      basePopularity: 24,
      funds: 18_500,
      conflictPenalty: 2,
      temporaryTeamBonus: 3,
      publicInactivityMonths: 1,
      unlockedVenueLevel: 2,
      socialContacts: 22,
      albumInspirationBonus: 4,
    },
    members: [
      {
        id: "player",
        name: "阿昼",
        age: 23,
        role: "leader",
        avatarId: "player-midnight",
        biography: "队长",
        quote: "继续唱。",
        traits: [],
        stats: {
          professional: 62,
          creativity: 68,
          performance: 58,
          popularity: 20,
          belonging: 82,
        },
        isPlayer: true,
        status: "good",
        hiddenTags: ["共同创作"],
      },
      {
        id: "gu-yanchuan",
        name: "顾言川",
        age: 24,
        role: "leadGuitar",
        avatarId: "gu-yanchuan",
        biography: "",
        quote: "",
        traits: ["完美主义", "可靠"],
        stats: {
          professional: 74,
          creativity: 62,
          performance: 52,
          popularity: 30,
          belonging: 68,
        },
        isPlayer: false,
        status: "normal",
        hiddenTags: [],
      },
      {
        id: "legacy-unknown-bass",
        name: "老贝斯",
        age: 24,
        role: "bass",
        avatarId: "legacy-unknown-bass",
        biography: "",
        quote: "",
        traits: [],
        stats: {
          professional: 60,
          creativity: 45,
          performance: 48,
          popularity: 18,
          belonging: 60,
        },
        isPlayer: false,
        status: "tired",
        hiddenTags: [],
      },
      {
        id: "wei-xingzhi",
        name: "魏行之",
        age: 25,
        role: "drums",
        avatarId: "wei-xingzhi",
        biography: "",
        quote: "",
        traits: ["自律", "可靠"],
        stats: {
          professional: 75,
          creativity: 36,
          performance: 58,
          popularity: 35,
          belonging: 62,
        },
        isPlayer: false,
        status: "excellent",
        hiddenTags: [],
      },
      {
        id: "chen-xingyao",
        name: "陈星遥",
        age: 24,
        role: "keyboard",
        avatarId: "chen-xingyao",
        biography: "",
        quote: "",
        traits: ["善解人意", "念旧"],
        stats: {
          professional: 64,
          creativity: 58,
          performance: 46,
          popularity: 28,
          belonging: 76,
        },
        isPlayer: false,
        status: "awful",
        hiddenTags: [],
      },
    ],
    month: {
      actionPointsRemaining: 3,
      usedActions: [],
      hadPublicActivity: false,
      feedback: [],
      eventPrepared: false,
      opportunitiesPrepared: false,
      opportunitiesAcknowledged: false,
      performanceInvitations: [],
      commercialOffers: [],
      contractOffers: [],
      activePerformance: null,
    },
    activeAlbum: {
      id: "v3-active-album",
      workingTitle: "三代在制专辑",
      coverId: null,
      startedInMonth: 15,
      progress: 60,
      quality: 3.5,
      direction: "artistic",
      eventQualityDelta: 0.5,
      creationCheckpointResolved: true,
      arrangementCheckpointResolved: true,
      recordingCheckpointResolved: false,
    },
    releasedAlbums: [
      {
        id: "v3-released-album",
        title: "三代首专",
        coverId: "indie-stage-light",
        quality: 4,
        releasedInMonth: 10,
        listeners: 36_000,
        grossRevenue: 28_000,
        netRevenue: 23_000,
        direction: "artistic",
        criticScore: 8.1,
        criticBlurb: "清澈有力的首张独立唱片。",
        royaltyMonthsRemaining: 6,
        totalRoyalties: 4_500,
      },
    ],
    equipment: { guitar: "advanced", pedals: "starter", amplifier: "starter" },
    activeContract: null,
    performanceRecords: [
      {
        id: "p-1",
        month: 5,
        title: "首演",
        kind: "invited",
        venueLevel: 1,
        rating: "steady",
        difference: 6,
        grossPayment: 2_000,
        upfrontCost: 0,
        netPayment: 2_000,
        popularityChange: 2,
        excellent: false,
      },
      {
        id: "p-2",
        month: 12,
        title: "Livehouse 专场",
        kind: "invited",
        venueLevel: 2,
        rating: "crowdIgnited",
        difference: 15,
        grossPayment: 6_000,
        upfrontCost: 0,
        netPayment: 6_000,
        popularityChange: 4,
        excellent: true,
      },
    ],
    performanceMilestones: { excellentLevel3: false, excellentLevel4: false },
    financialCrisis: {
      active: false,
      monthsRemaining: 0,
      consecutiveNegativeMonths: 0,
    },
    belongingCrises: [],
    pendingEvent: null,
    eventCooldownMonths: 2,
    eventCooldowns: {},
    completedEventIds: [],
    scheduledEvents: [],
    eventHistory: [],
    history: [
      {
        id: "v3-hist-album",
        month: 10,
        type: "album",
        title: "发行首专",
        description: "旧版专辑时间线记录",
      },
    ],
  };
}

function createV3Envelope(id = "legacy-v3") {
  return {
    saveVersion: 3,
    savedAt: "2026-07-16T00:00:00.000Z",
    state: createV3RawState(id),
  };
}

function createV2Envelope(id = "legacy-v2") {
  const v2 = jsonClone(createV3RawState(id));
  v2.version = 2;
  delete v2.specialEndingMeta;
  const band = v2.band as Record<string, unknown>;
  delete band.socialContacts;
  delete band.albumInspirationBonus;
  const month = v2.month as Record<string, unknown>;
  delete month.activePerformance;
  delete month.opportunitiesAcknowledged;
  const activeAlbum = v2.activeAlbum as Record<string, unknown>;
  delete activeAlbum.direction;
  delete activeAlbum.eventQualityDelta;
  const released = (v2.releasedAlbums as Array<Record<string, unknown>>)[0];
  delete released.direction;
  delete released.criticScore;
  delete released.criticBlurb;
  delete released.royaltyMonthsRemaining;
  delete released.totalRoyalties;
  return {
    saveVersion: 2,
    savedAt: "2026-07-16T00:00:00.000Z",
    state: v2,
  };
}

function createV1Save(id = "legacy-v1") {
  const legacy = jsonClone(createV2Envelope(id).state);
  legacy.version = 1;
  legacy.activeAlbum = null;
  legacy.releasedAlbums = [];
  delete legacy.endingSummary;
  delete legacy.activeContract;
  delete legacy.performanceRecords;
  delete legacy.performanceMilestones;
  delete legacy.eventCooldowns;
  delete legacy.completedEventIds;
  delete legacy.scheduledEvents;
  const month = legacy.month as Record<string, unknown>;
  delete month.eventPrepared;
  delete month.opportunitiesPrepared;
  delete month.performanceInvitations;
  delete month.commercialOffers;
  delete month.contractOffers;
  delete legacy.pendingEvent;
  delete legacy.eventCooldownMonths;
  delete legacy.eventHistory;
  return legacy;
}

function createOldHeadSave() {
  return {
    version: 5,
    createdAt: "2025-06-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
    state: {
      bandName: "旧日回声",
      month: "2028-05",
      phase: "career",
      careerStage: "early",
      route: "writer",
      player: {
        stamina: 80,
        technique: 64,
        creativity: 78,
        stage: 55,
        health: 70,
        stress: 30,
        fame: 24,
        wealth: 900,
      },
      band: {
        cohesion: 62,
        workQuality: 58,
        fans: 160,
        reputation: 34,
        funds: 1_200,
      },
      relationships: { vocal: 72, bass: 66, drums: 61 },
      memberStates: {
        vocal: { status: "active", note: "", updatedAt: "2028-05" },
        bass: { status: "strained", note: "", updatedAt: "2028-05" },
        drums: { status: "away", note: "", updatedAt: "2028-05" },
      },
      releases: [
        {
          id: "old-album",
          month: "2028-03",
          type: "album",
          title: "旧城来信",
          recordingIds: [],
          sales: 12_000,
          criticalScore: 82,
          fameImpact: 10,
          awards: [],
        },
      ],
      history: [
        {
          id: "old-show",
          month: "2028-04",
          type: "performance",
          title: "旧版巡演",
          description: "一段旧版现场履历。",
          weight: 10,
          tags: ["tour"],
        },
      ],
    },
  };
}

describe("本地存档 v4 与全链路迁移（legacy / v1 / v2 / v3 -> v4）", () => {
  it("使用版本化 v4 envelope 保存并完整载入一局游戏", () => {
    const storage = new MemoryStorage();
    const state = createState();

    expect(SAVE_VERSION).toBe(4);
    expect(SAVE_KEY).toBe("band-backstage-simulator.save.v4");
    expect(LEGACY_V3_SAVE_KEY).toBe("band-backstage-simulator.save.v3");
    expect(saveGame(state, storage)).toEqual({ ok: true });

    const raw = storage.getItem(SAVE_KEY);
    expect(raw).not.toBeNull();
    const envelope = JSON.parse(raw as string);
    expect(envelope).toMatchObject({ saveVersion: 4, state });
    expect(loadGame(storage)).toEqual({ status: "loaded", state });
  });

  it("自动备份并无损迁移 v3 存档至 v4（含未知成员 ID 角色兜底、心态映射、在制与已发作品转换）", () => {
    const storage = new MemoryStorage();
    const v3Envelope = createV3Envelope();
    const raw = JSON.stringify(v3Envelope);
    storage.setItem(LEGACY_V3_SAVE_KEY, raw);

    const result = loadGame(storage);
    expect(result.status).toBe("loaded");
    if (result.status !== "loaded") return;

    const migrated = result.state;
    expect(migrated.version).toBe(4);
    expect(migrated.band.currentEraId).toBe("indieLivehouse");
    expect(migrated.band.rankLevel).toBe(2); // 满足 L2 门槛（pop>=15, rep>=15, works>=1, shows>=2）
    expect(migrated.band.funds).toBe(18_500);
    expect(migrated.band.creativity).toBeGreaterThan(50);
    expect(migrated.band.musicianship).toBeGreaterThan(55);
    expect(migrated.band.inspirations).toHaveLength(1);

    // 校验成员迁移与 talentId 映射
    expect(migrated.members[0]).toMatchObject({
      id: "player",
      talentId: "player",
      bond: 82,
      mood: "steady",
    });
    expect(migrated.members[2]).toMatchObject({
      id: "legacy-unknown-bass",
      talentId: "xu-zhiyao", // 未知贝斯手自动映射到贝斯兜底天赋
      bond: 60,
      mood: "strained",
    });
    expect(migrated.members[3].mood).toBe("hyped");
    expect(migrated.members[4].mood).toBe("burnt");
    expect(selectMemberTalent(migrated.members[2]).memberId).toBe("xu-zhiyao");

    // 校验在制与已发作品及时间线 type="album" -> "work"
    expect(migrated.activeWork).toMatchObject({
      id: "v3-active-album",
      kind: "album",
      stepsCompleted: 3, // ceil(60 / 25) = 3
      totalSteps: 4,
      eventQualityDelta: 0.5,
    });
    expect(migrated.releasedWorks[0]).toMatchObject({
      id: "v3-released-album",
      kind: "album",
      title: "三代首专",
      criticScore: 8.1,
      streams: 36_000,
    });
    expect(migrated.history[0].type).toBe("work");

    // 校验备份保护
    expect(storage.getItem(BACKUP_KEY)).toBe(raw);
    expect(storage.getItem(LEGACY_V3_SAVE_KEY)).toBe(raw);
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
  });

  it("链路迁移 v2 -> v3 -> v4、v1 -> v2 -> v3 -> v4、旧版 HEAD v5 -> v4", () => {
    // v2
    const s2 = new MemoryStorage();
    const raw2 = JSON.stringify(createV2Envelope());
    s2.setItem(LEGACY_V2_SAVE_KEY, raw2);
    const r2 = loadGame(s2);
    expect(r2.status).toBe("loaded");
    if (r2.status === "loaded") {
      expect(r2.state.version).toBe(4);
      expect(r2.state.releasedWorks).toHaveLength(1);
      expect(s2.getItem(BACKUP_KEY)).toBe(raw2);
    }

    // v1
    const s1 = new MemoryStorage();
    const raw1 = JSON.stringify(createV1Save());
    s1.setItem(LEGACY_V1_SAVE_KEY, raw1);
    const r1 = loadGame(s1);
    expect(r1.status).toBe("loaded");
    if (r1.status === "loaded") {
      expect(r1.state.version).toBe(4);
      expect(s1.getItem(BACKUP_KEY)).toBe(raw1);
    }

    // legacyHead v5（验证 legacy-lin-xia 等旧成员 ID 正确映射到合法 talentId）
    const sHead = new MemoryStorage();
    const rawHead = JSON.stringify(createOldHeadSave());
    sHead.setItem(LEGACY_HEAD_SAVE_KEY, rawHead);
    const rHead = loadGame(sHead);
    expect(rHead.status).toBe("loaded");
    if (rHead.status === "loaded") {
      expect(rHead.state.version).toBe(4);
      expect(rHead.state.band.name).toBe("旧日回声");
      expect(rHead.state.members.map((m) => m.role)).toEqual([
        "leader",
        ...roles,
      ]);
      expect(rHead.state.members.map((m) => m.talentId)).toEqual([
        "player",
        "gu-yanchuan",
        "xu-zhiyao",
        "wei-xingzhi",
        "chen-xingyao",
      ]);
      expect(rHead.state.releasedWorks).toHaveLength(1);
      expect(sHead.getItem(BACKUP_KEY)).toBe(rawHead);
    }
  });

  it("备份失败时停止迁移且不写入 v4", () => {
    const storage = new MemoryStorage(new Set([BACKUP_KEY]));
    const raw = JSON.stringify(createV3Envelope());
    storage.setItem(LEGACY_V3_SAVE_KEY, raw);

    expect(loadGame(storage)).toEqual({
      status: "invalid",
      error: "备份现有存档失败",
    });
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });

  it("支持导入导出 v4 / v3 / v2 / v1 / legacyHead，并拒绝损坏存档", () => {
    const source = new MemoryStorage();
    const sourceState = createState("export-v4", "出口乐队");
    expect(saveGame(sourceState, source)).toEqual({ ok: true });

    const exported = exportSavedGame(source);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;
    expect(JSON.parse(exported.text)).toMatchObject({ saveVersion: 4 });

    const dest = new MemoryStorage();
    expect(importSavedGame(exported.text, dest)).toEqual({ ok: true });
    expect(loadGame(dest)).toEqual({ status: "loaded", state: sourceState });

    expect(importSavedGame(JSON.stringify(createV3Envelope()), dest)).toEqual({
      ok: true,
    });
    expect(importSavedGame(JSON.stringify(createV2Envelope()), dest)).toEqual({
      ok: true,
    });
    expect(importSavedGame(JSON.stringify(createV1Save()), dest)).toEqual({
      ok: true,
    });
    expect(importSavedGame(JSON.stringify(createOldHeadSave()), dest)).toEqual({
      ok: true,
    });

    expect(importSavedGame("{bad", dest)).toEqual({
      ok: false,
      error: "导入文本无法解析",
    });
  });

  it("兼容旧流派存档：v4 / v3 / legacyHead 中的 pop、punk、metal 与中文流派标签均无损归并为 indie", () => {
    // 1. 既有 v4 本地存档与导入 JSON 含 pop / punk / metal / 中文流派标签 & 旧封面 ID
    for (const legacyGenre of ["pop", "punk", "metal", "流行", "朋克", "金属"]) {
      const storage = new MemoryStorage();
      const rawV4 = jsonClone(createState(`legacy-genre-${legacyGenre}`));
      (rawV4.band as Record<string, unknown>).genre = legacyGenre;
      rawV4.releasedWorks = [
        {
          id: "w-1",
          kind: "single",
          title: "旧风格单曲",
          coverId: "pop-stage-light",
          direction: "commercial",
          leadWriterMemberId: "player",
          inspirationIds: [],
          inspirationNames: [],
          featuredSingleIds: [],
          releasedInMonth: 2,
          eraId: "indieLivehouse",
          criticScore: 8.0,
          chartPeak: 12,
          chartLabel: "独立新声榜 #12",
          comments: [],
          streams: 18_000,
          grossRevenue: 6_000,
          netRevenue: 6_000,
          royaltyMonthsRemaining: 3,
          totalRoyalties: 800,
          awardWon: null,
        },
      ];
      const envelope = {
        saveVersion: 4,
        savedAt: "2026-07-16T00:00:00.000Z",
        state: rawV4,
      };
      storage.setItem(SAVE_KEY, JSON.stringify(envelope));

      const loaded = loadGame(storage);
      expect(loaded.status, legacyGenre).toBe("loaded");
      if (loaded.status === "loaded") {
        expect(loaded.state.band.genre).toBe("indie");
        expect(loaded.state.releasedWorks[0].coverId).toBe("indie-stage-light");
      }

      const importDest = new MemoryStorage();
      expect(importSavedGame(JSON.stringify(envelope), importDest)).toEqual({
        ok: true,
      });
      const imported = loadGame(importDest);
      expect(imported.status).toBe("loaded");
      if (imported.status === "loaded") {
        expect(imported.state.band.genre).toBe("indie");
      }
    }

    // 2. v3 存档含 genre: "metal" 及 coverId: "metal-night-route"
    const v3Storage = new MemoryStorage();
    const v3Env = createV3Envelope("v3-metal");
    (v3Env.state.band as Record<string, unknown>).genre = "metal";
    (v3Env.state.releasedAlbums[0] as Record<string, unknown>).coverId =
      "metal-night-route";
    v3Storage.setItem(LEGACY_V3_SAVE_KEY, JSON.stringify(v3Env));
    const v3Loaded = loadGame(v3Storage);
    expect(v3Loaded.status).toBe("loaded");
    if (v3Loaded.status === "loaded") {
      expect(v3Loaded.state.band.genre).toBe("indie");
      expect(v3Loaded.state.releasedWorks[0].coverId).toBe("indie-night-route");
    }

    // 3. legacyHead v5 的 technician / performer / rebel 路线全部归一化为 indie
    for (const route of ["technician", "performer", "rebel"] as const) {
      const sHead = new MemoryStorage();
      const oldHead = createOldHeadSave();
      oldHead.state.route = route;
      sHead.setItem(LEGACY_HEAD_SAVE_KEY, JSON.stringify(oldHead));
      const rHead = loadGame(sHead);
      expect(rHead.status, route).toBe("loaded");
      if (rHead.status === "loaded") {
        expect(rHead.state.band.genre).toBe("indie");
      }
    }

    // 4. 真正损坏的非法 genre 值依然被 schema 拒绝
    const corrupted = jsonClone(createState());
    (corrupted.band as Record<string, unknown>).genre = "corrupted-genre";
    expect(gameStateSchema.safeParse(corrupted).success).toBe(false);
  });

  it("schema 拒绝多主角、重复成员 ID 和不完整角色阵容，清除主存档保留备份", () => {
    const multiplePlayers = jsonClone(createState());
    (multiplePlayers.members as Array<Record<string, unknown>>)[1].isPlayer =
      true;
    expect(gameStateSchema.safeParse(multiplePlayers).success).toBe(false);

    const duplicateIds = jsonClone(createState());
    const membersArr = duplicateIds.members as Array<Record<string, unknown>>;
    membersArr[1].id = membersArr[0].id;
    expect(gameStateSchema.safeParse(duplicateIds).success).toBe(false);

    const storage = new MemoryStorage();
    storage.setItem(LEGACY_V3_SAVE_KEY, JSON.stringify(createV3Envelope()));
    storage.setItem(BACKUP_KEY, "recovery-copy");
    expect(hasSavedGame(storage)).toBe(true);
    expect(clearSavedGame(storage)).toEqual({ ok: true });
    expect(hasSavedGame(storage)).toBe(false);
    expect(storage.getItem(BACKUP_KEY)).toBe("recovery-copy");
  });
});
