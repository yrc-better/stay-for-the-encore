import {
  getBandRankByLevel,
  getMusicEraById,
  type BandRankDefinition,
  type MusicEraDefinition,
} from "../data/eras";
import type { MemberTalentProfile } from "../data/memberTalents";
import { getNextRankProgress, type NextBandRankProgress } from "./bandLadder";
import { calculateBandAttributes } from "./formulas";
import { getMemberTalent, summarizeTeamTalents, type TeamTalentSummary } from "./talents";
import type {
  BandAttributes,
  CoreActionId,
  CoreBandStats,
  GameState,
  Member,
} from "./types";

export function selectPlayer(state: GameState): Member {
  const player = state.members.find((member) => member.isPlayer);
  if (!player) {
    throw new Error("游戏状态中缺少主角");
  }
  return player;
}

export function selectTeammates(state: GameState): Member[] {
  return state.members.filter((member) => !member.isPlayer);
}

export function selectCoreBandStats(state: GameState): CoreBandStats {
  return {
    creativity: state.band.creativity,
    musicianship: state.band.musicianship,
    popularity: state.band.popularity,
    reputation: state.band.reputation,
    energy: state.band.energy,
    socialContacts: state.band.socialContacts,
    funds: state.band.funds,
  };
}

export function selectBandAttributes(state: GameState): BandAttributes {
  return calculateBandAttributes(state.members, state.band);
}

export function selectCurrentEra(state: GameState): MusicEraDefinition {
  return getMusicEraById(state.band.currentEraId);
}

export function selectBandRank(state: GameState): BandRankDefinition {
  return getBandRankByLevel(state.band.rankLevel);
}

export function selectNextBandRankProgress(
  state: GameState,
): NextBandRankProgress | null {
  return getNextRankProgress(state);
}

export function selectMemberTalent(
  member: Pick<Member, "talentId" | "role" | "isPlayer">,
): MemberTalentProfile {
  return getMemberTalent(member);
}

export function selectTeamTalentSummary(state: GameState): TeamTalentSummary {
  return summarizeTeamTalents(state.members);
}

export function selectAbsoluteMonth(state: GameState): number {
  return state.calendar.completedMonths + 1;
}

export function canUseAction(state: GameState, actionId: CoreActionId): boolean {
  return !state.month.usedActions.includes(actionId);
}
