import type { BandRankLevel, MusicEraId } from "../data/eras";

export type { BandRankLevel, MusicEraId };

export const GENRES = ["pop", "indie", "punk", "metal"] as const;
export type Genre = (typeof GENRES)[number];

export const MEMBER_ROLES = [
  "leader",
  "leadGuitar",
  "bass",
  "drums",
  "keyboard",
] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const MEMBER_MOODS = ["hyped", "steady", "strained", "burnt"] as const;
export type MemberMood = (typeof MEMBER_MOODS)[number];

export const CORE_BAND_STAT_KEYS = [
  "creativity",
  "musicianship",
  "popularity",
  "reputation",
  "energy",
  "socialContacts",
] as const;
export type CoreBandStatKey = (typeof CORE_BAND_STAT_KEYS)[number];

export const INSPIRATION_RARITIES = ["common", "rare", "epic"] as const;
export type InspirationRarity = (typeof INSPIRATION_RARITIES)[number];

export const INSPIRATION_SOURCES = [
  "rehearsal",
  "liveShow",
  "sideGig",
  "hangoutRest",
  "event",
  "surprise",
] as const;
export type InspirationSource = (typeof INSPIRATION_SOURCES)[number];

export const WORK_KINDS = ["single", "album"] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export const ALBUM_DIRECTIONS = ["commercial", "artistic", "technical"] as const;
export type AlbumDirection = (typeof ALBUM_DIRECTIONS)[number];

export type AlbumCoverTemplate =
  | "stage-light"
  | "city-noise"
  | "night-route"
  | "vinyl-ring"
  | "tape-collage"
  | "monolith";

export const CORE_ACTION_IDS = [
  "composeWork",
  "rehearsal",
  "liveShow",
  "promoteNetwork",
  "sideGig",
  "hangoutRest",
] as const;
export type CoreActionId = (typeof CORE_ACTION_IDS)[number];
export type ActionId = CoreActionId;

/** Legacy v3 member stat keys retained solely for legacy event effect translation. */
export const LEGACY_MEMBER_STAT_KEYS = [
  "professional",
  "creativity",
  "performance",
  "popularity",
  "belonging",
] as const;
export type LegacyMemberStatKey = (typeof LEGACY_MEMBER_STAT_KEYS)[number];

export interface LegacyMemberStats {
  professional: number;
  creativity: number;
  performance: number;
  popularity: number;
  belonging: number;
}

export interface MemberSeed {
  id: string;
  name: string;
  age: number;
  role: Exclude<MemberRole, "leader">;
  avatarId: string;
  biography: string;
  quote: string;
  traits: string[];
  talentId?: string;
  initialBond?: number;
  /** Optional v3 candidate stats used only as fallback initial bond/flavor hints. */
  stats?: LegacyMemberStats;
}

export interface ProtagonistSeed {
  id?: string;
  name: string;
  age?: number;
  avatarId: string;
}

export interface Member {
  id: string;
  name: string;
  age: number;
  role: MemberRole;
  isPlayer: boolean;
  avatarId: string;
  biography: string;
  quote: string;
  traits: string[];
  talentId: string;
  bond: number;
  mood: MemberMood;
  hiddenTags: string[];
}

export interface CoreBandStats {
  creativity: number;
  musicianship: number;
  popularity: number;
  reputation: number;
  energy: number;
  socialContacts: number;
  funds: number;
}

export interface BandAttributes extends CoreBandStats {
  stagecraft: number;
  teamSpirit: number;
}

export interface InspirationItem {
  instanceId: string;
  templateId: string;
  name: string;
  moodTag: string;
  rarity: InspirationRarity;
  acquiredMonth: number;
}

export interface ActiveWork {
  id: string;
  kind: WorkKind;
  workingTitle: string;
  direction: AlbumDirection;
  leadWriterMemberId: string;
  inspirationIds: string[];
  inspirationNames: string[];
  featuredSingleIds: string[];
  stepsCompleted: number;
  totalSteps: 2 | 4;
  eventQualityDelta: number;
  startedInMonth: number;
}

export type ReleaseCommentStance = "fan" | "casual" | "critic" | "hater";

export interface ReleaseComment {
  author: string;
  stance: ReleaseCommentStance;
  text: string;
  likes: number;
}

export interface ReleasedWork {
  id: string;
  kind: WorkKind;
  title: string;
  coverId: string;
  direction: AlbumDirection;
  leadWriterMemberId: string;
  inspirationIds: string[];
  inspirationNames: string[];
  featuredSingleIds: string[];
  releasedInMonth: number;
  eraId: MusicEraId;
  criticScore: number;
  chartPeak: number | null;
  chartLabel: string;
  comments: ReleaseComment[];
  streams: number;
  grossRevenue: number;
  netRevenue: number;
  royaltyMonthsRemaining: number;
  totalRoyalties: number;
  awardWon: string | null;
}

export type GroupChatCategory =
  | "hangout"
  | "releaseHit"
  | "lowMoney"
  | "annualRecap";

export interface GroupChatEntry {
  id: string;
  month: number;
  memberId: string;
  memberName: string;
  category: GroupChatCategory;
  text: string;
}

export interface AnnualAwardPrize {
  title: string;
  cashPrize: number;
  reputationBonus: number;
  popularityBonus: number;
}

export interface AnnualAwardSummary {
  year: number;
  worksReleasedCount: number;
  showsPlayedCount: number;
  bestWorkId: string | null;
  highlightComment: string | null;
  netIncomeThisYear: number;
  nominations: string[];
  awardWon: AnnualAwardPrize | null;
  teammateGroupQuote: {
    memberId: string;
    memberName: string;
    text: string;
  };
}

export interface SurpriseActionEffects {
  creativity?: number;
  musicianship?: number;
  popularity?: number;
  reputation?: number;
  socialContacts?: number;
  funds?: number;
  bondAll?: number;
  dropInspirationRarity?: InspirationRarity;
}

export interface SurpriseActionInstance {
  templateId: string;
  title: string;
  badge: string;
  description: string;
  apCost: 1 | 2;
  fundsCost: number;
  energyDelta: number;
  effects: SurpriseActionEffects;
  resultCopy: string;
}

export type RoutinePlanStep =
  | { type: "rehearsal" }
  | { type: "promoteNetwork"; mode: "promote" | "network" }
  | { type: "sideGig" }
  | { type: "hangoutRest" }
  | { type: "composeWork"; mode: "advance" };

export const PERFORMANCE_APPROACHES = [
  "steadySetlist",
  "promoteAlbum",
  "improvisedRisk",
] as const;
export type PerformanceApproach = (typeof PERFORMANCE_APPROACHES)[number];

export type LiveMomentCheckStat =
  | "musicianship"
  | "stagecraft"
  | "teamSpirit"
  | "equipment";

export interface LiveShowMomentOption {
  id: string;
  label: string;
  hint: string;
  checkStat: LiveMomentCheckStat;
  difficultyDelta: number;
  statusDelta: number;
  belongingDelta: number;
  popularityBonus: number;
}

export interface ActivePerformanceSession {
  plan: PerformancePlan;
  stage: "approach" | "moment" | "encore" | "settled";
  approach: PerformanceApproach | null;
  momentId: string | null;
  momentTitle: string | null;
  momentText: string | null;
  momentOptions: LiveShowMomentOption[];
  chosenMomentOptionId: string | null;
  momentOutcomeText: string | null;
  accumulatedDifferenceBonus: number;
  accumulatedPopularityBonus: number;
  accumulatedBelongingDelta: number;
  accumulatedStatusDelta: number;
  preliminaryDifference: number | null;
  preliminaryRating: PerformanceRating | null;
  encoreAttempted: boolean;
  encoreSucceeded: boolean | null;
}

export interface BandChemistryBonuses {
  albumCreativity?: number;
  albumMusicianship?: number;
  performanceCheck?: number;
  encoreBonus?: number;
  promotionPopularity?: number;
  conflictReduction?: number;
  teamBuildingBelonging?: number;
  socialContactsBonus?: number;
  statusRecoveryBonus?: number;
}

export interface BandChemistryTrait {
  id: string;
  name: string;
  description: string;
  triggerTags: string[];
  bonuses: BandChemistryBonuses;
}

export interface WeightedEventCandidate {
  id: string;
  weight: number;
}

export interface SpecialEndingMeta {
  title: string;
  summary: string;
}

export interface BandState extends CoreBandStats {
  name: string;
  genre: Genre;
  rankLevel: BandRankLevel;
  currentEraId: MusicEraId;
  inspirations: InspirationItem[];
  monthsSinceLastShow: number;
  publicInactivityMonths: number;
  unlockedVenueLevel: VenueLevel;
  conflictPenalty: number;
  temporaryTeamBonus: number;
  catalogBuyoutActive: boolean;
  fundsAtYearStart: number;
  groupChatLog: GroupChatEntry[];
  awardsHistory: AnnualAwardSummary[];
  lastRoutinePlan: RoutinePlanStep[];
}

export interface RngState {
  seed: number;
  state: number;
  draws: number;
}

export interface EffectRecord {
  target: string;
  label: string;
  amount: number;
  unit?: "point" | "currency" | "level" | "progress";
}

export interface ActionFeedback {
  actionId: CoreActionId | "surprise";
  surpriseTemplateId?: string;
  title: string;
  actionPointsSpent: number;
  effects: EffectRecord[];
  messages: string[];
  droppedInspiration?: InspirationItem | null;
  groupChat?: GroupChatEntry | null;
}

export interface CurrentMonthState {
  actionPointsRemaining: number;
  usedActions: CoreActionId[];
  monthlySurpriseActions: SurpriseActionInstance[];
  usedSurpriseActionIds: string[];
  hadPublicActivity: boolean;
  feedback: ActionFeedback[];
  groupChatMessage: GroupChatEntry | null;
  eventPrepared: boolean;
  opportunitiesPrepared: boolean;
  opportunitiesAcknowledged: boolean;
  performanceInvitations: PerformanceInvitation[];
  commercialOffers: CommercialOffer[];
  contractOffers: ContractOffer[];
  activePerformance: ActivePerformanceSession | null;
  routineStepsExecuted: RoutinePlanStep[];
}

export type EventMemberTarget =
  | "leader"
  | "all"
  | "randomBandmate"
  | Exclude<MemberRole, "leader">
  | `member:${string}`;

export type EventEffect =
  // Native v4 effects
  | {
      type: "funds";
      amount: number;
    }
  | {
      type: "coreStat";
      stat: CoreBandStatKey;
      amount: number;
      countsAsPublicActivity?: boolean;
    }
  | {
      type: "bond";
      target: EventMemberTarget;
      amount: number;
    }
  | {
      type: "mood";
      target: EventMemberTarget;
      mood: MemberMood;
    }
  | {
      type: "dropInspiration";
      rarity: InspirationRarity;
    }
  | {
      type: "workQuality";
      delta: 0.5 | -0.5;
    }
  | {
      type: "storyTag";
      operation: "add" | "remove";
      tag: string;
      target?: EventMemberTarget;
    }
  | {
      type: "triggerSpecialEnding";
      title: string;
      summary: string;
    }
  // Legacy v3 effects
  | {
      type: "basePopularity";
      amount: number;
      countsAsPublicActivity?: boolean;
    }
  | {
      type: "memberStat";
      target: EventMemberTarget;
      stat: LegacyMemberStatKey;
      amount: number;
    }
  | {
      type: "status";
      target: EventMemberTarget;
      direction: "improve" | "worsen";
      steps: 1 | 2;
    }
  | {
      type: "albumQuality";
      delta: 0.5 | -0.5;
    }
  | {
      type: "bandModifier";
      field:
        | "conflictPenalty"
        | "temporaryTeamBonus"
        | "socialContacts"
        | "albumInspirationBonus";
      amount: number;
    };

export interface EventOutcomeCandidate {
  id: string;
  weight: number;
  title: string;
  text: string;
  effects: readonly EventEffect[];
  nextEventId?: string;
  nextEventDelayMonths?: number;
}

export interface EventChoiceResolution {
  eventId: string;
  eventTitle: string;
  choiceId: string;
  choiceLabel: string;
  outcomes: readonly EventOutcomeCandidate[];
  repeatable?: boolean;
  cooldownMonths?: number;
  chainId?: string;
}

export interface EventHistoryEntry {
  eventId: string;
  month: number;
  choiceId: string;
  outcomeId: string;
}

export interface ScheduledEvent {
  eventId: string;
  dueMonth: number;
  chainId: string;
}

export type EventResolutionFailureCode =
  | "NO_PENDING_EVENT"
  | "EVENT_MISMATCH"
  | "NO_EVENT_OUTCOMES"
  | "GAME_ENDED";

export interface EventResolutionFailure {
  code: EventResolutionFailureCode;
  message: string;
}

export type EventResolutionResult =
  | {
      ok: true;
      state: GameState;
      record: EventHistoryEntry;
      droppedInspiration?: InspirationItem | null;
    }
  | {
      ok: false;
      state: GameState;
      error: EventResolutionFailure;
    };

export interface CalendarState {
  completedMonths: number;
  year: number;
  month: number;
  maxMonths: number;
}

export type EquipmentTier = "starter" | "advanced" | "professional" | "top";
export type EquipmentSlot = "guitar" | "pedals" | "amplifier";

export interface EquipmentState {
  guitar: EquipmentTier;
  pedals: EquipmentTier;
  amplifier: EquipmentTier;
}

export type VenueLevel = 1 | 2 | 3 | 4 | 5;

export interface PerformanceInvitation {
  id: string;
  venueId: string;
  venueName: string;
  title: string;
  venueLevel: VenueLevel;
  fee: number;
  basePopularity: number;
  actionPointCost: 2 | 3;
  difficulty: number;
  expiresAtMonth: number;
}

export interface PerformanceRecord {
  id: string;
  month: number;
  title: string;
  kind: "invited" | "selfOrganized";
  venueLevel: VenueLevel;
  rating: PerformanceRating;
  difference: number;
  grossPayment: number;
  upfrontCost: number;
  netPayment: number;
  popularityChange: number;
  excellent: boolean;
  encoreAttempted?: boolean;
  encoreSucceeded?: boolean;
}

export interface PerformanceMilestones {
  excellentLevel3: boolean;
  excellentLevel4: boolean;
}

export type CommercialOfferKind =
  | "brandPromotion"
  | "albumLicense"
  | "platformCampaign"
  | "customCommission";

export interface CommercialOffer {
  id: string;
  kind: CommercialOfferKind;
  title: string;
  description: string;
  payout: number;
  popularityGain: number;
  belongingChange: number;
  expiresAtMonth: number;
}

export type ContractKind = "independent" | "smallLabel" | "majorLabel";

export interface ContractOffer {
  id: string;
  kind: Exclude<ContractKind, "independent">;
  title: string;
  signingBonus: number;
  durationMonths: number;
  albumsRequired: number;
  expiresAtMonth: number;
}

export interface ActiveContract {
  kind: Exclude<ContractKind, "independent">;
  title: string;
  signingBonus: number;
  startedAtMonth: number;
  deadlineMonth: number;
  albumsRequired: number;
  albumsDelivered: number;
  productionCostMultiplier: number;
  revenueShare: number;
  promotionBonus: number;
}

export interface EndingMemberSummary {
  memberId: string;
  name: string;
  role: MemberRole;
  headline: string;
  bond: number;
}

export interface EndingSummary {
  title: string;
  reason: EndingReason;
  tags: string[];
  representativeWorkId: string | null;
  keyPerformanceId: string | null;
  finalRankLevel: BandRankLevel;
  finalRankTitle: string;
  awardsWonCount: number;
  memberSummaries: EndingMemberSummary[];
  biography: string;
}

export interface TimelineEntry {
  id: string;
  month: number;
  type:
    | "action"
    | "month"
    | "work"
    | "performance"
    | "milestone"
    | "event"
    | "contract"
    | "commercial"
    | "equipment"
    | "award"
    | "surprise";
  title: string;
  description: string;
}

export interface FinancialCrisisState {
  active: boolean;
  monthsRemaining: number;
  consecutiveNegativeMonths: number;
}

export interface BelongingCrisisState {
  memberId: string;
  monthsRemaining: number;
}

export type GameStatus = "active" | "ended";
export type EndingReason =
  | "twentiethAnniversary"
  | "memberBreakup"
  | "debtBreakup"
  | "playerEnded"
  | "specialStory";

export interface GameState {
  version: 4;
  id: string;
  createdAt: string;
  status: GameStatus;
  endingReason: EndingReason | null;
  endingSummary: EndingSummary | null;
  specialEndingMeta: SpecialEndingMeta | null;
  rng: RngState;
  calendar: CalendarState;
  band: BandState;
  members: Member[];
  month: CurrentMonthState;
  activeWork: ActiveWork | null;
  releasedWorks: ReleasedWork[];
  pendingReleaseWorkId: string | null;
  pendingAnnualRecap: AnnualAwardSummary | null;
  surpriseCooldowns: Record<string, number>;
  equipment: EquipmentState;
  activeContract: ActiveContract | null;
  performanceRecords: PerformanceRecord[];
  performanceMilestones: PerformanceMilestones;
  financialCrisis: FinancialCrisisState;
  belongingCrises: BelongingCrisisState[];
  pendingEvent: string | null;
  eventCooldownMonths: number;
  eventCooldowns: Record<string, number>;
  completedEventIds: string[];
  scheduledEvents: ScheduledEvent[];
  eventHistory: EventHistoryEntry[];
  history: TimelineEntry[];
}

export interface NewGameInput {
  bandName: string;
  genre: Genre;
  protagonist: ProtagonistSeed;
  selectedMembers: MemberSeed[];
  seed?: number;
  gameId?: string;
  createdAt?: string;
}

export interface StartWorkInput {
  kind: WorkKind;
  workingTitle?: string;
  direction: AlbumDirection;
  leadWriterMemberId: string;
  inspirationInstanceIds: string[];
  featuredSingleIds?: string[];
}

export interface ReleaseWorkInput {
  title: string;
  coverId: string;
}

export interface PerformancePlan {
  kind: "invited" | "selfOrganized";
  invitationId?: string;
  venueId?: string;
  venueLevel: VenueLevel;
  fee: number;
  basePopularity: number;
  upfrontCost?: number;
  actionPointCost?: 2 | 3;
  title?: string;
}

export type ActionCommand =
  | {
      type: "composeWork";
      mode: "start";
      input: StartWorkInput;
    }
  | {
      type: "composeWork";
      mode: "advance";
    }
  | {
      type: "rehearsal";
    }
  | {
      type: "liveShow";
      plan?: PerformancePlan;
    }
  | {
      type: "promoteNetwork";
      mode: "promote" | "network";
    }
  | {
      type: "sideGig";
    }
  | {
      type: "hangoutRest";
    };

export type DomainFailureCode =
  | "GAME_ENDED"
  | "ACTION_ALREADY_USED"
  | "NOT_ENOUGH_ACTION_POINTS"
  | "NOT_ENOUGH_FUNDS"
  | "MEMBER_NOT_FOUND"
  | "INVALID_TARGET"
  | "WORK_ALREADY_ACTIVE"
  | "NO_ACTIVE_WORK"
  | "WORK_NOT_READY"
  | "WORK_ALREADY_READY"
  | "WORK_DETAILS_REQUIRED"
  | "INVALID_INSPIRATION"
  | "SURPRISE_UNAVAILABLE"
  | "PERFORMANCE_IN_PROGRESS"
  | "NO_ACTIVE_PERFORMANCE"
  | "INVALID_PERFORMANCE_STAGE"
  | "NO_ROUTINE_PLAN"
  | "ROUTINE_BLOCKED"
  | "INVALID_COMMAND";

export interface DomainFailure {
  code: DomainFailureCode;
  message: string;
}

export type ActionExecution =
  | {
      ok: true;
      state: GameState;
      feedback: ActionFeedback;
    }
  | {
      ok: false;
      state: GameState;
      error: DomainFailure;
    };

export type WorkReleaseResult =
  | {
      ok: true;
      state: GameState;
      work: ReleasedWork;
      feedback: ActionFeedback;
    }
  | {
      ok: false;
      state: GameState;
      error: DomainFailure;
    };

export type RepeatRoutineResult =
  | {
      ok: true;
      state: GameState;
      executedSteps: number;
      advancedMonth: boolean;
      monthSummary: MonthSummary | null;
      stoppedReason: string | null;
    }
  | {
      ok: false;
      state: GameState;
      error: DomainFailure;
    };

export type PerformanceRating =
  | "accident"
  | "barelyCompleted"
  | "steady"
  | "crowdIgnited"
  | "legendary";

export interface MonthSummary {
  completedMonth: number;
  unusedActionPoints: number;
  operatingCost: number;
  operatingTierLabel: string;
  royaltyIncome: number;
  eraTransitionTitle: string | null;
  energyRecoveredBy: number;
  popularityDecay: number;
  fundsBeforeSettlement: number;
  fundsAfterSettlement: number;
  autoSaveDue: boolean;
  gameEnded: boolean;
  contractMessage: string | null;
  newRankLevel: BandRankLevel | null;
  newVenueLevel: VenueLevel | null;
  annualAwardSummary: AnnualAwardSummary | null;
}

export interface MonthAdvanceResult {
  state: GameState;
  summary: MonthSummary;
}
