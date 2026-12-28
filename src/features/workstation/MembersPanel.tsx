import {
  ChatsCircleIcon,
  LightningIcon,
  SparkleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import {
  AttributeMeter,
  PortraitPlaceholder,
  StatusBadge,
} from "../../components";
import {
  LEGACY_PORTRAITS,
  portraitArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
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
import "./annual-recap.css";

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

function resolveMemberArtwork(member: Member | undefined): ArtworkResource | undefined {
  if (!member) return undefined;
  const portrait = member.isPlayer
    ? PLAYER_AVATARS.find((avatar) => avatar.id === member.avatarId)?.portrait
    : CANDIDATES.find(
        (candidate) =>
          candidate.id === member.avatarId || candidate.id === member.id,
      )?.portrait;
  if (portrait?.available) {
    return portraitArtwork(portrait, "80px");
  }
  const legacyId = member.avatarId || member.id;
  return Object.hasOwn(LEGACY_PORTRAITS, legacyId)
    ? LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS]
    : undefined;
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
}: {
  member: Member;
  highlighted: boolean;
}) {
  const talent = selectMemberTalent(member);
  const mood = MOOD_META[member.mood];
  const artwork = resolveMemberArtwork(member);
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
    >
      <header className="mp-member-card__head">
        <PortraitPlaceholder
          name={member.name}
          size={member.isPlayer ? "lg" : "md"}
          src={artwork?.src}
          srcSet={artwork?.srcSet}
          sizes={artwork?.sizes}
          objectPosition={artwork?.focalPoint}
          alt={artwork?.alt ?? member.name}
          statusTone={mood.tone === "info" ? "neutral" : mood.tone}
          statusLabel={`心态：${mood.label}`}
        />

        <div className="mp-member-card__identity">
          <div className="mp-member-card__name-row">
            <h3>{member.name}</h3>
            <StatusBadge tone={mood.tone} showIcon={false}>
              心态：{mood.label}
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
  const player = selectPlayer(game);
  const teammates = selectTeammates(game);
  const chemistryTraits = calculateBandChemistry(game.members);
  const teamPassives = formatTeamPassivePills(selectTeamTalentSummary(game));
  const memberById = new Map(game.members.map((member) => [member.id, member]));
  const chatEntries = [...game.band.groupChatLog].reverse();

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
        <StatusBadge tone="info">{game.members.length} 名正式成员</StatusBadge>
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
        />
        {teammates.map((member) => (
          <MemberTalentCard
            key={member.id}
            member={member}
            highlighted={highlightedMemberId === member.id}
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
              const artwork = resolveMemberArtwork(speaker);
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
