import { z } from "zod";
import { BAND_RANK_LEVELS, MUSIC_ERA_IDS } from "../data/eras";
import {
  ALBUM_DIRECTIONS,
  CORE_ACTION_IDS,
  GENRES,
  INSPIRATION_RARITIES,
  MEMBER_MOODS,
  MEMBER_ROLES,
  PERFORMANCE_APPROACHES,
  WORK_KINDS,
  type GameState,
} from "../domain/types";

const boundedAttribute = z.number().min(0).max(100);
const nonEmptyString = z.string().min(1);
const nonNegativeInteger = z.number().int().nonnegative();
const positiveInteger = z.number().int().positive();
const venueLevelSchema = z.number().int().min(1).max(5);
const bandRankLevelSchema = z.union([
  z.literal(BAND_RANK_LEVELS[0]),
  z.literal(BAND_RANK_LEVELS[1]),
  z.literal(BAND_RANK_LEVELS[2]),
  z.literal(BAND_RANK_LEVELS[3]),
  z.literal(BAND_RANK_LEVELS[4]),
  z.literal(BAND_RANK_LEVELS[5]),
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

const genreSchema = z.preprocess((value) => {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (LEGACY_GENRE_ALIASES.has(normalized)) {
      return "indie";
    }
  }
  return value;
}, z.enum(GENRES));

const coverIdSchema = z.preprocess((value) => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    const match = LEGACY_COVER_PREFIX_RE.exec(trimmed);
    if (match) {
      return `indie-${match[1].toLowerCase()}`;
    }
  }
  return value;
}, nonEmptyString);

const musicEraIdSchema = z.enum(MUSIC_ERA_IDS);
const albumDirectionSchema = z.enum(ALBUM_DIRECTIONS);
const workKindSchema = z.enum(WORK_KINDS);
const inspirationRaritySchema = z.enum(INSPIRATION_RARITIES);
const memberMoodSchema = z.enum(MEMBER_MOODS);
const coreActionIdSchema = z.enum(CORE_ACTION_IDS);
const performanceApproachSchema = z.enum(PERFORMANCE_APPROACHES);
const endingReasonSchema = z.enum([
  "twentiethAnniversary",
  "memberBreakup",
  "debtBreakup",
  "playerEnded",
  "specialStory",
]);
const performanceRatingSchema = z.enum([
  "accident",
  "barelyCompleted",
  "steady",
  "crowdIgnited",
  "legendary",
]);
const timestampSchema = nonEmptyString.refine(
  (value) => !Number.isNaN(Date.parse(value)),
  "时间戳格式无效",
);

const memberSchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    age: nonNegativeInteger,
    role: z.enum(MEMBER_ROLES),
    isPlayer: z.boolean(),
    avatarId: z.string(),
    biography: z.string(),
    quote: z.string(),
    traits: z.array(z.string()),
    talentId: nonEmptyString,
    bond: boundedAttribute,
    mood: memberMoodSchema,
    hiddenTags: z.array(z.string()),
  })
  .strict();

const inspirationItemSchema = z
  .object({
    instanceId: nonEmptyString,
    templateId: nonEmptyString,
    name: nonEmptyString,
    moodTag: nonEmptyString,
    rarity: inspirationRaritySchema,
    acquiredMonth: positiveInteger,
  })
  .strict();

const groupChatEntrySchema = z
  .object({
    id: nonEmptyString,
    month: positiveInteger,
    memberId: nonEmptyString,
    memberName: nonEmptyString,
    category: z.enum(["hangout", "releaseHit", "lowMoney", "annualRecap"]),
    text: nonEmptyString,
  })
  .strict();

const annualAwardPrizeSchema = z
  .object({
    title: nonEmptyString,
    cashPrize: nonNegativeInteger,
    reputationBonus: nonNegativeInteger,
    popularityBonus: nonNegativeInteger,
  })
  .strict();

const annualAwardSummarySchema = z
  .object({
    year: positiveInteger,
    worksReleasedCount: nonNegativeInteger,
    showsPlayedCount: nonNegativeInteger,
    bestWorkId: nonEmptyString.nullable(),
    highlightComment: z.string().nullable(),
    netIncomeThisYear: z.number(),
    nominations: z.array(nonEmptyString),
    awardWon: annualAwardPrizeSchema.nullable(),
    teammateGroupQuote: z
      .object({
        memberId: nonEmptyString,
        memberName: nonEmptyString,
        text: nonEmptyString,
      })
      .strict(),
  })
  .strict();

const routinePlanStepSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rehearsal") }).strict(),
  z
    .object({
      type: z.literal("promoteNetwork"),
      mode: z.enum(["promote", "network"]),
    })
    .strict(),
  z.object({ type: z.literal("sideGig") }).strict(),
  z.object({ type: z.literal("hangoutRest") }).strict(),
  z
    .object({
      type: z.literal("composeWork"),
      mode: z.literal("advance"),
    })
    .strict(),
]);

const surpriseActionEffectsSchema = z
  .object({
    creativity: z.number().optional(),
    musicianship: z.number().optional(),
    popularity: z.number().optional(),
    reputation: z.number().optional(),
    socialContacts: z.number().optional(),
    funds: z.number().optional(),
    bondAll: z.number().optional(),
    dropInspirationRarity: inspirationRaritySchema.optional(),
  })
  .strict();

const surpriseActionInstanceSchema = z
  .object({
    templateId: nonEmptyString,
    title: nonEmptyString,
    badge: nonEmptyString,
    description: z.string(),
    apCost: z.union([z.literal(1), z.literal(2)]),
    fundsCost: nonNegativeInteger,
    energyDelta: z.number(),
    effects: surpriseActionEffectsSchema,
    resultCopy: z.string(),
  })
  .strict();

const effectRecordSchema = z
  .object({
    target: z.string(),
    label: z.string(),
    amount: z.number(),
    unit: z.enum(["point", "currency", "level", "progress"]).optional(),
  })
  .strict();

const actionFeedbackSchema = z
  .object({
    actionId: z.union([coreActionIdSchema, z.literal("surprise")]),
    surpriseTemplateId: nonEmptyString.optional(),
    title: z.string(),
    actionPointsSpent: z.number().int().min(0).max(3),
    effects: z.array(effectRecordSchema),
    messages: z.array(z.string()),
    droppedInspiration: inspirationItemSchema.nullable().optional(),
    groupChat: groupChatEntrySchema.nullable().optional(),
  })
  .strict();

const performancePlanSchema = z
  .object({
    kind: z.enum(["invited", "selfOrganized"]),
    invitationId: z.string().optional(),
    venueId: z.string().optional(),
    venueLevel: venueLevelSchema,
    fee: z.number().int().nonnegative(),
    basePopularity: z.number().nonnegative(),
    upfrontCost: z.number().int().nonnegative().optional(),
    actionPointCost: z.union([z.literal(2), z.literal(3)]).optional(),
    title: z.string().optional(),
  })
  .strict();

const liveShowMomentOptionSchema = z
  .object({
    id: nonEmptyString,
    label: nonEmptyString,
    hint: z.string(),
    checkStat: z.enum(["musicianship", "stagecraft", "teamSpirit", "equipment"]),
    difficultyDelta: z.number(),
    statusDelta: z.number().int(),
    belongingDelta: z.number().int(),
    popularityBonus: z.number().int(),
  })
  .strict();

const activePerformanceSessionSchema = z
  .object({
    plan: performancePlanSchema,
    stage: z.enum(["approach", "moment", "encore", "settled"]),
    approach: performanceApproachSchema.nullable(),
    momentId: z.string().nullable(),
    momentTitle: z.string().nullable(),
    momentText: z.string().nullable(),
    momentOptions: z.array(liveShowMomentOptionSchema),
    chosenMomentOptionId: z.string().nullable(),
    momentOutcomeText: z.string().nullable(),
    accumulatedDifferenceBonus: z.number(),
    accumulatedPopularityBonus: z.number(),
    accumulatedBelongingDelta: z.number(),
    accumulatedStatusDelta: z.number(),
    preliminaryDifference: z.number().nullable(),
    preliminaryRating: performanceRatingSchema.nullable(),
    encoreAttempted: z.boolean(),
    encoreSucceeded: z.boolean().nullable(),
  })
  .strict();

const activeWorkSchema = z
  .object({
    id: nonEmptyString,
    kind: workKindSchema,
    workingTitle: z.string(),
    direction: albumDirectionSchema,
    leadWriterMemberId: nonEmptyString,
    inspirationIds: z.array(nonEmptyString).max(3),
    inspirationNames: z.array(nonEmptyString).max(3),
    featuredSingleIds: z.array(nonEmptyString).max(2),
    stepsCompleted: z.number().int().min(1).max(4),
    totalSteps: z.union([z.literal(2), z.literal(4)]),
    eventQualityDelta: z.number().min(-5).max(5),
    startedInMonth: positiveInteger,
  })
  .strict();

const releaseCommentSchema = z
  .object({
    author: nonEmptyString,
    stance: z.enum(["fan", "casual", "critic", "hater"]),
    text: nonEmptyString,
    likes: nonNegativeInteger,
  })
  .strict();

const releasedWorkSchema = z
  .object({
    id: nonEmptyString,
    kind: workKindSchema,
    title: nonEmptyString,
    coverId: coverIdSchema,
    direction: albumDirectionSchema,
    leadWriterMemberId: nonEmptyString,
    inspirationIds: z.array(nonEmptyString),
    inspirationNames: z.array(nonEmptyString),
    featuredSingleIds: z.array(nonEmptyString),
    releasedInMonth: positiveInteger,
    eraId: musicEraIdSchema,
    criticScore: z.number().min(1).max(10),
    chartPeak: z.number().int().min(1).max(50).nullable(),
    chartLabel: z.string(),
    comments: z.array(releaseCommentSchema),
    streams: nonNegativeInteger,
    grossRevenue: z.number().int(),
    netRevenue: z.number().int(),
    royaltyMonthsRemaining: nonNegativeInteger,
    totalRoyalties: nonNegativeInteger,
    awardWon: z.string().nullable(),
  })
  .strict();

const eventHistoryEntrySchema = z
  .object({
    eventId: nonEmptyString,
    month: positiveInteger,
    choiceId: nonEmptyString,
    outcomeId: nonEmptyString,
  })
  .strict();

const scheduledEventSchema = z
  .object({
    eventId: nonEmptyString,
    dueMonth: positiveInteger,
    chainId: nonEmptyString,
  })
  .strict();

const equipmentSchema = z
  .object({
    guitar: z.enum(["starter", "advanced", "professional", "top"]),
    pedals: z.enum(["starter", "advanced", "professional", "top"]),
    amplifier: z.enum(["starter", "advanced", "professional", "top"]),
  })
  .strict();

const performanceInvitationSchema = z
  .object({
    id: nonEmptyString,
    venueId: nonEmptyString,
    venueName: nonEmptyString,
    title: nonEmptyString,
    venueLevel: venueLevelSchema,
    fee: z.number().int().nonnegative(),
    basePopularity: z.number().nonnegative(),
    actionPointCost: z.union([z.literal(2), z.literal(3)]),
    difficulty: z.number(),
    expiresAtMonth: positiveInteger,
  })
  .strict();

const performanceRecordSchema = z
  .object({
    id: nonEmptyString,
    month: positiveInteger,
    title: nonEmptyString,
    kind: z.enum(["invited", "selfOrganized"]),
    venueLevel: venueLevelSchema,
    rating: performanceRatingSchema,
    difference: z.number(),
    grossPayment: z.number().int().nonnegative(),
    upfrontCost: z.number().int().nonnegative(),
    netPayment: z.number().int(),
    popularityChange: z.number(),
    excellent: z.boolean(),
    encoreAttempted: z.boolean().optional(),
    encoreSucceeded: z.boolean().optional(),
  })
  .strict();

const commercialOfferSchema = z
  .object({
    id: nonEmptyString,
    kind: z.enum([
      "brandPromotion",
      "albumLicense",
      "platformCampaign",
      "customCommission",
    ]),
    title: nonEmptyString,
    description: z.string(),
    payout: z.number().int().nonnegative(),
    popularityGain: z.number(),
    belongingChange: z.number(),
    expiresAtMonth: positiveInteger,
  })
  .strict();

const contractOfferSchema = z
  .object({
    id: nonEmptyString,
    kind: z.enum(["smallLabel", "majorLabel"]),
    title: nonEmptyString,
    signingBonus: z.number().int().nonnegative(),
    durationMonths: positiveInteger,
    albumsRequired: positiveInteger,
    expiresAtMonth: positiveInteger,
  })
  .strict();

const activeContractSchema = z
  .object({
    kind: z.enum(["smallLabel", "majorLabel"]),
    title: nonEmptyString,
    signingBonus: z.number().int().nonnegative(),
    startedAtMonth: positiveInteger,
    deadlineMonth: positiveInteger,
    albumsRequired: positiveInteger,
    albumsDelivered: nonNegativeInteger,
    productionCostMultiplier: z.number().min(0).max(1),
    revenueShare: z.number().min(0).max(1),
    promotionBonus: z.number().nonnegative(),
  })
  .strict();

const endingMemberSummarySchema = z
  .object({
    memberId: nonEmptyString,
    name: nonEmptyString,
    role: z.enum(MEMBER_ROLES),
    headline: nonEmptyString,
    bond: boundedAttribute,
  })
  .strict();

const endingSummarySchema = z
  .object({
    title: nonEmptyString,
    reason: endingReasonSchema,
    tags: z.array(z.string()),
    representativeWorkId: z.string().nullable(),
    keyPerformanceId: z.string().nullable(),
    finalRankLevel: bandRankLevelSchema,
    finalRankTitle: nonEmptyString,
    awardsWonCount: nonNegativeInteger,
    memberSummaries: z.array(endingMemberSummarySchema),
    biography: nonEmptyString,
  })
  .strict();

const specialEndingMetaSchema = z
  .object({
    title: nonEmptyString,
    summary: z.string(),
  })
  .strict();

const timelineEntrySchema = z
  .object({
    id: nonEmptyString,
    month: nonNegativeInteger,
    type: z.enum([
      "action",
      "month",
      "work",
      "performance",
      "milestone",
      "event",
      "contract",
      "commercial",
      "equipment",
      "award",
      "surprise",
    ]),
    title: z.string(),
    description: z.string(),
  })
  .strict();

const gameStateObjectSchema = z
  .object({
    version: z.literal(4),
    id: nonEmptyString,
    createdAt: timestampSchema,
    status: z.enum(["active", "ended"]),
    endingReason: endingReasonSchema.nullable(),
    endingSummary: endingSummarySchema.nullable(),
    specialEndingMeta: specialEndingMetaSchema.nullable(),
    rng: z
      .object({
        seed: z.number().int().min(0).max(0xffff_ffff),
        state: z.number().int().min(0).max(0xffff_ffff),
        draws: nonNegativeInteger,
      })
      .strict(),
    calendar: z
      .object({
        completedMonths: z.number().int().min(0).max(240),
        year: positiveInteger,
        month: z.number().int().min(1).max(12),
        maxMonths: positiveInteger,
      })
      .strict(),
    band: z
      .object({
        name: nonEmptyString,
        genre: genreSchema,
        creativity: boundedAttribute,
        musicianship: boundedAttribute,
        popularity: boundedAttribute,
        reputation: boundedAttribute,
        energy: boundedAttribute,
        socialContacts: boundedAttribute,
        funds: z.number(),
        rankLevel: bandRankLevelSchema,
        currentEraId: musicEraIdSchema,
        inspirations: z.array(inspirationItemSchema).max(8),
        monthsSinceLastShow: nonNegativeInteger,
        publicInactivityMonths: nonNegativeInteger,
        unlockedVenueLevel: venueLevelSchema,
        conflictPenalty: z.number().nonnegative(),
        temporaryTeamBonus: z.number(),
        catalogBuyoutActive: z.boolean(),
        fundsAtYearStart: z.number(),
        groupChatLog: z.array(groupChatEntrySchema).max(40),
        awardsHistory: z.array(annualAwardSummarySchema),
        lastRoutinePlan: z.array(routinePlanStepSchema),
      })
      .strict(),
    members: z.array(memberSchema).length(5),
    month: z
      .object({
        actionPointsRemaining: z.number().int().min(0).max(3),
        usedActions: z.array(coreActionIdSchema),
        monthlySurpriseActions: z.array(surpriseActionInstanceSchema).max(2),
        usedSurpriseActionIds: z.array(nonEmptyString),
        hadPublicActivity: z.boolean(),
        feedback: z.array(actionFeedbackSchema),
        groupChatMessage: groupChatEntrySchema.nullable(),
        eventPrepared: z.boolean(),
        opportunitiesPrepared: z.boolean(),
        opportunitiesAcknowledged: z.boolean().default(false),
        performanceInvitations: z.array(performanceInvitationSchema),
        commercialOffers: z.array(commercialOfferSchema),
        contractOffers: z.array(contractOfferSchema),
        activePerformance: activePerformanceSessionSchema.nullable(),
        routineStepsExecuted: z.array(routinePlanStepSchema),
      })
      .strict(),
    activeWork: activeWorkSchema.nullable(),
    releasedWorks: z.array(releasedWorkSchema),
    pendingReleaseWorkId: nonEmptyString.nullable(),
    pendingAnnualRecap: annualAwardSummarySchema.nullable(),
    surpriseCooldowns: z.record(nonEmptyString, nonNegativeInteger),
    equipment: equipmentSchema,
    activeContract: activeContractSchema.nullable(),
    performanceRecords: z.array(performanceRecordSchema),
    performanceMilestones: z
      .object({
        excellentLevel3: z.boolean(),
        excellentLevel4: z.boolean(),
      })
      .strict(),
    financialCrisis: z
      .object({
        active: z.boolean(),
        monthsRemaining: nonNegativeInteger,
        consecutiveNegativeMonths: nonNegativeInteger,
      })
      .strict(),
    belongingCrises: z.array(
      z
        .object({
          memberId: nonEmptyString,
          monthsRemaining: positiveInteger,
        })
        .strict(),
    ),
    pendingEvent: nonEmptyString.nullable(),
    eventCooldownMonths: nonNegativeInteger,
    eventCooldowns: z.record(nonEmptyString, nonNegativeInteger),
    completedEventIds: z.array(nonEmptyString),
    scheduledEvents: z.array(scheduledEventSchema),
    eventHistory: z.array(eventHistoryEntrySchema),
    history: z.array(timelineEntrySchema),
  })
  .strict();

export const gameStateSchema = gameStateObjectSchema.superRefine(
  (state, context) => {
    const players = state.members.filter((member) => member.isPlayer);
    if (players.length !== 1) {
      context.addIssue({
        code: "custom",
        path: ["members"],
        message: "存档必须且只能包含一名主角",
      });
    } else if (players[0].role !== "leader") {
      context.addIssue({
        code: "custom",
        path: ["members"],
        message: "主角必须担任队长、吉他手兼主唱",
      });
    }

    const ids = state.members.map((member) => member.id);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        path: ["members"],
        message: "成员 ID 不能重复",
      });
    }

    for (const role of MEMBER_ROLES) {
      if (state.members.filter((member) => member.role === role).length !== 1) {
        context.addIssue({
          code: "custom",
          path: ["members"],
          message: `成员阵容必须且只能包含一名 ${role}`,
        });
      }
    }
  },
);

export const saveEnvelopeSchema = z
  .object({
    saveVersion: z.literal(4),
    savedAt: timestampSchema,
    state: gameStateSchema,
  })
  .strict();

export type SaveEnvelope = z.infer<typeof saveEnvelopeSchema>;

export function parseGameState(input: unknown): GameState {
  return gameStateSchema.parse(input) as GameState;
}
