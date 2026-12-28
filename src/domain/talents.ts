import {
  MEMBER_TALENTS,
  type MemberTalentProfile,
} from "../data/memberTalents";
import { MAX_GROUP_CHAT_LOG } from "./constants";
import { randomInteger } from "./rng";
import type {
  GameState,
  GroupChatCategory,
  GroupChatEntry,
  Member,
  MemberRole,
} from "./types";

const ROLE_FALLBACK_TALENT_ID: Readonly<Record<MemberRole, string>> = {
  leader: "player",
  leadGuitar: "gu-yanchuan",
  bass: "xu-zhiyao",
  drums: "wei-xingzhi",
  keyboard: "chen-xingyao",
};

export const MEMBER_TALENTS_BY_ID: Readonly<
  Record<string, MemberTalentProfile>
> = Object.fromEntries(
  MEMBER_TALENTS.map((profile) => [profile.memberId, profile]),
);

export function resolveMemberTalentId(
  rawId: string | undefined,
  role: MemberRole,
  isPlayer: boolean,
): string {
  if (isPlayer || role === "leader") {
    return "player";
  }
  if (rawId && MEMBER_TALENTS_BY_ID[rawId]) {
    return rawId;
  }
  return ROLE_FALLBACK_TALENT_ID[role];
}

export function getMemberTalent(
  member: Pick<Member, "talentId" | "role" | "isPlayer">,
): MemberTalentProfile {
  const resolvedId = resolveMemberTalentId(
    member.talentId,
    member.role,
    member.isPlayer,
  );
  return MEMBER_TALENTS_BY_ID[resolvedId] ?? MEMBER_TALENTS_BY_ID.player;
}

export interface TeamTalentSummary {
  rehearsalMusicianshipBonus: number;
  /** Integer percentage (0..35) */
  encoreBonusPercent: number;
  hangoutEnergyBonus: number;
  hangoutBondBonus: number;
  /** Integer percentage (0..45) */
  sideGigPayoutBonusPercent: number;
  /** Integer percentage (0..40) */
  inspirationDropBonusPercent: number;
}

export function summarizeTeamTalents(
  members: readonly Pick<Member, "talentId" | "role" | "isPlayer">[],
): TeamTalentSummary {
  let rehearsalMusicianshipBonus = 0;
  let encoreBonusPercent = 0;
  let hangoutEnergyBonus = 0;
  let hangoutBondBonus = 0;
  let sideGigPayoutBonusPercent = 0;
  let inspirationDropBonusPercent = 0;

  for (const member of members) {
    const effects = getMemberTalent(member).effects;
    rehearsalMusicianshipBonus += effects.rehearsalMusicianshipBonus ?? 0;
    encoreBonusPercent += effects.encoreBonusPercent ?? 0;
    hangoutEnergyBonus += effects.hangoutEnergyBonus ?? 0;
    hangoutBondBonus += effects.hangoutBondBonus ?? 0;
    sideGigPayoutBonusPercent += effects.sideGigPayoutBonusPercent ?? 0;
    inspirationDropBonusPercent += effects.inspirationDropBonusPercent ?? 0;
  }

  return {
    rehearsalMusicianshipBonus: Math.min(6, rehearsalMusicianshipBonus),
    encoreBonusPercent: Math.min(35, encoreBonusPercent),
    hangoutEnergyBonus: Math.min(25, hangoutEnergyBonus),
    hangoutBondBonus: Math.min(7, hangoutBondBonus),
    sideGigPayoutBonusPercent: Math.min(45, sideGigPayoutBonusPercent),
    inspirationDropBonusPercent: Math.min(40, inspirationDropBonusPercent),
  };
}

/**
 * Deterministically picks and logs a group-chat line from MEMBER_TALENTS,
 * mutating the cloned `state` (advancing RNG, setting `month.groupChatMessage`,
 * and appending to `band.groupChatLog` capped at MAX_GROUP_CHAT_LOG).
 */
export function recordGroupChatLine(
  state: GameState,
  category: GroupChatCategory,
  options: {
    preferredMemberId?: string;
    preferTeammates?: boolean;
    setCurrentMonthHighlight?: boolean;
  } = {},
): GroupChatEntry {
  const {
    preferredMemberId,
    preferTeammates = true,
    setCurrentMonthHighlight = true,
  } = options;

  let chosen: Member | undefined = preferredMemberId
    ? state.members.find((member) => member.id === preferredMemberId)
    : undefined;

  if (!chosen) {
    const pool = preferTeammates
      ? state.members.filter((member) => !member.isPlayer)
      : state.members;
    const candidates = pool.length > 0 ? pool : state.members;
    const memberRoll = randomInteger(state.rng, 0, candidates.length - 1);
    state.rng = memberRoll.rng;
    chosen = candidates[memberRoll.value];
  }

  const talent = getMemberTalent(chosen);
  const lines = talent.groupChatLines[category];
  const lineRoll = randomInteger(state.rng, 0, lines.length - 1);
  state.rng = lineRoll.rng;

  const currentMonth = state.calendar.completedMonths + 1;
  const entry: GroupChatEntry = {
    id: `chat-${currentMonth}-${category}-${state.rng.draws}`,
    month: currentMonth,
    memberId: chosen.id,
    memberName: chosen.name,
    category,
    text: lines[lineRoll.value],
  };

  if (setCurrentMonthHighlight) {
    state.month.groupChatMessage = entry;
  }
  state.band.groupChatLog.push(entry);
  if (state.band.groupChatLog.length > MAX_GROUP_CHAT_LOG) {
    state.band.groupChatLog = state.band.groupChatLog.slice(-MAX_GROUP_CHAT_LOG);
  }
  return entry;
}
