import {
  ArrowRightIcon,
  ChatsCircleIcon,
  ConfettiIcon,
  CrownIcon,
  MedalIcon,
  QuotesIcon,
  SparkleIcon,
  TrophyIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { playSound, type SoundEffectId } from "../../audio/soundEngine";
import {
  ArtworkImage,
  Button,
  Dialog,
  PortraitPlaceholder,
  StatusBadge,
} from "../../components";
import {
  ANNUAL_AWARDS_ARTWORK,
  LEGACY_PORTRAITS,
  portraitArtwork,
  type ArtworkResource,
} from "../../data/artwork";
import { PLAYER_AVATARS } from "../../data/avatars";
import { CANDIDATES } from "../../data/candidates";
import {
  selectBandRank,
  selectCurrentEra,
  type GameState,
  type Member,
  type MemberRole,
} from "../../domain";
import "./annual-recap.css";

export interface AnnualRecapModalProps {
  game: GameState;
  open: boolean;
  onClose: () => void;
  onPlaySound?: (cue: SoundEffectId) => void;
}

const ROLE_LABELS: Readonly<Record<MemberRole, string>> = {
  leader: "队长兼主唱",
  leadGuitar: "主音吉他",
  bass: "贝斯",
  drums: "鼓手",
  keyboard: "键盘",
};

function formatCurrencySigned(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe > 0 ? "+" : safe < 0 ? "-" : "";
  return `${sign}¥${Math.abs(safe).toLocaleString("zh-CN")}`;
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
    return portraitArtwork(portrait, "64px");
  }
  const legacyId = member.avatarId || member.id;
  return Object.hasOwn(LEGACY_PORTRAITS, legacyId)
    ? LEGACY_PORTRAITS[legacyId as keyof typeof LEGACY_PORTRAITS]
    : undefined;
}

export function AnnualRecapModal({
  game,
  open,
  onClose,
  onPlaySound,
}: AnnualRecapModalProps) {
  const recap = game.pendingAnnualRecap;
  const playedYearRef = useRef<number | null>(null);
  const nextYearButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || !recap) {
      playedYearRef.current = null;
      return;
    }
    if (playedYearRef.current === recap.year) {
      return;
    }
    playedYearRef.current = recap.year;
    const cue: SoundEffectId = recap.awardWon ? "showLegendary" : "monthSettle";
    if (onPlaySound) {
      onPlaySound(cue);
    } else {
      playSound(cue);
    }
  }, [open, recap, onPlaySound]);

  if (!open || !recap) {
    return null;
  }

  const rank = selectBandRank(game);
  const era = selectCurrentEra(game);
  const bestWork = recap.bestWorkId
    ? game.releasedWorks.find((work) => work.id === recap.bestWorkId)
    : undefined;
  const quoteMember = game.members.find(
    (member) => member.id === recap.teammateGroupQuote.memberId,
  );
  const quoteArtwork = resolveMemberArtwork(quoteMember);
  const quoteName = quoteMember?.name ?? recap.teammateGroupQuote.memberName;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      className="ar-modal"
      initialFocusRef={nextYearButtonRef}
      title={`第 ${recap.year} 年年度盘点 & 金曲大赏`}
      description={`${game.band.name} · ${rank.title} · ${era.title}`}
      footer={
        <div className="ar-footer">
          <span className="ar-footer__meta">
            当前咖位：Lv.{rank.level} {rank.title}
          </span>
          <Button
            ref={nextYearButtonRef}
            variant="primary"
            size="lg"
            icon={<ArrowRightIcon size={18} weight="bold" aria-hidden="true" />}
            iconPosition="end"
            onClick={onClose}
          >
            迈入第 {recap.year + 1} 年
          </Button>
        </div>
      }
    >
      <div className="ar-body">
        <header className="ar-header">
          <ArtworkImage
            artwork={ANNUAL_AWARDS_ARTWORK}
            className="ar-header__art"
            decorative
            eager
          />
          <div className="ar-header__content">
            <span className="ar-header__eyebrow">
              YEAR {String(recap.year).padStart(2, "0")} · GOLDEN MELODY NIGHT
            </span>
            <h3>
              {game.band.name} · 第 {recap.year} 年年终报告
            </h3>
            <div className="ar-header__badges">
              <StatusBadge
                tone="accent"
                icon={<CrownIcon size={13} weight="fill" aria-hidden="true" />}
              >
                {rank.title}
              </StatusBadge>
              {recap.awardWon && (
                <StatusBadge
                  tone="warning"
                  icon={<TrophyIcon size={13} weight="fill" aria-hidden="true" />}
                >
                  大赏获奖
                </StatusBadge>
              )}
            </div>
          </div>
        </header>

        <dl className="ar-stats" aria-label="年度关键数据">
          <div>
            <dt>本年发行作品</dt>
            <dd className="bb-mono-number">{recap.worksReleasedCount} 部</dd>
          </div>
          <div>
            <dt>完成演出</dt>
            <dd className="bb-mono-number">{recap.showsPlayedCount} 场</dd>
          </div>
          <div>
            <dt>年度净收支</dt>
            <dd
              className="bb-mono-number"
              data-positive={recap.netIncomeThisYear >= 0}
            >
              {formatCurrencySigned(recap.netIncomeThisYear)}
            </dd>
          </div>
        </dl>

        <section
          className="ar-award-stage"
          data-won={Boolean(recap.awardWon)}
          aria-labelledby="ar-award-heading"
        >
          <div className="ar-section-head">
            <TrophyIcon size={18} weight="duotone" aria-hidden="true" />
            <h4 id="ar-award-heading">年度金曲大赏揭晓</h4>
          </div>

          {recap.awardWon ? (
            <div className="ar-trophy-card">
              <div className="ar-trophy-card__emblem" aria-hidden="true">
                <TrophyIcon size={34} weight="fill" />
                <ConfettiIcon size={18} weight="duotone" />
              </div>
              <div className="ar-trophy-card__copy">
                <span className="ar-trophy-card__kicker">
                  🏆 恭喜斩获年度大奖
                </span>
                <h5>{recap.awardWon.title}</h5>
                {bestWork && (
                  <p className="ar-trophy-card__work">
                    年度代表作：《{bestWork.title}》（乐评{" "}
                    {bestWork.criticScore.toFixed(1)} / 10）
                  </p>
                )}
                <div className="ar-trophy-card__bonuses">
                  <span>
                    奖金 +¥{recap.awardWon.cashPrize.toLocaleString("zh-CN")}
                  </span>
                  <span>口碑 +{recap.awardWon.reputationBonus}</span>
                  <span>人气 +{recap.awardWon.popularityBonus}</span>
                </div>
              </div>
            </div>
          ) : recap.nominations.length > 0 ? (
            <div className="ar-quiet-card" data-nominated="true">
              <MedalIcon size={26} weight="duotone" aria-hidden="true" />
              <div>
                <strong>今年遗憾陪跑，但名字已经写进评审名单</strong>
                <p>
                  获得 {recap.nominations.length} 项入围证明行业正在抬头看你们——把明年那首歌打磨到极致，奖杯迟早轮到你们抱走。
                </p>
              </div>
            </div>
          ) : (
            <div className="ar-quiet-card" data-nominated="false">
              <SparkleIcon size={24} weight="duotone" aria-hidden="true" />
              <div>
                <strong>安静沉淀的一年</strong>
                <p>
                  这一年没踏上颁奖礼红毯，但排练室里的每一拍都在替未来蓄力。新的一年多发新作、多登舞台，冲进大赏入围名单！
                </p>
              </div>
            </div>
          )}

          {recap.nominations.length > 0 && (
            <div className="ar-nominations" aria-label="本年入围提名">
              <span>本年入围提名：</span>
              <ul>
                {recap.nominations.map((nomination) => {
                  const isWinner = recap.awardWon?.title === nomination;
                  return (
                    <li key={nomination} data-winner={isWinner}>
                      {isWinner && (
                        <TrophyIcon size={12} weight="fill" aria-hidden="true" />
                      )}
                      <span>{nomination}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {recap.highlightComment && (
          <section
            className="ar-highlight-quote"
            aria-label="年度高赞听众热评"
          >
            <div className="ar-section-head">
              <QuotesIcon size={17} weight="duotone" aria-hidden="true" />
              <h4>年度高赞热评</h4>
              {bestWork && (
                <span className="ar-highlight-quote__source">
                  来自《{bestWork.title}》
                </span>
              )}
            </div>
            <blockquote>“{recap.highlightComment}”</blockquote>
          </section>
        )}

        <section className="ar-group-chat" aria-label="乐队群年终感言">
          <div className="ar-section-head">
            <ChatsCircleIcon size={17} weight="duotone" aria-hidden="true" />
            <h4>乐队微信群 · 年终一句</h4>
          </div>
          <div className="ar-chat-bubble">
            <PortraitPlaceholder
              name={quoteName}
              size="md"
              src={quoteArtwork?.src}
              srcSet={quoteArtwork?.srcSet}
              sizes={quoteArtwork?.sizes}
              objectPosition={quoteArtwork?.focalPoint}
              alt={quoteArtwork?.alt ?? quoteName}
            />
            <div className="ar-chat-bubble__body">
              <div className="ar-chat-bubble__sender">
                <strong>{quoteName}</strong>
                {quoteMember && (
                  <span>{ROLE_LABELS[quoteMember.role]}</span>
                )}
              </div>
              <p>{recap.teammateGroupQuote.text}</p>
            </div>
          </div>
        </section>
      </div>
    </Dialog>
  );
}
