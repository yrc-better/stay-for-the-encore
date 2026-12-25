import { LightningIcon, SparkleIcon, UserFocusIcon } from "@phosphor-icons/react";
import { AttributeMeter, Button, StatusBadge } from "../../components";
import {
  calculateBandChemistry,
  selectPlayer,
  selectTeammates,
  type GameState,
  type Member,
  type MemberStatKey,
} from "../../domain";
import {
  actionButtonLabel,
  actionIsDisabled,
  formatChemistryBonusPills,
  MEMBER_STAT_LABELS,
  MemberStatusBadge,
  ROLE_LABELS,
  WorkstationPortrait,
} from "./workstationHelpers";

export interface MembersPanelProps {
  game: GameState;
  highlightedMemberId?: string | null;
  onTrainPlayer: () => void;
  onTrainTeammate: (memberId: string) => void;
}

function PlayerProfileCard({
  player,
  highlighted,
  onTrain,
  trainingDisabled,
  trainingLabel,
}: {
  player: Member;
  highlighted: boolean;
  onTrain: () => void;
  trainingDisabled: boolean;
  trainingLabel: string;
}) {
  return (
    <article
      className="ws-player-hero"
      data-highlighted={highlighted}
      aria-labelledby="ws-members-player-title"
    >
      <div className="ws-player-hero__identity">
        <WorkstationPortrait member={player} size="lg" />
        <div className="ws-player-hero__copy">
          <p className="ws-section-kicker">队长档案 · 主角五维</p>
          <div className="ws-player-hero__name-row">
            <h3 id="ws-members-player-title">{player.name}</h3>
            <MemberStatusBadge member={player} />
          </div>
          <p className="ws-player-hero__role">{ROLE_LABELS[player.role]}</p>
          <p className="ws-player-hero__bio">{player.biography}</p>
          <blockquote>“{player.quote}”</blockquote>
        </div>
      </div>

      <div className="ws-player-hero__stats" aria-label={`${player.name}的五维能力`}>
        {(Object.keys(MEMBER_STAT_LABELS) as MemberStatKey[]).map((stat) => (
          <AttributeMeter
            key={stat}
            label={MEMBER_STAT_LABELS[stat]}
            value={player.stats[stat]}
            size="compact"
            tone={stat === "belonging" ? "positive" : "accent"}
          />
        ))}
        <div className="ws-player-hero__action">
          <Button
            size="sm"
            variant="secondary"
            icon={<UserFocusIcon size={16} weight="bold" aria-hidden="true" />}
            onClick={onTrain}
            disabled={trainingDisabled}
          >
            {trainingLabel}
          </Button>
        </div>
      </div>
    </article>
  );
}

function TeammateCard({
  member,
  highlighted,
  onTrain,
  trainingDisabled,
  trainingButtonLabel,
}: {
  member: Member;
  highlighted: boolean;
  onTrain: (memberId: string) => void;
  trainingDisabled: boolean;
  trainingButtonLabel: string;
}) {
  return (
    <article
      className="ws-member-card"
      data-highlighted={highlighted}
    >
      <header>
        <WorkstationPortrait member={member} size="md" />
        <div>
          <h3>{member.name}</h3>
          <p>{ROLE_LABELS[member.role]}</p>
          <div className="ws-member-card__badges">
            <MemberStatusBadge member={member} />
            {member.traits.slice(0, 2).map((trait) => (
              <StatusBadge key={trait} showIcon={false}>
                {trait}
              </StatusBadge>
            ))}
          </div>
        </div>
      </header>
      <p className="ws-member-card__bio">{member.biography}</p>
      <div className="ws-member-stat-grid">
        {(Object.keys(MEMBER_STAT_LABELS) as MemberStatKey[]).map((stat) => (
          <div key={stat}>
            <span>{MEMBER_STAT_LABELS[stat]}</span>
            <strong className="bb-mono-number">{member.stats[stat]}</strong>
          </div>
        ))}
      </div>
      <blockquote>“{member.quote}”</blockquote>
      <Button
        size="sm"
        variant="secondary"
        icon={<LightningIcon size={16} weight="bold" aria-hidden="true" />}
        onClick={() => onTrain(member.id)}
        disabled={trainingDisabled}
      >
        {trainingButtonLabel}
      </Button>
    </article>
  );
}

export function MembersPanel({
  game,
  highlightedMemberId,
  onTrainPlayer,
  onTrainTeammate,
}: MembersPanelProps) {
  const player = selectPlayer(game);
  const teammates = selectTeammates(game);
  const chemistryTraits = calculateBandChemistry(game.members);
  const personalDisabled = actionIsDisabled("personalTraining", game);
  const personalLabel = personalDisabled
    ? actionButtonLabel("personalTraining", game)
    : "个人训练";
  const bandTrainingDisabled = actionIsDisabled("bandTraining", game);
  const bandTrainingLabel = bandTrainingDisabled
    ? actionButtonLabel("bandTraining", game)
    : "安排训练";

  return (
    <div className="ws-page-stack">
      <header className="ws-page-heading">
        <div>
          <p className="ws-section-kicker">固定阵容</p>
          <h2>五个人，一直走到最后</h2>
          <p>
            成员不会被替换。这里展示主角完整五维与四位队友的状态、性格与归属感。
          </p>
        </div>
        <StatusBadge tone="info">{game.members.length} 名正式成员</StatusBadge>
      </header>

      <section className="ws-chemistry-strip" aria-label="乐队化学反应">
        <header className="ws-chemistry-strip__header">
          <div>
            <p className="ws-section-kicker">BAND CHEMISTRY</p>
            <h3>乐队化学反应</h3>
          </div>
          <StatusBadge
            tone={chemistryTraits.length > 0 ? "accent" : "neutral"}
            icon={<SparkleIcon size={14} weight="fill" aria-hidden="true" />}
          >
            已激活 {chemistryTraits.length} 项
          </StatusBadge>
        </header>

        {chemistryTraits.length === 0 ? (
          <p className="ws-chemistry-strip__empty">
            当前阵容未触发成对化学反应，五位成员以各自性格独立支撑乐队运转。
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

      <PlayerProfileCard
        player={player}
        highlighted={highlightedMemberId === player.id}
        onTrain={onTrainPlayer}
        trainingDisabled={personalDisabled}
        trainingLabel={personalLabel}
      />

      <div className="ws-member-grid">
        {teammates.map((member) => (
          <TeammateCard
            key={member.id}
            member={member}
            highlighted={highlightedMemberId === member.id}
            onTrain={onTrainTeammate}
            trainingDisabled={bandTrainingDisabled}
            trainingButtonLabel={bandTrainingLabel}
          />
        ))}
      </div>
    </div>
  );
}
