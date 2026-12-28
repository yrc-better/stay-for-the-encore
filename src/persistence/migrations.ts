import {
  BAND_RANKS,
  getBandRankByLevel,
  getMusicEraForMonth,
} from "../data/eras";
import { createRng } from "../domain/rng";
import { resolveMemberTalentId } from "../domain/talents";
import type {
  BandRankLevel,
  Genre,
  MemberMood,
  MemberRole,
} from "../domain/types";
import { createStarterInspiration } from "../domain/works";

type UnknownRecord = Record<string, unknown>;

export interface MigrationCandidate {
  state: unknown;
  savedAt?: string;
}

const LEGACY_HEAD_SAVE_VERSIONS = new Set([1, 2, 3, 4, 5]);
const LEGACY_ROUTES = new Set(["technician", "writer", "performer", "rebel"]);
const VALID_ROLES = new Set<MemberRole>([
  "leader",
  "leadGuitar",
  "bass",
  "drums",
  "keyboard",
]);
const LEGACY_GENRE_ALIASES = new Set([
  "indie",
  "pop",
  "punk",
  "metal",
  "独立",
  "独立摇滚",
  "流行",
  "朋克",
  "金属",
  "重金属",
]);

const LEGACY_COVER_PREFIX_RE =
  /^(?:pop|punk|metal)-(stage-light|city-noise|night-route|vinyl-ring|tape-collage|monolith)$/iu;

export function normalizeLegacyGenre(value: unknown): Genre {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (LEGACY_GENRE_ALIASES.has(normalized)) {
      return "indie";
    }
  }
  return "indie";
}

export function normalizeLegacyCoverId(coverId: string): string {
  const trimmed = coverId.trim();
  const match = LEGACY_COVER_PREFIX_RE.exec(trimmed);
  if (match) {
    return `indie-${match[1].toLowerCase()}`;
  }
  return trimmed;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function valueOrDefault(
  record: UnknownRecord,
  key: string,
  defaultValue: unknown,
): unknown {
  return record[key] === undefined ? defaultValue : record[key];
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function nonEmptyString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;
}

function validTimestamp(value: unknown): string | undefined {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    return undefined;
  }
  return value;
}

function clamp(value: number, minimum = 0, maximum = 100): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function roundToOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function hashText(value: string): number {
  let hash = 2_166_136_261;
  for (const character of value) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}

function legacyMonthIndex(value: unknown): number {
  if (typeof value !== "string") {
    return 0;
  }
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) {
    return 0;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    return 0;
  }
  return Math.round(clamp((year - 2027) * 12 + month - 5, 0, 240));
}

function routeToGenre(_route: string): Genre {
  return "indie";
}

function oldMemberStatus(
  memberStates: UnknownRecord | null,
  legacyId: string,
): "normal" | "tired" | "awful" {
  const state =
    memberStates && isRecord(memberStates[legacyId])
      ? memberStates[legacyId]
      : null;
  const status = state?.status;
  if (status === "away") {
    return "awful";
  }
  if (status === "strained") {
    return "tired";
  }
  return "normal";
}

function legacyHistoryType(value: unknown) {
  switch (value) {
    case "performance":
      return "performance" as const;
    case "release":
    case "recording":
      return "album" as const;
    case "contract":
      return "contract" as const;
    case "equipment":
      return "equipment" as const;
    case "award":
      return "milestone" as const;
    default:
      return "event" as const;
  }
}

function v3StatusToMood(status: unknown): MemberMood {
  switch (status) {
    case "excellent":
      return "hyped";
    case "tired":
      return "strained";
    case "awful":
      return "burnt";
    default:
      return "steady";
  }
}

function v3StatusToEnergy(status: unknown): number {
  switch (status) {
    case "excellent":
      return 95;
    case "good":
      return 85;
    case "normal":
      return 75;
    case "tired":
      return 45;
    case "awful":
      return 20;
    default:
      return 75;
  }
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function migrateV1State(input: unknown): MigrationCandidate | null {
  if (!isRecord(input) || input.version !== 1) {
    return null;
  }

  const month = isRecord(input.month) ? input.month : null;
  if (!month) {
    return null;
  }

  const milestones = isRecord(input.performanceMilestones)
    ? input.performanceMilestones
    : {};

  return {
    state: {
      ...input,
      version: 2,
      endingSummary: valueOrDefault(input, "endingSummary", null),
      month: {
        ...month,
        eventPrepared: valueOrDefault(month, "eventPrepared", false),
        opportunitiesPrepared: valueOrDefault(
          month,
          "opportunitiesPrepared",
          false,
        ),
        opportunitiesAcknowledged: valueOrDefault(
          month,
          "opportunitiesAcknowledged",
          false,
        ),
        performanceInvitations: valueOrDefault(
          month,
          "performanceInvitations",
          [],
        ),
        commercialOffers: valueOrDefault(month, "commercialOffers", []),
        contractOffers: valueOrDefault(month, "contractOffers", []),
      },
      activeContract: valueOrDefault(input, "activeContract", null),
      performanceRecords: valueOrDefault(input, "performanceRecords", []),
      performanceMilestones: {
        excellentLevel3: valueOrDefault(milestones, "excellentLevel3", false),
        excellentLevel4: valueOrDefault(milestones, "excellentLevel4", false),
      },
      pendingEvent: valueOrDefault(input, "pendingEvent", null),
      eventCooldownMonths: valueOrDefault(input, "eventCooldownMonths", 0),
      eventCooldowns: valueOrDefault(input, "eventCooldowns", {}),
      completedEventIds: valueOrDefault(input, "completedEventIds", []),
      scheduledEvents: valueOrDefault(input, "scheduledEvents", []),
      eventHistory: valueOrDefault(input, "eventHistory", []),
    },
  };
}

export function migrateLegacyHeadSave(input: unknown): MigrationCandidate | null {
  if (
    !isRecord(input) ||
    typeof input.version !== "number" ||
    !LEGACY_HEAD_SAVE_VERSIONS.has(input.version) ||
    !isRecord(input.state)
  ) {
    return null;
  }

  const legacy = input.state;
  if (
    typeof legacy.month !== "string" ||
    typeof legacy.route !== "string" ||
    !LEGACY_ROUTES.has(legacy.route) ||
    !isRecord(legacy.player) ||
    !isRecord(legacy.band) ||
    !isRecord(legacy.relationships)
  ) {
    return null;
  }

  const bandName = nonEmptyString(legacy.bandName, "未命名乐队");
  const completedMonths = legacyMonthIndex(legacy.month);
  const currentMonth = completedMonths + 1;
  const player = legacy.player;
  const band = legacy.band;
  const relationships = legacy.relationships;
  const memberStates = isRecord(legacy.memberStates)
    ? legacy.memberStates
    : null;
  const playerPopularity = clamp(finiteNumber(player.fame, 5));
  const oldFans = finiteNumber(band.fans, 0);
  const basePopularity = clamp(Math.max(playerPopularity, oldFans / 10));
  const oldFunds = finiteNumber(band.funds, 1_000);
  const funds = Math.round(oldFunds * 10);
  const averageBelonging = clamp(
    (finiteNumber(relationships.vocal, 50) +
      finiteNumber(relationships.bass, 50) +
      finiteNumber(relationships.drums, 50)) /
      3,
  );
  const age = 22 + Math.floor(completedMonths / 12);
  const seed = hashText(`${bandName}:${legacy.month}:${legacy.route}`);
  const route = legacy.route;
  const sharedStats = {
    professional: clamp(35 + finiteNumber(band.workQuality, 20) * 0.5),
    creativity: clamp(35 + finiteNumber(player.creativity, 50) * 0.25),
    performance: clamp(35 + finiteNumber(player.stage, 45) * 0.25),
    popularity: clamp(playerPopularity * 0.7),
  };

  const teammateDefinitions: Array<{
    id: string;
    legacyId: string;
    name: string;
    role: Exclude<MemberRole, "leader">;
    belonging: number;
  }> = [
    {
      id: "legacy-lin-xia",
      legacyId: "vocal",
      name: "林夏",
      role: "leadGuitar",
      belonging: finiteNumber(relationships.vocal, 50),
    },
    {
      id: "legacy-zhou-hang",
      legacyId: "bass",
      name: "周航",
      role: "bass",
      belonging: finiteNumber(relationships.bass, 50),
    },
    {
      id: "legacy-tang-ye",
      legacyId: "drums",
      name: "唐野",
      role: "drums",
      belonging: finiteNumber(relationships.drums, 50),
    },
    {
      id: "legacy-keyboard",
      legacyId: "keyboard",
      name: "许澄",
      role: "keyboard",
      belonging: averageBelonging,
    },
  ];

  const members = [
    {
      id: "legacy-player",
      name: "主角",
      age,
      role: "leader",
      avatarId: "player-midnight",
      biography: "由旧版乐队生涯迁移而来。",
      quote: "换一间排练室，也要把这段路继续走下去。",
      traits: ["旧版存档"],
      stats: {
        professional: clamp(finiteNumber(player.technique, 50)),
        creativity: clamp(finiteNumber(player.creativity, 50)),
        performance: clamp(finiteNumber(player.stage, 45)),
        popularity: playerPopularity,
        belonging: averageBelonging,
      },
      isPlayer: true,
      status: "normal",
      hiddenTags: ["legacy-save-migrated"],
    },
    ...teammateDefinitions.map((member) => ({
      id: member.id,
      name: member.name,
      age,
      role: member.role,
      avatarId: member.id,
      biography: "由旧版固定成员资料迁移而来。",
      quote: "旧的履历还在，我们从这里继续。",
      traits: ["旧版成员"],
      stats: {
        ...sharedStats,
        belonging: clamp(member.belonging),
      },
      isPlayer: false,
      status: oldMemberStatus(memberStates, member.legacyId),
      hiddenTags: ["legacy-save-migrated"],
    })),
  ];

  const releases = Array.isArray(legacy.releases) ? legacy.releases : [];
  const releasedAlbums = releases.flatMap((release, index) => {
    if (!isRecord(release) || release.type !== "album") {
      return [];
    }
    const title = nonEmptyString(release.title, `旧版专辑 ${index + 1}`);
    const criticalScore = finiteNumber(release.criticalScore, 50);
    const quality = Math.round(clamp(criticalScore / 20, 0.5, 5) * 2) / 2;
    return [
      {
        id: nonEmptyString(release.id, `legacy-album-${index + 1}`),
        title,
        coverId: "legacy-cover",
        quality,
        releasedInMonth: Math.max(1, legacyMonthIndex(release.month) + 1),
        listeners: Math.max(0, Math.round(finiteNumber(release.sales, 0))),
        grossRevenue: 0,
        netRevenue: 0,
      },
    ];
  });

  const oldHistory = Array.isArray(legacy.history) ? legacy.history : [];
  const migratedHistory = oldHistory.flatMap((entry, index) => {
    if (!isRecord(entry)) {
      return [];
    }
    return [
      {
        id: `legacy-${nonEmptyString(entry.id, `history-${index + 1}`)}`,
        month: legacyMonthIndex(entry.month),
        type: legacyHistoryType(entry.type),
        title: nonEmptyString(entry.title, "旧版生涯记录"),
        description: nonEmptyString(entry.description, "从旧版存档迁移。"),
      },
    ];
  });

  const unlockedVenueLevel =
    basePopularity >= 30 && releasedAlbums.length > 0
      ? 3
      : basePopularity >= 10
        ? 2
        : 1;
  const ended = completedMonths >= 240;
  const createdAt =
    validTimestamp(input.createdAt) ??
    validTimestamp(input.updatedAt) ??
    new Date().toISOString();

  return {
    savedAt: validTimestamp(input.updatedAt) ?? validTimestamp(input.createdAt),
    state: {
      version: 2,
      id: `legacy-${seed.toString(16).padStart(8, "0")}`,
      createdAt,
      status: ended ? "ended" : "active",
      endingReason: ended ? "twentiethAnniversary" : null,
      endingSummary: null,
      rng: {
        seed,
        state: seed,
        draws: 0,
      },
      calendar: {
        completedMonths,
        year: Math.floor(completedMonths / 12) + 1,
        month: (completedMonths % 12) + 1,
        maxMonths: 240,
      },
      band: {
        name: bandName,
        genre: routeToGenre(route),
        basePopularity,
        funds,
        conflictPenalty: 0,
        temporaryTeamBonus: 0,
        publicInactivityMonths: 0,
        unlockedVenueLevel,
      },
      members,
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
      },
      activeAlbum: null,
      releasedAlbums,
      equipment: {
        guitar: "starter",
        pedals: "starter",
        amplifier: "starter",
      },
      activeContract: null,
      performanceRecords: [],
      performanceMilestones: {
        excellentLevel3: false,
        excellentLevel4: false,
      },
      financialCrisis: {
        active: false,
        monthsRemaining: 0,
        consecutiveNegativeMonths: 0,
      },
      belongingCrises: [],
      pendingEvent: null,
      eventCooldownMonths: 0,
      eventCooldowns: {},
      completedEventIds: [],
      scheduledEvents: [],
      eventHistory: [],
      history: [
        {
          id: "formation",
          month: 0,
          type: "milestone",
          title: "旧版乐队履历",
          description: `${bandName} 的旧版生涯已迁移到新版工作站。`,
        },
        ...migratedHistory,
        {
          id: "legacy-save-migration",
          month: currentMonth,
          type: "milestone",
          title: "存档迁移完成",
          description: "旧版路线、属性、专辑和履历已按新版规则安全转换。",
        },
      ],
    },
  };
}

function defaultCriticScoreFromQuality(quality: unknown): number {
  const numeric = finiteNumber(quality, 2.5);
  return Math.round(clamp(numeric * 1.8 + 0.6, 1, 10) * 10) / 10;
}

export function migrateV2State(input: unknown): MigrationCandidate | null {
  if (!isRecord(input)) {
    return null;
  }

  let rawState: unknown = input;
  let savedAt: string | undefined;

  if ("saveVersion" in input) {
    if (input.saveVersion !== 2 || !isRecord(input.state)) {
      return null;
    }
    rawState = input.state;
    savedAt = validTimestamp(input.savedAt);
  }

  if (!isRecord(rawState) || rawState.version !== 2) {
    return null;
  }

  const band = isRecord(rawState.band) ? rawState.band : null;
  const month = isRecord(rawState.month) ? rawState.month : null;
  if (!band || !month) {
    return null;
  }

  const activeAlbum =
    rawState.activeAlbum === null || rawState.activeAlbum === undefined
      ? null
      : isRecord(rawState.activeAlbum)
        ? {
            ...rawState.activeAlbum,
            direction: valueOrDefault(
              rawState.activeAlbum,
              "direction",
              "artistic",
            ),
            eventQualityDelta: valueOrDefault(
              rawState.activeAlbum,
              "eventQualityDelta",
              0,
            ),
          }
        : rawState.activeAlbum;

  const releasedAlbums = Array.isArray(rawState.releasedAlbums)
    ? rawState.releasedAlbums.map((entry) => {
        if (!isRecord(entry)) {
          return entry;
        }
        return {
          ...entry,
          direction: valueOrDefault(entry, "direction", "artistic"),
          criticScore: valueOrDefault(
            entry,
            "criticScore",
            defaultCriticScoreFromQuality(entry.quality),
          ),
          criticBlurb: valueOrDefault(
            entry,
            "criticBlurb",
            "早期存档迁移作品，在独立乐迷之间保留着稳定口碑。",
          ),
          royaltyMonthsRemaining: valueOrDefault(
            entry,
            "royaltyMonthsRemaining",
            0,
          ),
          totalRoyalties: valueOrDefault(entry, "totalRoyalties", 0),
        };
      })
    : rawState.releasedAlbums;

  return {
    savedAt,
    state: {
      ...rawState,
      version: 3,
      specialEndingMeta: valueOrDefault(rawState, "specialEndingMeta", null),
      band: {
        ...band,
        socialContacts: valueOrDefault(band, "socialContacts", 0),
        albumInspirationBonus: valueOrDefault(band, "albumInspirationBonus", 0),
      },
      month: {
        ...month,
        opportunitiesAcknowledged: valueOrDefault(
          month,
          "opportunitiesAcknowledged",
          false,
        ),
        activePerformance: valueOrDefault(month, "activePerformance", null),
      },
      activeAlbum,
      releasedAlbums,
    },
  };
}

export function migrateV1ToV3(input: unknown): MigrationCandidate | null {
  const v2 = migrateV1State(input);
  if (!v2) {
    return null;
  }
  const v3 = migrateV2State(v2.state);
  if (!v3) {
    return null;
  }
  return {
    savedAt: v3.savedAt ?? v2.savedAt,
    state: v3.state,
  };
}

export function migrateLegacyHeadToV3(
  input: unknown,
): MigrationCandidate | null {
  const v2 = migrateLegacyHeadSave(input);
  if (!v2) {
    return null;
  }
  const v3 = migrateV2State(v2.state);
  if (!v3) {
    return null;
  }
  return {
    savedAt: v2.savedAt ?? v3.savedAt,
    state: v3.state,
  };
}

/**
 * Losslessly upgrades a v3 envelope (`{ saveVersion: 3, savedAt, state }`) or
 * raw v3 GameState (`version: 3`) into the v4 (Stay for the Encore 3.0) state model.
 */
export function migrateV3State(input: unknown): MigrationCandidate | null {
  if (!isRecord(input)) {
    return null;
  }

  let rawState: unknown = input;
  let savedAt: string | undefined;

  if ("saveVersion" in input) {
    if (input.saveVersion !== 3 || !isRecord(input.state)) {
      return null;
    }
    rawState = input.state;
    savedAt = validTimestamp(input.savedAt);
  }

  if (!isRecord(rawState) || rawState.version !== 3) {
    return null;
  }

  const band = isRecord(rawState.band) ? rawState.band : null;
  const month = isRecord(rawState.month) ? rawState.month : null;
  const calendar = isRecord(rawState.calendar) ? rawState.calendar : null;
  const rawMembers = Array.isArray(rawState.members) ? rawState.members : null;
  if (!band || !month || !calendar || !rawMembers) {
    return null;
  }

  const completedMonths = Math.max(
    0,
    Math.min(240, Math.floor(finiteNumber(calendar.completedMonths, 0))),
  );
  const currentMonth = Math.min(240, completedMonths + 1);
  const currentEraId = getMusicEraForMonth(currentMonth).id;
  const genre: Genre = normalizeLegacyGenre(band.genre);

  // Extract v3 member stats to derive high-leverage CoreBandStats
  const profValues: number[] = [];
  const creValues: number[] = [];
  const popValues: number[] = [];
  const energyValues: number[] = [];
  let playerId = "player";

  const migratedMembers = rawMembers.map((entry) => {
    if (!isRecord(entry)) {
      return entry;
    }
    const rawStats = isRecord(entry.stats) ? entry.stats : {};
    const prof = clamp(finiteNumber(rawStats.professional, 50));
    const cre = clamp(finiteNumber(rawStats.creativity, 50));
    const pop = clamp(finiteNumber(rawStats.popularity, 10));
    const belonging = clamp(finiteNumber(rawStats.belonging, 55));

    profValues.push(prof);
    creValues.push(cre);
    popValues.push(pop);
    energyValues.push(v3StatusToEnergy(entry.status));

    const isPlayer = entry.isPlayer === true;
    const role: MemberRole =
      typeof entry.role === "string" &&
      VALID_ROLES.has(entry.role as MemberRole)
        ? (entry.role as MemberRole)
        : isPlayer
          ? "leader"
          : "leadGuitar";
    const memberId = nonEmptyString(entry.id, isPlayer ? "player" : role);
    if (isPlayer) {
      playerId = memberId;
    }

    const { stats: _droppedStats, status: _droppedStatus, ...rest } = entry;
    void _droppedStats;
    void _droppedStatus;
    return {
      ...rest,
      talentId: resolveMemberTalentId(memberId, role, isPlayer),
      bond: belonging,
      mood: v3StatusToMood(entry.status),
    };
  });

  const sortedCre = [...creValues].sort((a, b) => b - a);
  const creativity = roundToOneDecimal(
    clamp(
      (sortedCre[0] ?? 38) * 0.6 +
        (sortedCre[1] ?? sortedCre[0] ?? 38) * 0.3 +
        average(sortedCre) * 0.1,
    ),
  );
  const musicianship = roundToOneDecimal(
    clamp(
      profValues.length > 0
        ? average(profValues) * 0.7 + Math.min(...profValues) * 0.3
        : 38,
    ),
  );
  const basePopularity = clamp(finiteNumber(band.basePopularity, 5));
  const popularity = roundToOneDecimal(
    clamp(basePopularity * 0.75 + average(popValues) * 0.25),
  );
  const energy = Math.round(
    clamp(energyValues.length > 0 ? average(energyValues) : 85),
  );

  const rawReleasedAlbums = Array.isArray(rawState.releasedAlbums)
    ? rawState.releasedAlbums
    : [];
  const releasedWorks = rawReleasedAlbums.map((entry, index) => {
    if (!isRecord(entry)) {
      return entry;
    }
    const releasedInMonth = Math.max(
      1,
      Math.floor(finiteNumber(entry.releasedInMonth, 1)),
    );
    const criticScore = roundToOneDecimal(
      clamp(
        finiteNumber(
          entry.criticScore,
          defaultCriticScoreFromQuality(entry.quality),
        ),
        1,
        10,
      ),
    );
    const streams = Math.max(
      0,
      Math.round(finiteNumber(entry.listeners, 5_000)),
    );
    const blurb =
      typeof entry.criticBlurb === "string" && entry.criticBlurb.trim().length > 0
        ? entry.criticBlurb.trim()
        : "从早期版本迁移而来的乐队作品。";
    return {
      id: nonEmptyString(entry.id, `migrated-work-${index + 1}`),
      kind: "album" as const,
      title: nonEmptyString(entry.title, `早期专辑 ${index + 1}`),
      coverId: normalizeLegacyCoverId(
        nonEmptyString(entry.coverId, "indie-stage-light"),
      ),
      direction:
        entry.direction === "commercial" ||
        entry.direction === "artistic" ||
        entry.direction === "technical"
          ? entry.direction
          : ("artistic" as const),
      leadWriterMemberId: playerId,
      inspirationIds: [],
      inspirationNames: [],
      featuredSingleIds: [],
      releasedInMonth,
      eraId: getMusicEraForMonth(releasedInMonth).id,
      criticScore,
      chartPeak: null,
      chartLabel: "早期存档作品",
      comments: [
        {
          author: "独立乐评档案馆",
          stance: "critic" as const,
          text: blurb,
          likes: Math.max(12, Math.round(streams / 400)),
        },
      ],
      streams,
      grossRevenue: Math.round(finiteNumber(entry.grossRevenue, 0)),
      netRevenue: Math.round(finiteNumber(entry.netRevenue, 0)),
      royaltyMonthsRemaining: Math.max(
        0,
        Math.floor(finiteNumber(entry.royaltyMonthsRemaining, 0)),
      ),
      totalRoyalties: Math.max(
        0,
        Math.round(finiteNumber(entry.totalRoyalties, 0)),
      ),
      awardWon: null,
    };
  });

  const bestScore = releasedWorks.reduce((best, work) => {
    if (isRecord(work) && typeof work.criticScore === "number") {
      return Math.max(best, work.criticScore);
    }
    return best;
  }, 0);

  const reputation = roundToOneDecimal(
    clamp(
      (creativity + musicianship) * 0.25 +
        bestScore * 3.5 +
        Math.min(20, releasedWorks.length * 4),
    ),
  );

  const rawActiveAlbum = rawState.activeAlbum;
  const activeWork =
    rawActiveAlbum === null || rawActiveAlbum === undefined
      ? null
      : isRecord(rawActiveAlbum)
        ? {
            id: nonEmptyString(rawActiveAlbum.id, "migrated-active-work"),
            kind: "album" as const,
            workingTitle:
              typeof rawActiveAlbum.workingTitle === "string"
                ? rawActiveAlbum.workingTitle
                : "迁移中的专辑",
            direction:
              rawActiveAlbum.direction === "commercial" ||
              rawActiveAlbum.direction === "artistic" ||
              rawActiveAlbum.direction === "technical"
                ? rawActiveAlbum.direction
                : ("artistic" as const),
            leadWriterMemberId: playerId,
            inspirationIds: [],
            inspirationNames: [],
            featuredSingleIds: [],
            stepsCompleted: Math.round(
              clamp(
                Math.ceil(finiteNumber(rawActiveAlbum.progress, 25) / 25),
                1,
                4,
              ),
            ),
            totalSteps: 4 as const,
            eventQualityDelta: clamp(
              finiteNumber(rawActiveAlbum.eventQualityDelta, 0),
              -5,
              5,
            ),
            startedInMonth: Math.max(
              1,
              Math.floor(finiteNumber(rawActiveAlbum.startedInMonth, 1)),
            ),
          }
        : rawActiveAlbum;

  const performanceRecords = Array.isArray(rawState.performanceRecords)
    ? rawState.performanceRecords
    : [];
  const showsPlayed = performanceRecords.length;

  let rankLevel: BandRankLevel = 1;
  for (const rank of BAND_RANKS) {
    if (rank.level === 1) continue;
    const req = rank.requirements;
    if (
      popularity >= req.minPopularity &&
      reputation >= req.minReputation &&
      releasedWorks.length >= req.minReleasedWorks &&
      releasedWorks.length >= req.minReleasedAlbums &&
      bestScore >= req.minBestCriticScore &&
      showsPlayed >= req.minShowsPlayed &&
      req.minAwardsWon === 0
    ) {
      rankLevel = rank.level;
    } else {
      break;
    }
  }

  const rawRng = isRecord(rawState.rng) ? rawState.rng : null;
  const seed = rawRng ? finiteNumber(rawRng.seed, 42) : 42;
  const starter = createStarterInspiration(genre, createRng(seed));
  const inspirations =
    rawState.status === "ended" ? [] : [starter.item];

  const allTags = new Set<string>();
  for (const member of migratedMembers) {
    if (isRecord(member) && Array.isArray(member.hiddenTags)) {
      for (const tag of member.hiddenTags) {
        if (typeof tag === "string") allTags.add(tag);
      }
    }
  }

  const migratedHistory = Array.isArray(rawState.history)
    ? rawState.history.map((entry) => {
        if (!isRecord(entry)) return entry;
        return {
          ...entry,
          type: entry.type === "album" ? "work" : entry.type,
        };
      })
    : rawState.history;

  const rawEndingSummary = rawState.endingSummary;
  const migratedEndingSummary =
    rawEndingSummary === null || rawEndingSummary === undefined
      ? null
      : isRecord(rawEndingSummary)
        ? {
            title: nonEmptyString(rawEndingSummary.title, "自己的声音"),
            reason: rawEndingSummary.reason,
            tags: Array.isArray(rawEndingSummary.tags)
              ? rawEndingSummary.tags
              : [],
            representativeWorkId:
              typeof rawEndingSummary.representativeAlbumId === "string"
                ? rawEndingSummary.representativeAlbumId
                : null,
            keyPerformanceId:
              typeof rawEndingSummary.keyPerformanceId === "string"
                ? rawEndingSummary.keyPerformanceId
                : null,
            finalRankLevel: rankLevel,
            finalRankTitle: getBandRankByLevel(rankLevel).title,
            awardsWonCount: 0,
            memberSummaries: Array.isArray(rawEndingSummary.memberSummaries)
              ? rawEndingSummary.memberSummaries.map((item) => {
                  if (!isRecord(item)) return item;
                  return {
                    memberId: item.memberId,
                    name: item.name,
                    role: item.role,
                    headline: item.headline,
                    bond: clamp(
                      finiteNumber(item.bond ?? item.belonging, 50),
                    ),
                  };
                })
              : [],
            biography: nonEmptyString(
              rawEndingSummary.biography,
              "这段二十年的排练室记忆从旧版存档延续了下来。",
            ),
          }
        : rawEndingSummary;

  const funds = finiteNumber(band.funds, 10_000);
  const {
    activeAlbum: _droppedActiveAlbum,
    releasedAlbums: _droppedReleasedAlbums,
    ...restState
  } = rawState;
  void _droppedActiveAlbum;
  void _droppedReleasedAlbums;

  const {
    basePopularity: _droppedBasePop,
    albumInspirationBonus: _droppedInspBonus,
    ...restBand
  } = band;
  void _droppedBasePop;
  void _droppedInspBonus;

  return {
    savedAt,
    state: {
      ...restState,
      version: 4,
      endingSummary: migratedEndingSummary,
      band: {
        ...restBand,
        genre,
        creativity,
        musicianship,
        popularity,
        reputation,
        energy,
        socialContacts: clamp(finiteNumber(band.socialContacts, 5)),
        funds,
        rankLevel,
        currentEraId,
        inspirations,
        monthsSinceLastShow: Math.max(
          0,
          Math.floor(finiteNumber(band.publicInactivityMonths, 0)),
        ),
        catalogBuyoutActive: allTags.has("老歌版权已买断"),
        fundsAtYearStart: funds,
        groupChatLog: [],
        awardsHistory: [],
        lastRoutinePlan: [],
      },
      members: migratedMembers,
      month: {
        actionPointsRemaining: Math.min(
          3,
          Math.max(0, Math.floor(finiteNumber(month.actionPointsRemaining, 3))),
        ),
        usedActions: [],
        monthlySurpriseActions: [],
        usedSurpriseActionIds: [],
        hadPublicActivity: month.hadPublicActivity === true,
        feedback: [],
        groupChatMessage: null,
        eventPrepared: month.eventPrepared === true,
        opportunitiesPrepared: month.opportunitiesPrepared === true,
        opportunitiesAcknowledged: month.opportunitiesAcknowledged === true,
        performanceInvitations: Array.isArray(month.performanceInvitations)
          ? month.performanceInvitations
          : [],
        commercialOffers: Array.isArray(month.commercialOffers)
          ? month.commercialOffers
          : [],
        contractOffers: Array.isArray(month.contractOffers)
          ? month.contractOffers
          : [],
        activePerformance: valueOrDefault(month, "activePerformance", null),
        routineStepsExecuted: [],
      },
      activeWork,
      releasedWorks,
      pendingReleaseWorkId: null,
      pendingAnnualRecap: null,
      surpriseCooldowns: {},
      history: migratedHistory,
    },
  };
}

export function migrateV2ToV4(input: unknown): MigrationCandidate | null {
  const v3 = migrateV2State(input);
  if (!v3) {
    return null;
  }
  const v4 = migrateV3State(v3.state);
  if (!v4) {
    return null;
  }
  return {
    savedAt: v3.savedAt ?? v4.savedAt,
    state: v4.state,
  };
}

export function migrateV1ToV4(input: unknown): MigrationCandidate | null {
  const v3 = migrateV1ToV3(input);
  if (!v3) {
    return null;
  }
  const v4 = migrateV3State(v3.state);
  if (!v4) {
    return null;
  }
  return {
    savedAt: v3.savedAt ?? v4.savedAt,
    state: v4.state,
  };
}

export function migrateLegacyHeadToV4(
  input: unknown,
): MigrationCandidate | null {
  const v3 = migrateLegacyHeadToV3(input);
  if (!v3) {
    return null;
  }
  const v4 = migrateV3State(v3.state);
  if (!v4) {
    return null;
  }
  return {
    savedAt: v3.savedAt ?? v4.savedAt,
    state: v4.state,
  };
}
