import { summarizeBandChemistryBonuses } from "./chemistry";
import { MAX_ATTRIBUTE, MIN_ATTRIBUTE } from "./constants";
import {
  MEMBER_MOODS,
  type BandAttributes,
  type BandState,
  type Member,
  type MemberMood,
  type PerformanceRating,
} from "./types";

export function clamp(
  value: number,
  min = MIN_ATTRIBUTE,
  max = MAX_ATTRIBUTE,
): number {
  return Math.min(max, Math.max(min, value));
}

export function roundToOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/**
 * Applies a natural mastery curve to positive stat gains:
 * - 0..49: 100% punchy early-game growth
 * - 50..74: 65% mid-career growth (min +1)
 * - 75..89: 40% veteran growth (min +1)
 * - 90..100: 25% legend-tier growth (min +1 if rawDelta >= 2)
 * Negative deltas are applied directly without scaling.
 */
export function scalePositiveGrowth(current: number, rawDelta: number): number {
  if (rawDelta <= 0) {
    return rawDelta;
  }
  if (current < 40) {
    return rawDelta;
  }
  if (current < 60) {
    return Math.max(1, Math.round(rawDelta * 0.55));
  }
  if (current < 75) {
    return rawDelta >= 2 ? Math.max(1, Math.round(rawDelta * 0.35)) : 0;
  }
  if (current < 88) {
    return rawDelta >= 3 ? Math.max(1, Math.round(rawDelta * 0.25)) : 0;
  }
  return rawDelta >= 5 ? 1 : 0;
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function shiftMood(mood: MemberMood, improvementSteps: number): MemberMood {
  const currentIndex = MEMBER_MOODS.indexOf(mood);
  const nextIndex = clamp(
    currentIndex - improvementSteps,
    0,
    MEMBER_MOODS.length - 1,
  );
  return MEMBER_MOODS[nextIndex];
}

export function moodNumericModifier(mood: MemberMood): number {
  switch (mood) {
    case "hyped":
      return 4;
    case "steady":
      return 0;
    case "strained":
      return -3;
    case "burnt":
      return -6;
  }
}

export function averageMoodModifier(members: readonly Pick<Member, "mood">[]): number {
  return average(members.map((member) => moodNumericModifier(member.mood)));
}

export function energyNumericModifier(energy: number): number {
  if (energy >= 75) return 4;
  if (energy >= 50) return 0;
  if (energy >= 25) return -4;
  return -9;
}

export function calculateBandAttributes(
  members: readonly Pick<Member, "bond" | "mood" | "traits" | "isPlayer">[],
  band: Pick<
    BandState,
    | "creativity"
    | "musicianship"
    | "popularity"
    | "reputation"
    | "energy"
    | "socialContacts"
    | "funds"
    | "conflictPenalty"
    | "temporaryTeamBonus"
  >,
): BandAttributes {
  const bonds = members.map((member) => member.bond);
  const conflictReduction =
    summarizeBandChemistryBonuses(members).conflictReduction;
  const effectiveConflictPenalty =
    band.conflictPenalty * (1 - conflictReduction);
  const teamSpirit =
    members.length === 0
      ? clamp(band.temporaryTeamBonus - band.conflictPenalty)
      : clamp(
          average(bonds) - effectiveConflictPenalty + band.temporaryTeamBonus,
        );
  const moodBonus = averageMoodModifier(members);
  const stagecraft = clamp(
    band.musicianship * 0.5 +
      teamSpirit * 0.3 +
      band.reputation * 0.2 +
      moodBonus * 0.8 +
      energyNumericModifier(band.energy) * 0.6,
  );

  return {
    creativity: roundToOneDecimal(clamp(band.creativity)),
    musicianship: roundToOneDecimal(clamp(band.musicianship)),
    popularity: roundToOneDecimal(clamp(band.popularity)),
    reputation: roundToOneDecimal(clamp(band.reputation)),
    energy: roundToOneDecimal(clamp(band.energy)),
    socialContacts: roundToOneDecimal(clamp(band.socialContacts)),
    stagecraft: roundToOneDecimal(stagecraft),
    teamSpirit: roundToOneDecimal(teamSpirit),
    funds: band.funds,
  };
}

export const PERFORMANCE_RATING_ORDER: readonly PerformanceRating[] = [
  "accident",
  "barelyCompleted",
  "steady",
  "crowdIgnited",
  "legendary",
] as const;

export function performanceRatingFromDifference(
  difference: number,
): PerformanceRating {
  if (difference <= -20) return "accident";
  if (difference <= -6) return "barelyCompleted";
  if (difference <= 9) return "steady";
  if (difference <= 24) return "crowdIgnited";
  return "legendary";
}

export function shiftPerformanceRating(
  rating: PerformanceRating,
  delta: number,
): PerformanceRating {
  const index = PERFORMANCE_RATING_ORDER.indexOf(rating);
  const nextIndex = clamp(
    index + delta,
    0,
    PERFORMANCE_RATING_ORDER.length - 1,
  );
  return PERFORMANCE_RATING_ORDER[nextIndex];
}

export function performanceRatingLabel(rating: PerformanceRating): string {
  const labels: Record<PerformanceRating, string> = {
    accident: "演出事故",
    barelyCompleted: "勉强完成",
    steady: "稳定发挥",
    crowdIgnited: "全场沸腾",
    legendary: "传奇现场",
  };
  return labels[rating];
}

export function memberMoodLabel(mood: MemberMood): string {
  const labels: Record<MemberMood, string> = {
    hyped: "燃起来了",
    steady: "稳健在线",
    strained: "有些紧绷",
    burnt: "透支疲惫",
  };
  return labels[mood];
}
