import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CaretDownIcon,
  CheckIcon,
  DoorOpenIcon,
  LightningIcon,
  ShuffleIcon,
  SparkleIcon,
  UserPlusIcon,
  VinylRecordIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { playSound } from "../../audio/soundEngine";
import { ArtworkImage, Button, Panel, StatusBadge } from "../../components";
import { PLAYER_AVATARS } from "../../data/avatars";
import {
  CANDIDATES,
  CANDIDATES_BY_ROLE,
  RECRUITABLE_ROLE_LABELS,
} from "../../data/candidates";
import { OPENING_ARTWORK, portraitArtwork } from "../../data/artwork";
import type { MemberTalentProfile } from "../../data/memberTalents";
import { NAME_SUGGESTIONS } from "../../data/nameSuggestions";
import type {
  CandidateContent,
  PortraitResource,
  RecruitableRole,
} from "../../data/types";
import {
  calculateBandChemistry,
  getMemberTalent,
  summarizeTeamTalents,
  type BandChemistryBonuses,
  type Member,
  type MemberSeed,
  type NewGameInput,
  type TeamTalentSummary,
} from "../../domain";
import "./opening.css";

const RECRUITMENT_ORDER = [
  "leadGuitar",
  "bass",
  "drums",
  "keyboard",
] as const satisfies readonly RecruitableRole[];

const RECRUITMENT_SHORT_LABELS: Readonly<Record<RecruitableRole, string>> = {
  leadGuitar: "主音",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

const AVATAR_VIBES: Readonly<Record<string, string>> = {
  "player-neon": "旧皮夹克 · 果断锋利",
  "player-seafoam": "沉静写歌 · 情绪留白",
  "player-amber": "暖灯舞台 · 明朗主唱",
  "player-silver": "死磕音色 · 冷冽专注",
  "player-redcap": "随身拨片 · 行动快半拍",
  "player-midnight": "细框眼镜 · 稳住全队",
};

const ALL_CANDIDATES: readonly CandidateContent[] = CANDIDATES;
const INDIE_BAND_NAME_SUGGESTIONS: readonly string[] =
  NAME_SUGGESTIONS.indie.bandNames;

const OPENING_STEPS = [
  {
    id: "identity",
    number: "01",
    label: "毕业之夜",
    subtitle: "写下你的名字，挑一个站在舞台中央的样子",
  },
  {
    id: "lineup",
    number: "02",
    label: "拉起五人阵容",
    subtitle: "敲定四位队友，搭出顺手的天赋与乐队化学反应",
  },
  {
    id: "launch",
    number: "03",
    label: "取队名，开排",
    subtitle: "定下印在第一张海报上的名字，推开排练室的门",
  },
] as const;

export type OpeningStepId = (typeof OPENING_STEPS)[number]["id"];

export interface OpeningFlowInitialState {
  step?: OpeningStepId;
  protagonistName?: string;
  protagonistAvatarId?: string;
  selectedMemberIds?: Partial<Record<RecruitableRole, string>>;
  activeRole?: RecruitableRole;
  bandName?: string;
}

export interface OpeningFlowProps {
  onComplete: (input: NewGameInput) => void;
  onCancel?: () => void;
  initialState?: OpeningFlowInitialState;
  className?: string;
}

type OpeningPortraitStyle = CSSProperties & {
  "--opening-portrait-background": string;
  "--opening-portrait-foreground": string;
};

function formatTalentEffectTags(talent: MemberTalentProfile): string[] {
  const e = talent.effects;
  const tags: string[] = [];
  if (e.leadWriterScoreFloor) {
    tags.push(`主创保底 +${e.leadWriterScoreFloor.toFixed(1)}分`);
  }
  if (e.leadWriterViralBonus) {
    tags.push(`主创传播 +${Math.round(e.leadWriterViralBonus * 100)}%`);
  }
  if (e.leadWriterReputationBonus) {
    tags.push(`主创口碑 +${e.leadWriterReputationBonus}`);
  }
  if (e.rehearsalMusicianshipBonus) {
    tags.push(`排练演奏 +${e.rehearsalMusicianshipBonus}`);
  }
  if (e.encoreBonusPercent) {
    tags.push(`安可 +${e.encoreBonusPercent}%`);
  }
  if (e.hangoutEnergyBonus) {
    tags.push(`聚餐精力 +${e.hangoutEnergyBonus}`);
  }
  if (e.hangoutBondBonus) {
    tags.push(`聚餐羁绊 +${e.hangoutBondBonus}`);
  }
  if (e.sideGigPayoutBonusPercent) {
    tags.push(`接活酬劳 +${e.sideGigPayoutBonusPercent}%`);
  }
  if (e.inspirationDropBonusPercent) {
    tags.push(`灵感掉落 +${e.inspirationDropBonusPercent}%`);
  }
  return tags;
}

function formatTeamPassiveSummary(summary: TeamTalentSummary): string[] {
  const items: string[] = [];
  if (summary.rehearsalMusicianshipBonus > 0) {
    items.push(`排练演奏 +${summary.rehearsalMusicianshipBonus}`);
  }
  if (summary.encoreBonusPercent > 0) {
    items.push(`安可 +${summary.encoreBonusPercent}%`);
  }
  if (summary.hangoutEnergyBonus > 0) {
    items.push(`聚餐精力 +${summary.hangoutEnergyBonus}`);
  }
  if (summary.hangoutBondBonus > 0) {
    items.push(`聚餐羁绊 +${summary.hangoutBondBonus}`);
  }
  if (summary.sideGigPayoutBonusPercent > 0) {
    items.push(`接活酬劳 +${summary.sideGigPayoutBonusPercent}%`);
  }
  if (summary.inspirationDropBonusPercent > 0) {
    items.push(`灵感掉落 +${summary.inspirationDropBonusPercent}%`);
  }
  return items;
}

function formatOpeningChemistrySummary(bonuses: BandChemistryBonuses): string {
  const parts: string[] = [];
  if (bonuses.albumCreativity) parts.push(`作品创作 +${bonuses.albumCreativity}`);
  if (bonuses.albumMusicianship) {
    parts.push(`编曲演奏 +${bonuses.albumMusicianship}`);
  }
  if (bonuses.performanceCheck) parts.push(`演出 +${bonuses.performanceCheck}`);
  if (bonuses.encoreBonus) parts.push(`Encore +${bonuses.encoreBonus}%`);
  if (bonuses.promotionPopularity) {
    parts.push(`宣发 +${bonuses.promotionPopularity}`);
  }
  if (bonuses.conflictReduction) {
    parts.push(`冲突 -${Math.round(bonuses.conflictReduction * 100)}%`);
  }
  if (bonuses.teamBuildingBelonging) {
    parts.push(`聚餐羁绊 +${bonuses.teamBuildingBelonging}`);
  }
  if (bonuses.socialContactsBonus) {
    parts.push(`人脉 +${Math.round(bonuses.socialContactsBonus * 100)}%`);
  }
  if (bonuses.statusRecoveryBonus) {
    parts.push(`心态恢复 +${bonuses.statusRecoveryBonus}`);
  }
  return parts.join(" · ");
}

function classNames(
  ...values: Array<string | false | null | undefined>
): string {
  return values.filter(Boolean).join(" ");
}

function getInitialStepIndex(step?: OpeningStepId): number {
  if (!step) {
    return 0;
  }
  const index = OPENING_STEPS.findIndex((item) => item.id === step);
  return index >= 0 ? index : 0;
}

function getInitialAvatarId(avatarId?: string): string {
  return PLAYER_AVATARS.some((avatar) => avatar.id === avatarId)
    ? (avatarId as string)
    : PLAYER_AVATARS[0].id;
}

function getInitialMemberSelections(
  initialSelections?: Partial<Record<RecruitableRole, string>>,
): Partial<Record<RecruitableRole, string>> {
  if (!initialSelections) {
    return {};
  }

  return RECRUITMENT_ORDER.reduce<Partial<Record<RecruitableRole, string>>>(
    (validSelections, role) => {
      const candidateId = initialSelections[role];
      const isValid = CANDIDATES_BY_ROLE[role].some(
        (candidate) => candidate.id === candidateId,
      );

      if (candidateId && isValid) {
        validSelections[role] = candidateId;
      }

      return validSelections;
    },
    {},
  );
}

function getInitialActiveRole(
  activeRole?: RecruitableRole,
  selectedMemberIds?: Partial<Record<RecruitableRole, string>>,
): RecruitableRole {
  if (activeRole && RECRUITMENT_ORDER.includes(activeRole)) {
    return activeRole;
  }
  const firstEmpty = RECRUITMENT_ORDER.find(
    (role) => !selectedMemberIds?.[role],
  );
  return firstEmpty ?? RECRUITMENT_ORDER[0];
}

function findNextEmptyRole(
  currentRole: RecruitableRole,
  selectedMemberIds: Partial<Record<RecruitableRole, string>>,
): RecruitableRole | null {
  const startIndex = RECRUITMENT_ORDER.indexOf(currentRole);
  for (let offset = 1; offset <= RECRUITMENT_ORDER.length; offset += 1) {
    const role =
      RECRUITMENT_ORDER[(startIndex + offset) % RECRUITMENT_ORDER.length];
    if (!selectedMemberIds[role]) {
      return role;
    }
  }
  return null;
}

function candidateToMemberSeed(candidate: CandidateContent): MemberSeed {
  return {
    id: candidate.id,
    name: candidate.name,
    age: candidate.age,
    role: candidate.role,
    avatarId: candidate.id,
    biography: candidate.biography,
    quote: candidate.quote,
    traits: candidate.tags.map((tag) => tag.label),
    talentId: candidate.id,
    initialBond: candidate.stats.belonging,
    stats: {
      professional: candidate.stats.professional,
      creativity: candidate.stats.creation,
      performance: candidate.stats.performance,
      popularity: candidate.stats.heat,
      belonging: candidate.stats.belonging,
    },
  };
}

function OpeningPortrait({
  portrait,
  name,
  size = "regular",
  decorative = false,
}: {
  portrait: PortraitResource;
  name: string;
  size?: "compact" | "regular" | "large";
  decorative?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const sizesAttr =
    size === "large"
      ? "(max-width: 720px) 84vw, 340px"
      : size === "compact"
        ? "64px"
        : "(max-width: 720px) 44vw, 220px";
  const artwork = portraitArtwork(portrait, sizesAttr);
  const style: OpeningPortraitStyle = {
    "--opening-portrait-background": portrait.placeholder.background,
    "--opening-portrait-foreground": portrait.placeholder.foreground,
  };

  useEffect(() => {
    setImageFailed(false);
  }, [portrait.futureAssetPath]);

  const hasImage = portrait.available && !imageFailed;

  return (
    <span
      className="opening-portrait"
      data-size={size}
      style={style}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : portrait.alt}
    >
      {hasImage ? (
        <img
          src={artwork.src}
          srcSet={artwork.srcSet}
          sizes={artwork.sizes}
          width={artwork.width}
          height={artwork.height}
          loading="lazy"
          decoding="async"
          style={{ objectPosition: artwork.focalPoint }}
          alt=""
          onError={() => setImageFailed(true)}
        />
      ) : (
        <>
          <span className="opening-portrait__light" aria-hidden="true" />
          <span className="opening-portrait__monogram" aria-hidden="true">
            {portrait.placeholder.monogram}
          </span>
          <span className="opening-portrait__name" aria-hidden="true">
            {name}
          </span>
        </>
      )}
    </span>
  );
}

function SelectionMark({ selected }: { selected: boolean }) {
  return (
    <span
      className="opening-selection-mark"
      data-selected={selected}
      aria-hidden="true"
    >
      {selected && <CheckIcon size={14} weight="bold" />}
    </span>
  );
}

function CandidateCard({
  candidate,
  selected,
  onSelect,
}: {
  candidate: CandidateContent;
  selected: boolean;
  onSelect: () => void;
}) {
  const talent = getMemberTalent({
    talentId: candidate.id,
    role: candidate.role,
    isPlayer: false,
  });
  const effectTags = formatTalentEffectTags(talent);

  return (
    <article
      className="opening-candidate"
      data-selected={selected}
      aria-label={`${candidate.name}候选档案`}
    >
      <button
        type="button"
        className="opening-candidate__main"
        data-selected={selected}
        aria-pressed={selected}
        onClick={onSelect}
      >
        <div className="opening-candidate__portrait-frame">
          <OpeningPortrait
            portrait={candidate.portrait}
            name={candidate.name}
            size="large"
            decorative
          />
          <SelectionMark selected={selected} />
          {selected && (
            <span className="opening-candidate__chosen-pill">已入队</span>
          )}
        </div>

        <div className="opening-candidate__body">
          <div className="opening-candidate__identity">
            <div className="opening-candidate__name-row">
              <h3>{candidate.name}</h3>
              <span className="opening-candidate__age">{candidate.age} 岁</span>
            </div>
            <div className="opening-candidate__tags" aria-label="性格标签">
              {candidate.tags.map((tag) => (
                <StatusBadge key={tag.id} showIcon={false}>
                  {tag.label}
                </StatusBadge>
              ))}
            </div>
          </div>

          <blockquote
            className="opening-candidate__quote"
            title={candidate.quote}
          >
            “{candidate.quote}”
          </blockquote>

          <div
            className="opening-candidate__talent"
            aria-label={`${candidate.name}的专属乐手天赋`}
          >
            <span className="opening-candidate__talent-badge">
              <LightningIcon size={13} weight="fill" aria-hidden="true" />
              {talent.talentName}
            </span>
            <p className="opening-candidate__talent-summary">
              {talent.summary}
            </p>
          </div>
        </div>
      </button>

      <details className="opening-candidate__dossier">
        <summary className="opening-candidate__dossier-toggle">
          <span>展开档案</span>
          <CaretDownIcon
            size={14}
            weight="bold"
            className="opening-candidate__dossier-caret"
            aria-hidden="true"
          />
        </summary>
        <div className="opening-candidate__dossier-body">
          {effectTags.length > 0 && (
            <div
              className="opening-candidate__dossier-chips"
              aria-label="天赋效果"
            >
              {effectTags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          )}
          <div
            className="opening-candidate__dossier-stats"
            aria-label="基础素质"
          >
            <span>专业 {candidate.stats.professional}</span>
            <span>创作 {candidate.stats.creation}</span>
            <span>舞台 {candidate.stats.performance}</span>
            <span>人气 {candidate.stats.heat}</span>
            <span>归属 {candidate.stats.belonging}</span>
          </div>
          <p className="opening-candidate__biography">{candidate.biography}</p>
          <p className="opening-candidate__talent-drawback">
            <WarningCircleIcon size={13} weight="fill" aria-hidden="true" />
            <span>{talent.drawbackHint}</span>
          </p>
        </div>
      </details>
    </article>
  );
}

function LineupStrip({
  protagonistName,
  protagonistAvatarId,
  protagonistPortrait,
  selectedMemberIds,
  activeRole,
  onSelectRole,
}: {
  protagonistName: string;
  protagonistAvatarId: string;
  protagonistPortrait: PortraitResource;
  selectedMemberIds: Partial<Record<RecruitableRole, string>>;
  activeRole: RecruitableRole;
  onSelectRole: (role: RecruitableRole) => void;
}) {
  const displayProtagonistName = protagonistName.trim() || "你";
  const tabRefs = useRef<Partial<Record<RecruitableRole, HTMLButtonElement | null>>>(
    {},
  );

  const previewMembers = useMemo<Member[]>(() => {
    const protagonist: Member = {
      id: "player",
      name: displayProtagonistName,
      age: 22,
      role: "leader",
      avatarId: protagonistAvatarId,
      biography: "",
      quote: "",
      traits: [],
      talentId: "player",
      bond: 70,
      mood: "steady",
      isPlayer: true,
      hiddenTags: [],
    };

    const teammates: Member[] = RECRUITMENT_ORDER.flatMap((role) => {
      const candidateId = selectedMemberIds[role];
      const candidate = ALL_CANDIDATES.find((item) => item.id === candidateId);
      if (!candidate) {
        return [];
      }
      return [
        {
          id: candidate.id,
          name: candidate.name,
          age: candidate.age,
          role: candidate.role,
          avatarId: candidate.id,
          biography: candidate.biography,
          quote: candidate.quote,
          traits: candidate.tags.map((tag) => tag.label),
          talentId: candidate.id,
          bond: candidate.stats.belonging,
          mood: "steady" as const,
          isPlayer: false,
          hiddenTags: [],
        },
      ];
    });

    return [protagonist, ...teammates];
  }, [displayProtagonistName, protagonistAvatarId, selectedMemberIds]);

  const teamPassives = useMemo(
    () => formatTeamPassiveSummary(summarizeTeamTalents(previewMembers)),
    [previewMembers],
  );

  const activeChemistry = useMemo(
    () => calculateBandChemistry(previewMembers),
    [previewMembers],
  );

  const nextEmptyRole = findNextEmptyRole(activeRole, selectedMemberIds);
  const allFilled = previewMembers.length === 5;
  const showNextEmptyAction =
    !allFilled && nextEmptyRole !== null && nextEmptyRole !== activeRole;

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % RECRUITMENT_ORDER.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        (index - 1 + RECRUITMENT_ORDER.length) % RECRUITMENT_ORDER.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = RECRUITMENT_ORDER.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetRole = RECRUITMENT_ORDER[nextIndex];
      onSelectRole(targetRole);
      tabRefs.current[targetRole]?.focus();
    }
  }

  return (
    <section
      className="opening-lineup-strip"
      aria-label="已选阵容与天赋构筑预览"
    >
      <div className="opening-lineup-strip__top">
        <div className="opening-lineup-strip__status">
          <span className="opening-lineup-strip__title">五人乐队阵容</span>
          <StatusBadge tone={allFilled ? "positive" : "accent"} showIcon={false}>
            {previewMembers.length} / 5 人
          </StatusBadge>
        </div>

        <div className="opening-lineup-strip__actions">
          {allFilled ? (
            <span className="opening-lineup-strip__ready">
              <CheckIcon size={13} weight="bold" aria-hidden="true" />
              全员已就位
            </span>
          ) : showNextEmptyAction ? (
            <button
              type="button"
              className="opening-lineup-strip__next-empty"
              onClick={() => onSelectRole(nextEmptyRole)}
            >
              <span>下一个空位：{RECRUITABLE_ROLE_LABELS[nextEmptyRole]}</span>
              <ArrowRightIcon size={13} weight="bold" aria-hidden="true" />
            </button>
          ) : (
            <span className="opening-lineup-strip__pending-hint">
              请为当前「{RECRUITABLE_ROLE_LABELS[activeRole]}」挑选队友
            </span>
          )}
        </div>
      </div>

      <div className="opening-lineup-strip__band">
        <div
          className="opening-lineup-leader"
          aria-label={`队长 ${displayProtagonistName}`}
        >
          <OpeningPortrait
            portrait={protagonistPortrait}
            name={displayProtagonistName}
            size="compact"
            decorative
          />
          <div className="opening-lineup-slot__meta">
            <small>队长 · 主唱</small>
            <strong>{displayProtagonistName}</strong>
          </div>
        </div>

        <div
          className="opening-lineup-tabs"
          role="tablist"
          aria-label="乐队空位切换"
        >
          {RECRUITMENT_ORDER.map((role, index) => {
            const candidate = ALL_CANDIDATES.find(
              (item) => item.id === selectedMemberIds[role],
            );
            const isActive = role === activeRole;
            const roleLabel = RECRUITABLE_ROLE_LABELS[role];

            return (
              <button
                key={role}
                ref={(node) => {
                  tabRefs.current[role] = node;
                }}
                id={`opening-role-tab-${role}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="opening-lineup-panel"
                tabIndex={isActive ? 0 : -1}
                className="opening-role-tab"
                data-active={isActive}
                data-filled={Boolean(candidate)}
                onClick={() => onSelectRole(role)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {candidate ? (
                  <OpeningPortrait
                    portrait={candidate.portrait}
                    name={candidate.name}
                    size="compact"
                    decorative
                  />
                ) : (
                  <span className="opening-role-tab__empty" aria-hidden="true">
                    <UserPlusIcon size={15} weight="bold" />
                  </span>
                )}
                <span className="opening-lineup-slot__meta">
                  <small>{roleLabel}</small>
                  <strong>{candidate ? candidate.name : "待邀请"}</strong>
                </span>
                <span
                  className="opening-role-tab__dot"
                  data-filled={Boolean(candidate)}
                  aria-hidden="true"
                >
                  {candidate && <CheckIcon size={11} weight="bold" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="opening-lineup-strip__summary">
        <div
          className="opening-lineup-summary__group"
          aria-label="乐队化学反应预览"
        >
          <span className="opening-lineup-summary__label">
            <SparkleIcon size={13} weight="fill" aria-hidden="true" />
            化学反应
          </span>
          {activeChemistry.length > 0 ? (
            <div className="opening-lineup-summary__items">
              {activeChemistry.map((trait) => (
                <span
                  key={trait.id}
                  className="opening-lineup-summary__chem"
                  title={trait.description}
                >
                  <strong>{trait.name}</strong>
                  <span>{formatOpeningChemistrySummary(trait.bonuses)}</span>
                </span>
              ))}
            </div>
          ) : (
            <span className="opening-lineup-summary__muted">
              招募 2 位同轴性格或多元互补队友即可解锁
            </span>
          )}
        </div>

        <div
          className="opening-lineup-summary__group opening-lineup-summary__group--passives"
          aria-label="已叠加团队天赋被动"
        >
          <span className="opening-lineup-summary__label">
            <LightningIcon size={13} weight="fill" aria-hidden="true" />
            团队被动
          </span>
          <span className="opening-lineup-summary__passives-text">
            {teamPassives.length > 0
              ? teamPassives.join(" · ")
              : "均衡主创阵容"}
          </span>
        </div>
      </div>
    </section>
  );
}

export function OpeningFlow({
  onComplete,
  onCancel,
  initialState,
  className,
}: OpeningFlowProps) {
  const [stepIndex, setStepIndex] = useState(() =>
    getInitialStepIndex(initialState?.step),
  );
  const [protagonistName, setProtagonistName] = useState(
    initialState?.protagonistName ?? "",
  );
  const [protagonistAvatarId, setProtagonistAvatarId] = useState(() =>
    getInitialAvatarId(initialState?.protagonistAvatarId),
  );
  const [selectedMemberIds, setSelectedMemberIds] = useState<
    Partial<Record<RecruitableRole, string>>
  >(() => getInitialMemberSelections(initialState?.selectedMemberIds));
  const [activeRole, setActiveRole] = useState<RecruitableRole>(() =>
    getInitialActiveRole(
      initialState?.activeRole,
      getInitialMemberSelections(initialState?.selectedMemberIds),
    ),
  );
  const [bandName, setBandName] = useState(initialState?.bandName ?? "");
  const [validationMessage, setValidationMessage] = useState<string | null>(
    null,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);

  const currentStep = OPENING_STEPS[stepIndex];
  const selectedAvatar =
    PLAYER_AVATARS.find((avatar) => avatar.id === protagonistAvatarId) ??
    PLAYER_AVATARS[0];

  const selectedCandidates = useMemo(
    () =>
      RECRUITMENT_ORDER.map((role) =>
        ALL_CANDIDATES.find(
          (candidate) => candidate.id === selectedMemberIds[role],
        ),
      ).filter((candidate): candidate is CandidateContent => Boolean(candidate)),
    [selectedMemberIds],
  );

  const confirmedChemistry = useMemo(
    () =>
      calculateBandChemistry(
        selectedCandidates.map((candidate) => ({
          traits: candidate.tags.map((tag) => tag.label),
          isPlayer: false,
        })),
      ),
    [selectedCandidates],
  );

  const confirmedPassives = useMemo(
    () =>
      formatTeamPassiveSummary(
        summarizeTeamTalents([
          { talentId: "player", role: "leader", isPlayer: true },
          ...selectedCandidates.map((candidate) => ({
            talentId: candidate.id,
            role: candidate.role,
            isPlayer: false,
          })),
        ]),
      ),
    [selectedCandidates],
  );

  useEffect(() => {
    headingRef.current?.focus();
  }, [stepIndex]);

  function validateStep(stepId: OpeningStepId): string | null {
    if (stepId === "identity") {
      const normalizedName = protagonistName.trim();
      if (!normalizedName) {
        return "请先写下主角的名字。";
      }
      if (normalizedName.length > 16) {
        return "主角姓名最多 16 个字符。";
      }
      if (!PLAYER_AVATARS.some((avatar) => avatar.id === protagonistAvatarId)) {
        return "请选择一个主角头像。";
      }
    }

    if (stepId === "lineup") {
      const missingRoles = RECRUITMENT_ORDER.filter(
        (role) => !selectedMemberIds[role],
      );
      if (missingRoles.length > 0) {
        const missingLabels = missingRoles
          .map((role) => RECRUITABLE_ROLE_LABELS[role])
          .join("、");
        return `还需要邀请：${missingLabels}。`;
      }
    }

    if (stepId === "launch") {
      const normalizedBandName = bandName.trim();
      if (!normalizedBandName) {
        return "请给乐队取一个名字。";
      }
      if (normalizedBandName.length > 24) {
        return "乐队名称最多 24 个字符。";
      }
    }

    return null;
  }

  function goForward() {
    const message = validateStep(currentStep.id);
    if (message) {
      playSound("crisisWarning");
      setValidationMessage(message);
      if (currentStep.id === "lineup" && selectedMemberIds[activeRole]) {
        const nextMissing = RECRUITMENT_ORDER.find(
          (role) => !selectedMemberIds[role],
        );
        if (nextMissing) {
          setActiveRole(nextMissing);
        }
      }
      return;
    }

    playSound("tabSwitch");
    setValidationMessage(null);
    setStepIndex((current) =>
      Math.min(current + 1, OPENING_STEPS.length - 1),
    );
  }

  function goBack() {
    playSound("tabSwitch");
    setValidationMessage(null);
    setStepIndex((current) => Math.max(0, current - 1));
  }

  function jumpToCompletedStep(targetIndex: number) {
    if (targetIndex >= stepIndex) {
      return;
    }
    playSound("tabSwitch");
    setValidationMessage(null);
    setStepIndex(targetIndex);
  }

  function selectRoleTab(role: RecruitableRole) {
    if (role !== activeRole) {
      playSound("tabSwitch");
      setActiveRole(role);
    }
    setValidationMessage(null);
  }

  function selectCandidate(role: RecruitableRole, candidateId: string) {
    playSound("uiClick");
    setSelectedMemberIds((current) => ({
      ...current,
      [role]: candidateId,
    }));
    setValidationMessage(null);
  }

  function pickRandomBandName() {
    const current = bandName.trim();
    const pool = INDIE_BAND_NAME_SUGGESTIONS.filter((item) => item !== current);
    const candidates = pool.length > 0 ? pool : INDIE_BAND_NAME_SUGGESTIONS;
    const picked =
      candidates[Math.floor(Math.random() * candidates.length)] ??
      INDIE_BAND_NAME_SUGGESTIONS[0];

    playSound("uiClick");
    setBandName(picked);
    setValidationMessage(null);
  }

  function completeOpening() {
    const launchError = validateStep("launch");
    if (launchError) {
      playSound("crisisWarning");
      setValidationMessage(launchError);
      return;
    }

    const identityError = validateStep("identity");
    const lineupError = validateStep("lineup");
    if (identityError || lineupError) {
      playSound("crisisWarning");
      setValidationMessage(
        identityError ?? lineupError ?? "开局信息还不完整，请返回检查。",
      );
      return;
    }

    playSound("actionComplete");
    onComplete({
      bandName: bandName.trim(),
      genre: "indie",
      protagonist: {
        name: protagonistName.trim(),
        avatarId: protagonistAvatarId,
      },
      selectedMembers: selectedCandidates.map(candidateToMemberSeed),
    });
  }

  const displayProtagonistName = protagonistName.trim() || "你";
  const displayBandName = bandName.trim() || "未命名乐队";

  return (
    <main
      className={classNames("opening-flow", className)}
      data-genre="indie"
    >
      <div className="opening-flow__shell">
        <header className="opening-flow__header">
          <div className="opening-flow__brand">
            <VinylRecordIcon size={24} weight="duotone" aria-hidden="true" />
            <div>
              <span>INDIE ROCK · BAND SETUP</span>
              <strong>组建独立乐队</strong>
            </div>
          </div>

          <nav className="opening-flow__progress" aria-label="开局进度">
            <ol>
              {OPENING_STEPS.map((step, index) => {
                const isCurrent = index === stepIndex;
                const isComplete = index < stepIndex;
                return (
                  <li
                    key={step.id}
                    data-current={isCurrent}
                    data-complete={isComplete}
                    aria-current={isCurrent ? "step" : undefined}
                  >
                    {isComplete ? (
                      <button
                        type="button"
                        className="opening-step-pill"
                        onClick={() => jumpToCompletedStep(index)}
                      >
                        <span className="opening-step-pill__num">
                          <CheckIcon size={11} weight="bold" aria-hidden="true" />
                        </span>
                        <span className="opening-step-pill__label">
                          {step.label}
                        </span>
                      </button>
                    ) : (
                      <span className="opening-step-pill">
                        <span className="opening-step-pill__num">
                          {step.number}
                        </span>
                        <span className="opening-step-pill__label">
                          {step.label}
                        </span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <span className="opening-flow__counter">
              {stepIndex + 1} / {OPENING_STEPS.length}
            </span>
          </nav>
        </header>

        <Panel
          className="opening-flow__panel"
          bodyClassName="opening-flow__body"
          variant="raised"
        >
          <div className="opening-flow__step-heading">
            <div>
              <p className="opening-kicker">
                STEP {currentStep.number} · INDIE ROCK
              </p>
              <h1 ref={headingRef} tabIndex={-1}>
                {currentStep.label}
              </h1>
            </div>
            <p className="opening-flow__step-subtitle">{currentStep.subtitle}</p>
          </div>

          <div className="opening-flow__content">
            {currentStep.id === "identity" && (
              <div className="opening-identity">
                <section
                  className="opening-identity__story"
                  aria-label="毕业之夜序幕"
                >
                  <div className="opening-story-art-wrap">
                    <ArtworkImage
                      artwork={OPENING_ARTWORK.graduationNight}
                      className="opening-story-art"
                      eager
                    />
                    <span className="opening-story-tag">
                      INDIE ROCK · 队长 / 吉他兼主唱
                    </span>
                  </div>
                  <div className="opening-identity__story-copy">
                    <h2>散场以后，你决定把这支乐队组起来。</h2>
                    <p className="opening-identity__lead">
                      没有资源，没有背景，只有一间排练室和几首没人听过的歌。
                    </p>
                    <p className="opening-identity__note">
                      吉他社的毕业演出刚刚落幕，前路都还没写好答案。
                      你背上旧琴盒，准备以队长兼主唱的身份，找齐另外四个人，
                      把那些只在天台唱过的旋律认真做出来。
                    </p>
                  </div>
                </section>

                <section
                  className="opening-identity__form"
                  aria-label="设置主角"
                >
                  <div className="opening-field">
                    <div className="opening-field__label-row">
                      <label htmlFor="opening-protagonist-name">你的名字</label>
                      <span className="opening-field__count">
                        {protagonistName.trim().length} / 16
                      </span>
                    </div>
                    <input
                      id="opening-protagonist-name"
                      value={protagonistName}
                      maxLength={16}
                      autoComplete="off"
                      placeholder="输入姓名或昵称"
                      onChange={(event) => {
                        setProtagonistName(event.target.value);
                        setValidationMessage(null);
                      }}
                    />
                    <p className="opening-field__helper">
                      这个名字会出现在排练群聊、演出海报与二十年乐队履历中。
                    </p>
                  </div>

                  <fieldset className="opening-avatar-fieldset">
                    <legend>选择主角形象</legend>
                    <div className="opening-avatar-grid">
                      {PLAYER_AVATARS.map((avatar) => {
                        const selected = avatar.id === protagonistAvatarId;
                        const vibe =
                          AVATAR_VIBES[avatar.id] ?? avatar.description;
                        return (
                          <button
                            key={avatar.id}
                            type="button"
                            className="opening-avatar-card"
                            data-selected={selected}
                            aria-pressed={selected}
                            title={avatar.description}
                            onClick={() => {
                              playSound("uiClick");
                              setProtagonistAvatarId(avatar.id);
                              setValidationMessage(null);
                            }}
                          >
                            <span className="opening-avatar-card__media">
                              <OpeningPortrait
                                portrait={avatar.portrait}
                                name={avatar.label}
                                size="regular"
                                decorative
                              />
                              <SelectionMark selected={selected} />
                            </span>
                            <span className="opening-avatar-card__copy">
                              <strong>{avatar.label}</strong>
                              <span>{vibe}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </section>
              </div>
            )}

            {currentStep.id === "lineup" && (
              <div className="opening-lineup">
                <LineupStrip
                  protagonistName={protagonistName}
                  protagonistAvatarId={protagonistAvatarId}
                  protagonistPortrait={selectedAvatar.portrait}
                  selectedMemberIds={selectedMemberIds}
                  activeRole={activeRole}
                  onSelectRole={selectRoleTab}
                />

                <div
                  id="opening-lineup-panel"
                  role="tabpanel"
                  aria-labelledby={`opening-role-tab-${activeRole}`}
                  className="opening-lineup__panel"
                >
                  <div className="opening-lineup__role-header">
                    <h2>
                      {RECRUITABLE_ROLE_LABELS[activeRole]}候选
                      <span>（3 选 1）</span>
                    </h2>
                    <p>
                      先看直觉与专属天赋，点开「展开档案」可查看详细数值、经历与性格隐患。
                    </p>
                  </div>

                  <div className="opening-candidate-grid">
                    {CANDIDATES_BY_ROLE[activeRole].map((candidate) => (
                      <CandidateCard
                        key={candidate.id}
                        candidate={candidate}
                        selected={selectedMemberIds[activeRole] === candidate.id}
                        onSelect={() =>
                          selectCandidate(activeRole, candidate.id)
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {currentStep.id === "launch" && (
              <div className="opening-launch">
                <section
                  className="opening-launch__form"
                  aria-label="乐队命名"
                >
                  <div>
                    <p className="opening-kicker">第一次全员会议</p>
                    <h2>五个人围着排练室折叠桌，等队长拍板队名。</h2>
                    <p className="opening-launch__copy">
                      它会贴在排练室门牌上，印在第一场 Livehouse
                      拼盘海报上，也会陪着你们走过接下来二十年的独立音乐浪潮。
                    </p>
                  </div>

                  <div className="opening-field">
                    <div className="opening-field__label-row">
                      <label htmlFor="opening-band-name">乐队名称</label>
                      <span className="opening-field__count">
                        {bandName.trim().length} / 24
                      </span>
                    </div>
                    <div className="opening-band-name-row">
                      <input
                        id="opening-band-name"
                        value={bandName}
                        maxLength={24}
                        autoComplete="off"
                        placeholder="中文、英文或混合名称"
                        onChange={(event) => {
                          setBandName(event.target.value);
                          setValidationMessage(null);
                        }}
                      />
                      <Button
                        variant="secondary"
                        size="md"
                        className="opening-shuffle-btn"
                        icon={<ShuffleIcon size={16} weight="bold" />}
                        onClick={pickRandomBandName}
                      >
                        换一个
                      </Button>
                    </div>
                    <p className="opening-field__helper">
                      最多 24 个字符，确认后将作为本局的正式乐队名。
                    </p>
                  </div>

                  <div className="opening-name-suggestions">
                    <p>独立摇滚名称灵感</p>
                    <div className="opening-name-suggestions__grid">
                      {INDIE_BAND_NAME_SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          data-selected={bandName.trim() === suggestion}
                          onClick={() => {
                            playSound("uiClick");
                            setBandName(suggestion);
                            setValidationMessage(null);
                          }}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <aside
                  className="opening-launch__preview"
                  aria-label="五人阵容与排练室预览"
                >
                  <div className="opening-launch__backdrop">
                    <ArtworkImage
                      artwork={OPENING_ARTWORK.firstRehearsal}
                      className="opening-launch__art"
                      eager
                    />
                    <div className="opening-launch__overlay">
                      <span className="opening-launch__genre-pill">
                        INDIE ROCK · FIRST REHEARSAL
                      </span>
                      <strong className="opening-launch__band-title">
                        {displayBandName}
                      </strong>
                    </div>
                  </div>

                  <div className="opening-launch__preview-body">
                    <div
                      className="opening-launch__roster"
                      aria-label="乐队五人合影"
                    >
                      <div className="opening-launch__member">
                        <OpeningPortrait
                          portrait={selectedAvatar.portrait}
                          name={displayProtagonistName}
                          size="regular"
                        />
                        <strong>{displayProtagonistName}</strong>
                        <small>队长</small>
                      </div>
                      {selectedCandidates.map((candidate) => (
                        <div
                          key={candidate.id}
                          className="opening-launch__member"
                        >
                          <OpeningPortrait
                            portrait={candidate.portrait}
                            name={candidate.name}
                            size="regular"
                          />
                          <strong>{candidate.name}</strong>
                          <small>
                            {RECRUITMENT_SHORT_LABELS[candidate.role]}
                          </small>
                        </div>
                      ))}
                    </div>

                    <dl className="opening-launch__traits">
                      <div>
                        <dt>
                          <SparkleIcon
                            size={13}
                            weight="fill"
                            aria-hidden="true"
                          />
                          化学反应
                        </dt>
                        <dd>
                          {confirmedChemistry.length > 0
                            ? confirmedChemistry
                                .map(
                                  (trait) =>
                                    `${trait.name}（${formatOpeningChemistrySummary(trait.bonuses)}）`,
                                )
                                .join(" · ")
                            : "自由磨合阵容"}
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <LightningIcon
                            size={13}
                            weight="fill"
                            aria-hidden="true"
                          />
                          团队被动
                        </dt>
                        <dd>
                          {confirmedPassives.length > 0
                            ? confirmedPassives.join(" · ")
                            : "均衡主创阵容"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </aside>
              </div>
            )}
          </div>

          <footer className="opening-flow__footer">
            <div
              className="opening-flow__validation"
              role={validationMessage ? "alert" : undefined}
              aria-live="polite"
            >
              {validationMessage}
            </div>
            <div className="opening-flow__footer-actions">
              {stepIndex > 0 ? (
                <Button
                  variant="ghost"
                  size="lg"
                  icon={<ArrowLeftIcon size={18} weight="bold" />}
                  onClick={goBack}
                >
                  返回
                </Button>
              ) : onCancel ? (
                <Button
                  variant="ghost"
                  size="lg"
                  icon={<ArrowLeftIcon size={18} weight="bold" />}
                  onClick={onCancel}
                >
                  返回首页
                </Button>
              ) : null}

              {currentStep.id === "launch" ? (
                <Button
                  variant="primary"
                  size="lg"
                  icon={<DoorOpenIcon size={19} weight="bold" />}
                  iconPosition="end"
                  onClick={completeOpening}
                >
                  推开排练室的门
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  icon={<ArrowRightIcon size={18} weight="bold" />}
                  iconPosition="end"
                  onClick={goForward}
                >
                  下一步
                </Button>
              )}
            </div>
          </footer>
        </Panel>
      </div>
    </main>
  );
}
