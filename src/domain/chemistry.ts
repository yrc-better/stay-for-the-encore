import type {
  BandChemistryBonuses,
  BandChemistryTrait,
  Member,
} from "./types";

interface ChemistryRule {
  id: string;
  archetype: string;
  name: string;
  description: string;
  triggerTags: readonly string[];
  bonuses: BandChemistryBonuses;
}

const PAIR_CHEMISTRY_RULES: readonly ChemistryRule[] = [
  {
    id: "twin-creative",
    archetype: "creative",
    name: "双脑共振",
    description:
      "两位以上创作型成员同频碰撞，专辑创作阶段额外获得 +3 灵感检定加成。",
    triggerTags: ["创作脑"],
    bonuses: {
      albumCreativity: 3,
    },
  },
  {
    id: "iron-tight",
    archetype: "disciplined",
    name: "铁壁合奏",
    description:
      "纪律严明的职业班底把每一拍焊死，专辑编曲演奏 +3，现场演出判定 +2。",
    triggerTags: ["职业派", "可靠", "自律", "细致"],
    bonuses: {
      albumMusicianship: 3,
      performanceCheck: 2,
    },
  },
  {
    id: "stage-detonator",
    archetype: "stage",
    name: "台风核爆",
    description:
      "不止一位天生舞台疯子同台飙戏，演出判定 +3，Encore 返场成功率 +10%。",
    triggerTags: ["舞台疯子", "大胆", "直率"],
    bonuses: {
      performanceCheck: 3,
      encoreBonus: 10,
    },
  },
  {
    id: "old-friends",
    archetype: "loyal",
    name: "老友压舱",
    description:
      "温和念旧的压舱石稳住乐队情绪，冲突摩擦惩罚减半，团建归属感额外 +1。",
    triggerTags: ["念旧", "随和", "善解人意", "沉稳"],
    bonuses: {
      conflictReduction: 0.5,
      teamBuildingBelonging: 1,
    },
  },
  {
    id: "viral-radar",
    archetype: "viral",
    name: "流量雷达",
    description:
      "敏锐嗅探热点与社群脉动，宣传基础人气额外 +1，社交人脉获取 +50%。",
    triggerTags: ["网感敏锐", "好奇心强"],
    bonuses: {
      promotionPopularity: 1,
      socialContactsBonus: 0.5,
    },
  },
] as const;

const BALANCED_FALLBACK_TRAIT: BandChemistryTrait = {
  id: "balanced-chemistry",
  name: "极致磨合",
  description:
    "四位队友各擅胜场且性格互补，现场判定 +2、专辑创作 +1，疲惫队友月末额外恢复状态。",
  triggerTags: ["多元互补"],
  bonuses: {
    performanceCheck: 2,
    albumCreativity: 1,
    statusRecoveryBonus: 1,
  },
};

function memberMatchesTags(
  member: Pick<Member, "traits">,
  tags: readonly string[],
): boolean {
  return member.traits.some((trait) => tags.includes(trait));
}

function memberPrimaryArchetype(member: Pick<Member, "traits">): string | null {
  for (const trait of member.traits) {
    const matched = PAIR_CHEMISTRY_RULES.find((rule) =>
      rule.triggerTags.includes(trait),
    );
    if (matched) {
      return matched.archetype;
    }
  }
  return null;
}

export function calculateBandChemistry(
  members: readonly Pick<Member, "traits" | "isPlayer">[],
): BandChemistryTrait[] {
  const active: BandChemistryTrait[] = [];

  for (const rule of PAIR_CHEMISTRY_RULES) {
    const matchedMembers = members.filter((member) =>
      memberMatchesTags(member, rule.triggerTags),
    );
    if (matchedMembers.length >= 2) {
      active.push({
        id: rule.id,
        name: rule.name,
        description: rule.description,
        triggerTags: [...rule.triggerTags],
        bonuses: { ...rule.bonuses },
      });
    }
  }

  if (active.length === 0) {
    const teammates = members.filter((member) => !member.isPlayer);
    const pool = teammates.length > 0 ? teammates : members;
    const primaryArchetypes = pool
      .map((member) => memberPrimaryArchetype(member))
      .filter((archetype): archetype is string => archetype !== null);
    const coveredArchetypes = new Set<string>(primaryArchetypes);

    for (const member of pool) {
      for (const rule of PAIR_CHEMISTRY_RULES) {
        if (memberMatchesTags(member, rule.triggerTags)) {
          coveredArchetypes.add(rule.archetype);
        }
      }
    }

    const dominantCounts = new Map<string, number>();
    for (const archetype of primaryArchetypes) {
      dominantCounts.set(archetype, (dominantCounts.get(archetype) ?? 0) + 1);
    }
    const hasRepeatedDominantPair = [...dominantCounts.values()].some(
      (count) => count >= 2,
    );

    if (coveredArchetypes.size >= 3 && !hasRepeatedDominantPair) {
      active.push({
        ...BALANCED_FALLBACK_TRAIT,
        triggerTags: [...BALANCED_FALLBACK_TRAIT.triggerTags],
        bonuses: { ...BALANCED_FALLBACK_TRAIT.bonuses },
      });
    }
  }

  return active;
}

export function summarizeBandChemistryBonuses(
  members: readonly Pick<Member, "traits" | "isPlayer">[],
): Required<BandChemistryBonuses> {
  const traits = calculateBandChemistry(members);
  return traits.reduce<Required<BandChemistryBonuses>>(
    (acc, trait) => ({
      albumCreativity: acc.albumCreativity + (trait.bonuses.albumCreativity ?? 0),
      albumMusicianship:
        acc.albumMusicianship + (trait.bonuses.albumMusicianship ?? 0),
      performanceCheck:
        acc.performanceCheck + (trait.bonuses.performanceCheck ?? 0),
      encoreBonus: acc.encoreBonus + (trait.bonuses.encoreBonus ?? 0),
      promotionPopularity:
        acc.promotionPopularity + (trait.bonuses.promotionPopularity ?? 0),
      conflictReduction: Math.min(
        0.5,
        acc.conflictReduction + (trait.bonuses.conflictReduction ?? 0),
      ),
      teamBuildingBelonging:
        acc.teamBuildingBelonging + (trait.bonuses.teamBuildingBelonging ?? 0),
      socialContactsBonus:
        acc.socialContactsBonus + (trait.bonuses.socialContactsBonus ?? 0),
      statusRecoveryBonus:
        acc.statusRecoveryBonus + (trait.bonuses.statusRecoveryBonus ?? 0),
    }),
    {
      albumCreativity: 0,
      albumMusicianship: 0,
      performanceCheck: 0,
      encoreBonus: 0,
      promotionPopularity: 0,
      conflictReduction: 0,
      teamBuildingBelonging: 0,
      socialContactsBonus: 0,
      statusRecoveryBonus: 0,
    },
  );
}
