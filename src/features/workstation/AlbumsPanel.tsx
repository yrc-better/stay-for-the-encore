import { CheckIcon, VinylRecordIcon } from "@phosphor-icons/react";
import type { CSSProperties, ReactNode } from "react";
import {
  Button,
  Dialog,
  Panel,
  ProceduralAlbumCover,
  PROCEDURAL_ALBUM_COVER_TEMPLATES,
  formatAlbumCoverId,
} from "../../components";
import { NAME_SUGGESTIONS } from "../../data/nameSuggestions";
import type { GameState, Genre } from "../../domain";
import {
  actionIsDisabled,
  albumPhase,
  formatCurrency,
  formatNumber,
  renderStars,
} from "./workstationHelpers";

export interface AlbumCoverSlotProps {
  title: string;
  bandName: string;
  genre: Genre;
  coverId: string;
  releaseLabel?: string;
  showVinylSleeve?: boolean;
  className?: string;
}

export type AlbumCoverRenderer = (props: AlbumCoverSlotProps) => ReactNode;

function DefaultProceduralAlbumCover({
  title,
  bandName,
  genre,
  coverId,
  releaseLabel,
  showVinylSleeve = false,
  className,
}: AlbumCoverSlotProps) {
  return (
    <ProceduralAlbumCover
      title={title}
      bandName={bandName}
      genre={genre}
      coverId={coverId}
      releaseLabel={releaseLabel}
      showVinylSleeve={showVinylSleeve}
      size="fill"
      className={className}
    />
  );
}

function AlbumProgress({
  game,
  coverRenderer,
}: {
  game: GameState;
  coverRenderer: AlbumCoverRenderer;
}) {
  const album = game.activeAlbum;
  if (!album) {
    return (
      <div className="ws-empty-state">
        <VinylRecordIcon size={38} weight="duotone" aria-hidden="true" />
        <h3>还没有正在制作的专辑</h3>
        <p>
          第一次执行“制作专辑”时，会自动建立一张新专辑并推进10%或20%的进度。
        </p>
      </div>
    );
  }

  const previewCoverId =
    album.coverId ??
    formatAlbumCoverId(
      game.band.genre,
      PROCEDURAL_ALBUM_COVER_TEMPLATES[0].id,
    );
  const readyToRelease = album.progress === 100;

  return (
    <div className="ws-album-progress">
      <div className="ws-album-working-preview">
        {coverRenderer({
          title: album.workingTitle,
          bandName: game.band.name,
          genre: game.band.genre,
          coverId: previewCoverId,
          releaseLabel: readyToRelease
            ? "MASTER READY"
            : `WIP · ${album.progress}%`,
          showVinylSleeve: readyToRelease,
          className: "ws-album-vinyl ws-album-vinyl--working",
        })}
        <span
          className="ws-album-working-badge"
          data-ready={readyToRelease}
        >
          {readyToRelease ? "母带待发行" : `制作中 · ${album.progress}%`}
        </span>
      </div>
      <div className="ws-album-progress__body">
        <div className="ws-album-progress__title">
          <div>
            <p className="ws-section-kicker">{albumPhase(album.progress)}</p>
            <h3>{album.workingTitle}</h3>
          </div>
          {renderStars(album.quality)}
        </div>
        <div
          className="ws-progress"
          role="progressbar"
          aria-label="专辑制作进度"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={album.progress}
        >
          <span
            style={{ "--ws-progress": `${album.progress}%` } as CSSProperties}
          />
        </div>
        <div className="ws-album-checkpoints">
          {[40, 70, 100].map((checkpoint) => (
            <span
              key={checkpoint}
              data-complete={album.progress >= checkpoint}
            >
              <CheckIcon size={13} weight="bold" aria-hidden="true" />
              {checkpoint}%
            </span>
          ))}
        </div>
        <p>
          当前进度 {album.progress}%。达到40%后出现初始质量，70%和100%会分别检查演奏与团队状态。
        </p>
      </div>
    </div>
  );
}

export interface AlbumsPanelProps {
  game: GameState;
  onProduce: () => void;
  onAbandon: () => void;
  /** Optional drop-in renderer for ProceduralAlbumCover after merge. */
  renderAlbumCover?: AlbumCoverRenderer;
}

export function AlbumsPanel({
  game,
  onProduce,
  onAbandon,
  renderAlbumCover,
}: AlbumsPanelProps) {
  const coverRenderer = renderAlbumCover ?? DefaultProceduralAlbumCover;

  return (
    <div className="ws-page-stack">
      <Panel
        title="当前专辑"
        eyebrow="制作台"
        action={
          <div className="ws-panel-action-row">
            {game.activeAlbum && (
              <Button
                size="sm"
                variant="danger"
                onClick={onAbandon}
                disabled={game.status !== "active"}
              >
                放弃专辑
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              icon={<VinylRecordIcon size={16} weight="bold" aria-hidden="true" />}
              onClick={onProduce}
              disabled={actionIsDisabled("albumProduction", game)}
            >
              {game.activeAlbum?.progress === 100 ? "发行专辑" : "推进制作"}
            </Button>
          </div>
        }
      >
        <AlbumProgress game={game} coverRenderer={coverRenderer} />
      </Panel>

      <section>
        <header className="ws-page-heading ws-page-heading--compact">
          <div>
            <p className="ws-section-kicker">发行履历</p>
            <h2>已经留下的作品</h2>
          </div>
          <span className="bb-mono-number">
            {game.releasedAlbums.length} 张
          </span>
        </header>
        {game.releasedAlbums.length === 0 ? (
          <div className="ws-empty-line">
            第一张专辑发行后，会在这里保存星级、收听和收益。
          </div>
        ) : (
          <div className="ws-discography">
            {[...game.releasedAlbums].reverse().map((album, reverseIndex) => {
              const catalogNumber = game.releasedAlbums.length - reverseIndex;
              const releaseYear = Math.floor((album.releasedInMonth - 1) / 12) + 1;
              const releaseLabel = `Y${String(releaseYear).padStart(2, "0")} · LP${String(catalogNumber).padStart(2, "0")}`;

              return (
                <article key={album.id}>
                  {coverRenderer({
                    title: album.title,
                    bandName: game.band.name,
                    genre: game.band.genre,
                    coverId: album.coverId,
                    releaseLabel,
                    showVinylSleeve: true,
                    className: "ws-album-vinyl ws-album-vinyl--released",
                  })}
                  <div>
                    <h3>{album.title}</h3>
                    {renderStars(album.quality)}
                    <p>第 {album.releasedInMonth} 个月发行</p>
                  </div>
                  <dl>
                    <div>
                      <dt>首发收听</dt>
                      <dd>{formatNumber(album.listeners)}</dd>
                    </div>
                    <div>
                      <dt>净收益</dt>
                      <dd>{formatCurrency(album.netRevenue)}</dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export interface AlbumDialogProps {
  game: GameState;
  title: string;
  coverId: string;
  onTitleChange: (title: string) => void;
  onCoverChange: (coverId: string) => void;
  onClose: () => void;
  onProduce: (mode: "normal" | "concentrated" | "release") => void;
  renderAlbumCover?: AlbumCoverRenderer;
}

export function AlbumDialog({
  game,
  title,
  coverId,
  onTitleChange,
  onCoverChange,
  onClose,
  onProduce,
  renderAlbumCover,
}: AlbumDialogProps) {
  const album = game.activeAlbum;
  const readyToRelease = album?.progress === 100;
  const recording = (album?.progress ?? 0) >= 70;
  const suggestions = NAME_SUGGESTIONS[game.band.genre].albumNames.slice(0, 4);
  const coverRenderer = renderAlbumCover ?? DefaultProceduralAlbumCover;
  const releaseLabel = `Y${String(game.calendar.year).padStart(2, "0")} · LP${String(game.releasedAlbums.length + 1).padStart(2, "0")}`;

  return (
    <Dialog
      open
      onClose={onClose}
      size={readyToRelease ? "lg" : "md"}
      title={readyToRelease ? "发行专辑" : "制作专辑"}
      description={
        readyToRelease
          ? "确认名称和封面后，专辑会进行一次性首发结算。"
          : `当前阶段：${albumPhase(album?.progress ?? 0)}。`
      }
    >
      {readyToRelease ? (
        <div className="ws-release-form">
          <label>
            <span>专辑名称</span>
            <input
              value={title}
              maxLength={24}
              onChange={(event) => onTitleChange(event.target.value)}
            />
          </label>
          <div className="ws-suggestions">
            {suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                onClick={() => onTitleChange(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
          <fieldset>
            <legend>选择封面版式（实时预览标题与乐队名）</legend>
            <div className="ws-cover-grid">
              {PROCEDURAL_ALBUM_COVER_TEMPLATES.map((cover) => {
                const resolvedId = formatAlbumCoverId(
                  game.band.genre,
                  cover.id,
                );
                return (
                  <label
                    className="ws-cover-choice"
                    data-selected={coverId === resolvedId}
                    key={cover.id}
                  >
                    <input
                      type="radio"
                      name="album-cover"
                      checked={coverId === resolvedId}
                      onChange={() => onCoverChange(resolvedId)}
                    />
                    <span className="ws-cover-choice__frame">
                      {coverRenderer({
                        title: title.trim() || album.workingTitle,
                        bandName: game.band.name,
                        genre: game.band.genre,
                        coverId: resolvedId,
                        releaseLabel,
                        className: "ws-cover-choice__art",
                      })}
                    </span>
                    <strong>{cover.label}</strong>
                    <small>{cover.description}</small>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="ws-release-preview">
            <span>最终质量 {renderStars(album.quality)}</span>
            <span>发行费用 {formatCurrency(5_000)}</span>
          </div>
          <div className="ws-dialog-actions">
            <Button variant="ghost" onClick={onClose}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => onProduce("release")}
              disabled={!title.trim() || !coverId || game.band.funds < 5_000}
            >
              正式发行
            </Button>
          </div>
        </div>
      ) : (
        <div className="ws-production-options">
          {!album && (
            <label>
              <span>工作名称</span>
              <input
                value={title}
                maxLength={24}
                onChange={(event) => onTitleChange(event.target.value)}
                placeholder="未命名专辑"
              />
            </label>
          )}
          <button
            type="button"
            onClick={() => onProduce("normal")}
            disabled={
              game.month.actionPointsRemaining < 1 ||
              (recording && game.band.funds < 3_000)
            }
          >
            <span>
              <strong>普通制作</strong>
              <small>推进10%，不额外消耗全员状态</small>
            </span>
            <span>
              1 AP
              {recording ? ` + ${formatCurrency(3_000)}` : ""}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onProduce("concentrated")}
            disabled={
              game.month.actionPointsRemaining < 2 ||
              (recording && game.band.funds < 6_000)
            }
          >
            <span>
              <strong>集中制作</strong>
              <small>推进20%，全员状态下降一级</small>
            </span>
            <span>
              2 AP
              {recording ? ` + ${formatCurrency(6_000)}` : ""}
            </span>
          </button>
        </div>
      )}
    </Dialog>
  );
}
