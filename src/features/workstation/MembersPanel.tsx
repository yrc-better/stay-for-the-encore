import {
  ChatsCircleIcon,
  LightningIcon,
  SparkleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { playSound } from "../../audio/soundEngine";
import {
  AttributeMeter,
  PortraitPlaceholder,
  StatusBadge,
} from "../../components";
import type { MemberTalentProfile } from "../../data/memberTalents";
import {
  calculateBandChemistry,
  selectMemberTalent,
  selectPlayer,
  selectTeamTalentSummary,
  selectTeammates,
  type BandChemistryBonuses,
  type GameState,
  type GroupChatCategory,
  type Member,
  type MemberMood,
  type MemberRole,
  type TeamTalentSummary,
} from "../../domain";
import {
  resolveMemberPortraitArtwork,
  resolveMemberPortraitResource,
  resolveMemberStagePortraitArtwork,
} from "./workstationHelpers";
import "./annual-recap.css";

type PortraitViewMode = "rehearsal" | "stage";

export interface MembersPanelProps {
  game: GameState;
  highlightedMemberId?: string | null;
}

const ROLE_LABELS: Readonly<Record<MemberRole, string>> = {
  leader: "队长兼主唱",
  leadGuitar: "主音吉他",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

const MOOD_META: Readonly<
  Record<
    MemberMood,
    { label: string; tone: "positive" | "info" | "warning" | "danger" }
  >
> = {
  hyped: { label: "亢奋", tone: "positive" },
  steady: { label: "稳定", tone: "info" },
  strained: { label: "焦躁", tone: "warning" },
  burnt: { label: "倦怠", tone: "danger" },
};

const CHAT_CATEGORY_LABELS: Readonly<Record<GroupChatCategory, string>> = {
  hangout: "宵夜闲聊",
  releaseHit: "发片热议",
  lowMoney: "手头紧",
  annualRecap: "年终感言",
};

function formatCareerMonth(month: number): string {
  const safe = Math.max(1, Math.round(month));
  const year = Math.floor((safe - 1) / 12) + 1;
  const monthInYear = ((safe - 1) % 12) + 1;
  return `第 ${year} 年 ${monthInYear} 月`;
}

function defaultPortraitMode(member: Member, hasStageArt: boolean): PortraitViewMode {
  return hasStageArt && member.mood === "hyped" ? "stage" : "rehearsal";
}

function formatChemistryBonusPills(bonuses: BandChemistryBonuses): string[] {
  const pills: string[] = [];
  if (bonuses.albumCreativity) pills.push(`作品创作 +${bonuses.albumCreativity}`);
  if (bonuses.albumMusicianship) {
    pills.push(`编曲演奏 +${bonuses.albumMusicianship}`);
  }
  if (bonuses.performanceCheck) pills.push(`现场判定 +${bonuses.performanceCheck}`);
  if (bonuses.encoreBonus) pills.push(`Encore +${bonuses.encoreBonus}%`);
  if (bonuses.promotionPopularity) {
    pills.push(`宣发人气 +${bonuses.promotionPopularity}`);
  }
  if (bonuses.conflictReduction) {
    pills.push(`摩擦减免 ${Math.round(bonuses.conflictReduction * 100)}%`);
  }
  if (bonuses.teamBuildingBelonging) {
    pills.push(`聚餐羁绊 +${bonuses.teamBuildingBelonging}`);
  }
  if (bonuses.socialContactsBonus) {
    pills.push(`人脉获取 +${Math.round(bonuses.socialContactsBonus * 100)}%`);
  }
  if (bonuses.statusRecoveryBonus) {
    pills.push(`心态恢复 +${bonuses.statusRecoveryBonus}`);
  }
  return pills;
}

function formatTalentEffectChips(talent: MemberTalentProfile): string[] {
  const e = talent.effects;
  const chips: string[] = [];
  if (e.leadWriterScoreFloor) {
    chips.push(`主创保底 +${e.leadWriterScoreFloor.toFixed(1)}分`);
  }
  if (e.leadWriterViralBonus) {
    // Decimal ratio (0.25 -> +25%)
    chips.push(`主创传播 +${Math.round(e.leadWriterViralBonus * 100)}%`);
  }
  if (e.leadWriterReputationBonus) {
    chips.push(`主创口碑 +${e.leadWriterReputationBonus}`);
  }
  if (e.rehearsalMusicianshipBonus) {
    chips.push(`排练演奏 +${e.rehearsalMusicianshipBonus}`);
  }
  if (e.encoreBonusPercent) {
    chips.push(`安可成功率 +${e.encoreBonusPercent}%`);
  }
  if (e.hangoutEnergyBonus) {
    chips.push(`聚餐精力 +${e.hangoutEnergyBonus}`);
  }
  if (e.hangoutBondBonus) {
    chips.push(`聚餐羁绊 +${e.hangoutBondBonus}`);
  }
  if (e.sideGigPayoutBonusPercent) {
    chips.push(`接活酬劳 +${e.sideGigPayoutBonusPercent}%`);
  }
  if (e.inspirationDropBonusPercent) {
    chips.push(`灵感掉落 +${e.inspirationDropBonusPercent}%`);
  }
  return chips;
}

function formatTeamPassivePills(summary: TeamTalentSummary): string[] {
  const pills: string[] = [];
  if (summary.rehearsalMusicianshipBonus > 0) {
    pills.push(`排练演奏 +${summary.rehearsalMusicianshipBonus}`);
  }
  if (summary.encoreBonusPercent > 0) {
    pills.push(`现场安可 +${summary.encoreBonusPercent}%`);
  }
  if (summary.hangoutEnergyBonus > 0) {
    pills.push(`聚餐回精力 +${summary.hangoutEnergyBonus}`);
  }
  if (summary.hangoutBondBonus > 0) {
    pills.push(`聚餐涨羁绊 +${summary.hangoutBondBonus}`);
  }
  if (summary.sideGigPayoutBonusPercent > 0) {
    pills.push(`接活酬劳 +${summary.sideGigPayoutBonusPercent}%`);
  }
  if (summary.inspirationDropBonusPercent > 0) {
    pills.push(`灵感掉落 +${summary.inspirationDropBonusPercent}%`);
  }
  return pills;
}

function MemberTalentCard({
  member,
  highlighted,
  portraitMode,
  onTogglePortraitMode,
}: {
  member: Member;
  highlighted: boolean;
  portraitMode: PortraitViewMode;
  onTogglePortraitMode: () => void;
}) {
  const talent = selectMemberTalent(member);
  const mood = MOOD_META[member.mood];
  const portraitSizes = member.isPlayer ? "112px" : "96px";
  const stageArtwork = resolveMemberStagePortraitArtwork(member, portraitSizes);
  const rehearsalArtwork = resolveMemberPortraitArtwork(member, portraitSizes);
  const resource = resolveMemberPortraitResource(member);
  const effectiveMode: PortraitViewMode =
    portraitMode === "stage" && stageArtwork ? "stage" : "rehearsal";
  const artwork =
    effectiveMode === "stage" && stageArtwork ? stageArtwork : rehearsalArtwork;
  const effectChips = formatTalentEffectChips(talent);
  const bondTone =
    member.bond >= 75
      ? "positive"
      : member.bond >= 45
        ? "accent"
        : member.bond >= 25
          ? "warning"
          : "danger";

  return (
    <article
      className="mp-member-card"
      data-player={member.isPlayer}
      data-highlighted={highlighted}
      data-portrait-mode={effectiveMode}
    >
      <header className="mp-member-card__head">
        <div className="mp-member-card__portrait-col">
          <span
            className="mp-member-card__portrait-frame"
            data-portrait-mode={effectiveMode}
          >
            <PortraitPlaceholder
              name={member.name}
              size={member.isPlayer ? "lg" : "md"}
              src={artwork?.src}
              srcSet={artwork?.srcSet}
              sizes={artwork?.sizes}
              objectPosition={artwork?.focalPoint}
              alt={artwork?.alt ?? resource?.alt ?? member.name}
              fallback={resource?.placeholder}
              statusTone={mood.tone === "info" ? "neutral" : mood.tone}
              statusLabel={`心态：${mood.label}`}
            />
          </span>

          {stageArtwork && (
            <button
              type="button"
              className="mp-portrait-toggle"
              data-mode={effectiveMode}
              aria-pressed={effectiveMode === "stage"}
              aria-label={`切换 ${member.name} 立绘模式（当前：${
                effectiveMode === "stage" ? "舞台高光" : "排练日常"
              }）`}
              onClick={onTogglePortraitMode}
            >
              <span data-active={effectiveMode === "rehearsal"}>排练态</span>
              <span className="mp-portrait-toggle__sep" aria-hidden="true">
                /
              </span>
              <span data-active={effectiveMode === "stage"}>舞台态</span>
            </button>
          )}
        </div>

        <div className="mp-member-card__identity">
          <div className="mp-member-card__name-row">
            <h3>{member.name}</h3>
            <StatusBadge tone={mood.tone} showIcon={false}>
              心态：{mood.label}
            </StatusBadge>
            <StatusBadge
              tone={effectiveMode === "stage" ? "accent" : "neutral"}
              showIcon={false}
              className="mp-member-card__mode-badge"
            >
              {effectiveMode === "stage" ? "舞台高光" : "排练日常"}
            </StatusBadge>
            {member.isPlayer && (
              <StatusBadge tone="accent" showIcon={false}>
                主角队长
              </StatusBadge>
            )}
          </div>
          <p className="mp-member-card__role">{ROLE_LABELS[member.role]}</p>
          {member.traits.length > 0 && (
            <div className="mp-member-card__traits">
              {member.traits.map((trait) => (
                <StatusBadge key={trait} showIcon={false}>
                  {trait}
                </StatusBadge>
              ))}
            </div>
          )}
        </div>
      </header>

      <AttributeMeter
        label="羁绊好感"
        value={member.bond}
        size="compact"
        tone={bondTone}
        description={
          member.bond < 25
            ? "羁绊告急：尽快安排聚餐休整，防止队内决裂。"
            : undefined
        }
      />

      <div className="mp-talent-box" aria-label={`${member.name}的专属天赋`}>
        <div className="mp-talent-box__top">
          <span className="mp-talent-box__name">
            <LightningIcon size={14} weight="fill" aria-hidden="true" />
            专属天赋 · {talent.talentName}
          </span>
        </div>
        <p className="mp-talent-box__summary">{talent.summary}</p>
        {effectChips.length > 0 && (
          <div className="mp-talent-box__chips">
            {effectChips.map((chip) => (
              <span key={chip} className="mp-talent-box__chip">
                {chip}
              </span>
            ))}
          </div>
        )}
        <p className="mp-talent-box__drawback">
          <WarningCircleIcon size={13} weight="fill" aria-hidden="true" />
          <span>{talent.drawbackHint}</span>
        </p>
      </div>

      {member.quote && (
        <blockquote className="mp-member-card__quote">
          “{member.quote}”
        </blockquote>
      )}
    </article>
  );
}

export function MembersPanel({
  game,
  highlightedMemberId,
}: MembersPanelProps) {
  const [portraitOverrides, setPortraitOverrides] = useState<
    Record<string, PortraitViewMode>
  >({});

  useEffect(() => {
    setPortraitOverrides({});
  }, [game.id]);

  const player = selectPlayer(game);
  const teammates = selectTeammates(game);
  const chemistryTraits = calculateBandChemistry(game.members);
  const teamPassives = formatTeamPassivePills(selectTeamTalentSummary(game));
  const memberById = new Map(game.members.map((member) => [member.id, member]));
  const chatEntries = [...game.band.groupChatLog].reverse();

  function effectiveModeFor(member: Member): PortraitViewMode {
    const hasStageArt = Boolean(resolveMemberStagePortraitArtwork(member));
    if (!hasStageArt) return "rehearsal";
    return (
      portraitOverrides[member.id] ?? defaultPortraitMode(member, hasStageArt)
    );
  }

  function handleToggleMemberPortrait(member: Member) {
    const current = effectiveModeFor(member);
    const next: PortraitViewMode = current === "stage" ? "rehearsal" : "stage";
    playSound("uiClick");
    setPortraitOverrides((prev) => ({
      ...prev,
      [member.id]: next,
    }));
  }

  function handleSetAllPortraitMode(mode: PortraitViewMode) {
    playSound("uiClick");
    setPortraitOverrides(
      Object.fromEntries(game.members.map((member) => [member.id, mode])),
    );
  }

  const membersWithStageArt = game.members.filter((member) =>
    Boolean(resolveMemberStagePortraitArtwork(member)),
  );
  const allStageMode =
    membersWithStageArt.length > 0 &&
    membersWithStageArt.every(
      (member) => effectiveModeFor(member) === "stage",
    );
  const allRehearsalMode =
    membersWithStageArt.length > 0 &&
    membersWithStageArt.every(
      (member) => effectiveModeFor(member) === "rehearsal",
    );

  return (
    <div className="ws-page-stack">
      <header className="ws-page-heading">
        <div>
          <p className="ws-section-kicker">BAND ROSTER · 固定阵容</p>
          <h2>五个人，一直走到最后</h2>
          <p>
            每位队友都有独一无二的专属乐手天赋、实时心态与羁绊好感；不再有繁琐个人属性刷表，排练、写歌与宵夜都将由全队默契共同驱动。
          </p>
        </div>
        <div className="mp-header-controls">
          {membersWithStageArt.length > 0 && (
            <div
              className="mp-batch-portrait-switch"
              role="group"
              aria-label="全员立绘模式切换"
            >
              <button
                type="button"
                className="mp-batch-portrait-switch__btn"
                data-active={allRehearsalMode}
                aria-pressed={allRehearsalMode}
                onClick={() => handleSetAllPortraitMode("rehearsal")}
              >
                排练态
              </button>
              <button
                type="button"
                className="mp-batch-portrait-switch__btn"
                data-active={allStageMode}
                aria-pressed={allStageMode}
                onClick={() => handleSetAllPortraitMode("stage")}
              >
                舞台态
              </button>
            </div>
          )}
          <StatusBadge tone="info">{game.members.length} 名正式成员</StatusBadge>
        </div>
      </header>

      <div className="mp-synergy-grid">
        <section className="mp-synergy-box" aria-label="乐队化学反应">
          <div className="mp-synergy-box__header">
            <div>
              <p className="ws-section-kicker">BAND CHEMISTRY</p>
              <h3>乐队化学反应</h3>
            </div>
            <StatusBadge
              tone={chemistryTraits.length > 0 ? "accent" : "neutral"}
              icon={<SparkleIcon size={13} weight="fill" aria-hidden="true" />}
            >
              已激活 {chemistryTraits.length} 项
            </StatusBadge>
          </div>
          {chemistryTraits.length === 0 ? (
            <p className="ws-chemistry-strip__empty">
              当前阵容未触发成对化学反应，五位成员以各自天赋独立支撑乐队运转。
            </p>
          ) : (
            <div className="ws-chemistry-grid">
              {chemistryTraits.map((trait) => {
                const pills = formatChemistryBonusPills(trait.bonuses);
                return (
                  <article key={trait.id} className="ws-chemistry-card">
                    <div className="ws-chemistry-card__head">
                      <h4>{trait.name}</h4>
                      <div className="ws-chemistry-card__triggers">
                        {trait.triggerTags.map((tag) => (
                          <StatusBadge key={tag} tone="neutral" showIcon={false}>
                            {tag}
                          </StatusBadge>
                        ))}
                      </div>
                    </div>
                    <p>{trait.description}</p>
                    <div className="ws-chemistry-card__bonuses">
                      {pills.map((pill) => (
                        <span key={pill}>{pill}</span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="mp-synergy-box" aria-label="全队天赋被动总览">
          <div className="mp-synergy-box__header">
            <div>
              <p className="ws-section-kicker">TEAM TALENT PASSIVES</p>
              <h3>团队常驻天赋加成</h3>
            </div>
            <StatusBadge tone="positive" showIcon={false}>
              全队叠加生效
            </StatusBadge>
          </div>
          {teamPassives.length === 0 ? (
            <p className="ws-chemistry-strip__empty">
              本阵容侧重主创爆发型天赋，可在写歌立项时灵活切换主创队友触发！
            </p>
          ) : (
            <div className="mp-passive-pills">
              {teamPassives.map((pill) => (
                <span key={pill} className="mp-passive-pill">
                  <LightningIcon size={12} weight="fill" aria-hidden="true" />
                  {pill}
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="mp-roster-grid" aria-label="乐队成员天赋与羁绊">
        <MemberTalentCard
          member={player}
          highlighted={highlightedMemberId === player.id}
          portraitMode={effectiveModeFor(player)}
          onTogglePortraitMode={() => handleToggleMemberPortrait(player)}
        />
        {teammates.map((member) => (
          <MemberTalentCard
            key={member.id}
            member={member}
            highlighted={highlightedMemberId === member.id}
            portraitMode={effectiveModeFor(member)}
            onTogglePortraitMode={() => handleToggleMemberPortrait(member)}
          />
        ))}
      </section>

      <section className="mp-chat-section" aria-labelledby="mp-group-chat-title">
        <header className="mp-chat-section__header">
          <h3 id="mp-group-chat-title">
            <ChatsCircleIcon size={20} weight="duotone" aria-hidden="true" />
            乐队微信群 / 宵夜动态
          </h3>
          <span className="bb-mono-number">{chatEntries.length} 条记录</span>
        </header>

        {chatEntries.length === 0 ? (
          <div className="ws-empty-line">
            群里还安静着——去聚餐休整、发首爆款新作或者熬过一次月底盘点，大家就会在群里刷屏！
          </div>
        ) : (
          <ol className="mp-chat-list" aria-label="乐队微信群消息">
            {chatEntries.map((entry) => {
              const speaker = memberById.get(entry.memberId);
              const artwork = speaker
                ? resolveMemberPortraitArtwork(speaker, "64px")
                : undefined;
              return (
                <li key={entry.id} className="mp-chat-item">
                  <PortraitPlaceholder
                    name={entry.memberName}
                    size="sm"
                    src={artwork?.src}
                    srcSet={artwork?.srcSet}
                    sizes={artwork?.sizes}
                    objectPosition={artwork?.focalPoint}
                    alt={artwork?.alt ?? entry.memberName}
                  />
                  <div className="mp-chat-item__content">
                    <div className="mp-chat-item__meta">
                      <strong>{entry.memberName}</strong>
                      <StatusBadge tone="neutral" showIcon={false}>
                        {CHAT_CATEGORY_LABELS[entry.category]}
                      </StatusBadge>
                      <time className="mp-chat-item__time">
                        {formatCareerMonth(entry.month)}
                      </time>
                    </div>
                    <p>{entry.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
