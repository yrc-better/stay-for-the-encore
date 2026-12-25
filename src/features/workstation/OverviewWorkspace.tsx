import { ArtworkImage, Button } from "../../components";
import { BAND_ACTIONS, PERSONAL_ACTIONS } from "../../data/actions";
import { OPENING_ARTWORK } from "../../data/artwork";
import {
  operatingCostForVenueLevel,
  type ActionId,
  type GameState,
} from "../../domain";
import {
  ACTION_ICONS,
  actionButtonLabel,
  actionCostLabel,
  actionCostPips,
  actionIsDisabled,
  actionPreviewLines,
  formatCurrency,
  type WorkstationAction,
} from "./workstationHelpers";

export interface OverviewWorkspaceProps {
  game: GameState;
  onActivateAction: (actionId: ActionId) => void;
}

function ActionCostBadge({ actionId }: { actionId: ActionId }) {
  const { min, max } = actionCostPips(actionId);
  const label = actionCostLabel(actionId);

  return (
    <span className="ws-action-cost" aria-label={`消耗 ${label}`}>
      <span className="ws-action-cost__pips" aria-hidden="true">
        {[1, 2, 3].map((pip) => (
          <i
            key={pip}
            data-state={
              pip <= min ? "required" : pip <= max ? "optional" : "empty"
            }
          />
        ))}
      </span>
      <span className="ws-action-cost__text">{label}</span>
    </span>
  );
}

function ActionCard({
  action,
  game,
  onActivate,
}: {
  action: WorkstationAction;
  game: GameState;
  onActivate: (actionId: ActionId) => void;
}) {
  const used = game.month.usedActions.includes(action.id);
  const disabled = actionIsDisabled(action.id, game);
  const previewLines = actionPreviewLines(action);
  const buttonText = actionButtonLabel(action.id, game);

  return (
    <article
      className="ws-action-card"
      data-used={used}
      data-category={action.category}
    >
      <div className="ws-action-card__head">
        <div className="ws-action-card__identity">
          <span className="ws-action-card__icon" aria-hidden="true">
            {ACTION_ICONS[action.id]}
          </span>
          <h4>{action.label}</h4>
        </div>
        <ActionCostBadge actionId={action.id} />
      </div>

      <p className="ws-action-card__desc">{action.description}</p>

      <div className="ws-action-card__effects" aria-label="固定结果">
        {previewLines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </div>

      <div className="ws-action-card__footer">
        <Button
          size="sm"
          variant={action.id === "performance" ? "primary" : "secondary"}
          fullWidth
          disabled={disabled}
          onClick={() => onActivate(action.id)}
        >
          {buttonText}
        </Button>
      </div>
    </article>
  );
}

function ActionGridSection({
  title,
  description,
  actions,
  game,
  onActivate,
}: {
  title: string;
  description: string;
  actions: readonly WorkstationAction[];
  game: GameState;
  onActivate: (actionId: ActionId) => void;
}) {
  return (
    <section className="ws-action-section">
      <header className="ws-action-section__header">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </header>
      <div className="ws-action-grid">
        {actions.map((action) => (
          <ActionCard
            key={action.id}
            action={action}
            game={game}
            onActivate={onActivate}
          />
        ))}
      </div>
    </section>
  );
}

export function OverviewWorkspace({
  game,
  onActivateAction,
}: OverviewWorkspaceProps) {
  const activeAlbum = game.activeAlbum;
  const hasReleasedAlbum = game.releasedAlbums.length > 0;
  const operatingTier = operatingCostForVenueLevel(
    game.band.unlockedVenueLevel,
  );

  return (
    <div className="ws-page-stack">
      <section className="ws-overview-brief">
        <ArtworkImage
          artwork={OPENING_ARTWORK.firstRehearsal}
          className="ws-overview-brief__art"
          decorative
        />
        <div>
          <p className="ws-section-kicker">本月重点</p>
          <h2>
            {activeAlbum
              ? `继续完成《${activeAlbum.workingTitle}》`
              : hasReleasedAlbum
                ? "安排下一次公开活动"
                : "完成第一次演出，开始积累履历"}
          </h2>
          <p>
            普通行动点击即直接结算并在右栏实时记录；同种行动每月仅限一次，未用行动点将在月末恢复主角状态。
          </p>
        </div>
        <div className="ws-overview-brief__ledger">
          <span>本月公开活动</span>
          <strong>{game.month.hadPublicActivity ? "已完成" : "尚未完成"}</strong>
          <span>连续沉寂</span>
          <strong>{game.band.publicInactivityMonths} 个月</strong>
          <span>月末运营费</span>
          <strong>
            {operatingTier.label} · {formatCurrency(operatingTier.cost)}
          </strong>
        </div>
      </section>

      <ActionGridSection
        title="个人行动"
        description="只影响主角本人，兼职收入进入乐队公共账户。"
        actions={PERSONAL_ACTIONS}
        game={game}
        onActivate={onActivateAction}
      />
      <ActionGridSection
        title="乐队行动"
        description="推进成员培养、专辑制作、现场演出与公众活动。"
        actions={BAND_ACTIONS}
        game={game}
        onActivate={onActivateAction}
      />
    </div>
  );
}
