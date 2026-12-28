export type GenreId = "indie";

export type AlbumDirection = "commercial" | "artistic" | "technical";

export type RecruitableRole =
  | "leadGuitar"
  | "bass"
  | "drums"
  | "keyboard";

export type MemberStatKey =
  | "professional"
  | "creation"
  | "performance"
  | "heat"
  | "belonging";

export interface MemberStats {
  professional: number;
  creation: number;
  performance: number;
  heat: number;
  belonging: number;
}

export type CoreBandStatKey =
  | "creativity"
  | "musicianship"
  | "popularity"
  | "reputation"
  | "energy"
  | "socialContacts";

export type MemberMood = "hyped" | "steady" | "strained" | "burnt";

export type InspirationRarity = "common" | "rare" | "epic";

export interface PortraitPlaceholder {
  background: string;
  foreground: string;
  monogram: string;
}

export interface PortraitResource {
  alt: string;
  /**
   * Production asset path. Clients retain `placeholder` only as a defensive
   * fallback for offline caches or failed image requests.
   */
  futureAssetPath: string;
  available: boolean;
  placeholder: PortraitPlaceholder;
  artDirection: string;
}

export interface GenreContent {
  id: GenreId;
  label: string;
  englishLabel: string;
  tagline: string;
  description: string;
  openingLine: string;
  accentColor: string;
  accentSoftColor: string;
  audienceTone: string;
  hiddenModifiers: {
    promotionPopularityBonus: number;
    albumCreationCheckBonus: number;
    albumArrangementPlayingBonus: number;
    performanceCheckBonus: number;
    performancePlayingBonus: number;
    commercialEventWeightMultiplier: number;
    negativeExtraWeightBonus: number;
  };
}

export interface PlayerAvatarContent {
  id: string;
  label: string;
  description: string;
  portrait: PortraitResource;
}

export interface PersonalityTag {
  id: string;
  label: string;
}

export interface CandidateContent {
  id: string;
  role: RecruitableRole;
  name: string;
  age: number;
  biography: string;
  quote: string;
  tags: readonly PersonalityTag[];
  stats: MemberStats;
  portrait: PortraitResource;
}

export type ActionCategory = "creation" | "stage" | "management";

export type CoreActionId =
  | "composeWork"
  | "rehearsal"
  | "liveShow"
  | "promoteNetwork"
  | "sideGig"
  | "hangoutRest";

export type ActionId = CoreActionId;

export interface ActionCostOption {
  id: string;
  label: string;
  actionPoints: number;
  money?: number;
  energyDelta?: number;
  effectPreview: string;
  statePreview?: string;
}

export interface ActionContent {
  id: CoreActionId;
  category: ActionCategory;
  label: string;
  shortLabel: string;
  description: string;
  actionPoints: number | readonly number[];
  energyDelta?: number;
  moneyCost?: number;
  oncePerMonth: true;
  costOptions?: readonly ActionCostOption[];
  fixedEffectPreview: readonly string[];
  statePreview?: string;
  availabilityHint?: string;
}

export interface VenueContent {
  id: string;
  level: 1;
  name: string;
  kind: string;
  district: string;
  description: string;
  difficulty: 30;
  invitationFeeRange: readonly [number, number];
  basePopularityGain: 1;
  selfHosted: {
    available: true;
    upfrontCost: 2000;
    stableRevenue: 3000;
  };
  posterAccent: string;
}

export type EventPool =
  | "member"
  | "album"
  | "performance"
  | "equipment"
  | "publicOpinion"
  | "industry"
  | "life"
  | "genre";

export type EventEffectTarget =
  | "leader"
  | "all"
  | "randomBandmate"
  | RecruitableRole;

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
      target: EventEffectTarget;
      amount: number;
    }
  | {
      type: "mood";
      target: EventEffectTarget;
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
      target?: EventEffectTarget;
    }
  | {
      type: "triggerSpecialEnding";
      title: string;
      summary: string;
    }
  // Legacy v3 effects (supported natively by v4 domain executor)
  | {
      type: "basePopularity";
      amount: number;
      countsAsPublicActivity?: boolean;
    }
  | {
      type: "memberStat";
      target: EventEffectTarget;
      stat: MemberStatKey;
      amount: number;
    }
  | {
      type: "status";
      target: EventEffectTarget;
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

export interface EventOutcome {
  id: string;
  weight: number;
  tone: "positive" | "negative" | "neutral";
  title: string;
  text: string;
  effects: readonly EventEffect[];
  nextEventId?: string;
  nextEventDelayMonths?: number;
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  outcomes: readonly EventOutcome[];
}

export interface EventContent {
  id: string;
  pool: EventPool;
  title: string;
  text: string;
  genres?: readonly GenreId[];
  minMonth?: number;
  maxMonth?: number;
  minPopularity?: number;
  maxPopularity?: number;
  minReleasedAlbums?: number;
  minReleasedWorks?: number;
  minVenueLevel?: 1 | 2 | 3 | 4 | 5;
  requiresMemberIds?: readonly string[];
  requiresTags?: readonly string[];
  excludesTags?: readonly string[];
  requiresActiveAlbum?: boolean;
  requiresActiveWork?: boolean;
  once?: boolean;
  cooldownMonths?: number;
  chainId?: string;
  weight?: number;
  choices: readonly EventChoice[];
}

export interface GenreNameSuggestions {
  bandNames: readonly string[];
  albumNames: readonly string[];
}
