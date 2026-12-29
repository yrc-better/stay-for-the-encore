import { useState } from "react";
import {
  ArrowRightIcon,
  BookOpenTextIcon,
  DownloadSimpleIcon,
  GuitarIcon,
  HardDrivesIcon,
  PlayIcon,
  TrashIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";
import {
  ArtworkImage,
  Button,
  Dialog,
  Feedback,
  Panel,
  StatusBadge,
} from "../components";
import { resolvePublicPath } from "../config/runtime";
import { OG_HERO_ARTWORK, OPENING_ARTWORK } from "../data";
import type { ExportResult, SaveResult } from "../persistence";

interface HomeScreenProps {
  hasSave: boolean;
  isReady: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenRules: () => void;
  loadError: string | null;
  onExportSave: () => ExportResult;
  onImportSave: (text: string) => SaveResult;
  onClearSave: () => SaveResult;
}

export function HomeScreen({
  hasSave,
  isReady,
  onContinue,
  onNewGame,
  onOpenRules,
  loadError,
  onExportSave,
  onImportSave,
  onClearSave,
}: HomeScreenProps) {
  const [confirmingNewGame, setConfirmingNewGame] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  function requestNewGame() {
    if (hasSave) {
      setConfirmingNewGame(true);
      return;
    }
    onNewGame();
  }

  function exportSave() {
    const result = onExportSave();
    if (!result.ok) {
      setSaveMessage(result.error);
      return;
    }
    const blob = new Blob([result.text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "band-simulator-save.json";
    link.click();
    URL.revokeObjectURL(url);
    setSaveMessage("存档文件已经导出。");
  }

  async function importSave(file: File | undefined) {
    if (!file) return;
    const result = onImportSave(await file.text());
    setSaveMessage(result.ok ? "存档导入成功。" : result.error);
  }

  return (
    <main className="home-shell">
      <section className="home-hero" aria-labelledby="game-title">
        <div className="home-hero__copy">
          <ArtworkImage
            artwork={OPENING_ARTWORK.graduationNight}
            className="home-hero__art"
            decorative
            eager
          />
          <div className="home-kicker">
            <GuitarIcon size={18} weight="fill" aria-hidden="true" />
            <span>独立摇滚乐队后台工作站</span>
            <small>v3.0</small>
          </div>
          <h1 id="game-title">毕业以后，组一支不会轻易散场的独立摇滚乐队。</h1>
          <p>
            从一间合租地下排练室出发，捡灵感写歌开盲盒、刷热评冲榜、迎战每月限定机缘，跨越四大音乐时代，把五个人二十年的独立摇滚履历演到安可灯海。
          </p>
          <div className="home-actions">
            <Button
              variant="primary"
              size="lg"
              icon={<PlayIcon size={19} weight="fill" aria-hidden="true" />}
              disabled={!hasSave || !isReady}
              onClick={onContinue}
            >
              继续游戏
            </Button>
            <Button
              size="lg"
              icon={<ArrowRightIcon size={19} weight="bold" aria-hidden="true" />}
              iconPosition="end"
              disabled={!isReady}
              onClick={requestNewGame}
            >
              新的乐队
            </Button>
            <Button
              variant="ghost"
              size="lg"
              icon={<BookOpenTextIcon size={19} aria-hidden="true" />}
              onClick={onOpenRules}
            >
              规则
            </Button>
          </div>
        </div>

        <Panel
          className="home-case"
          eyebrow="STAY FOR THE ENCORE · 3.0"
          title="二十年乐队巡演护照"
          description="一万元起家、每月 3 AP。告别繁琐填表，用灵感词条、队友天赋与时代风口打出属于你们的声音。"
          accent
        >
          <div className="home-case__hero">
            <ArtworkImage
              artwork={OG_HERO_ARTWORK}
              className="home-case__hero-art"
              eager
              style={{ objectPosition: "56% 36%" }}
            />
            <span className="home-case__hero-caption" aria-hidden="true">
              ROOFTOP ENCORE · 5-PIECE INDIE BAND
            </span>
          </div>
          <div className="home-case__status">
            <StatusBadge tone="accent">6 档乐队咖位</StatusBadge>
            <StatusBadge tone="info">灵感写歌开盲盒</StatusBadge>
            <StatusBadge tone="warning">四大音乐时代</StatusBadge>
          </div>
          <ol className="home-setlist">
            <li>
              <span>01</span>
              <div>
                <strong>组建五人独立乐队</strong>
                <small>12 位独立乐手各带专属天赋与群聊性格，自由拼出你的首发五人阵容</small>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>捡灵感发片刷热评</strong>
                <small>单曲 2 步快测、专辑 4 步冲榜，按商业 / 艺术 / 技术方向 0 AP 开盲盒看热评墙</small>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>冲 6 档咖位与年度金曲</strong>
                <small>6 大核心行动 + 每月限定机缘卡，走过独立潮、流量潮、音乐节与 AI 殿堂时代</small>
              </div>
            </li>
          </ol>
          <div className="home-save-state">
            <HardDrivesIcon size={20} aria-hidden="true" />
            <span>
              {hasSave
                ? "当前有一支乐队可以继续；老版本存档可自动无损迁移至 3.0"
                : "当前没有可继续的乐队，新游戏将从毕业之夜组队开始"}
            </span>
          </div>
          {loadError && (
            <Feedback
              role="alert"
              tone="danger"
              title="存档需要处理"
              description={loadError}
            />
          )}
          <div className="home-save-tools">
            <Button
              size="sm"
              variant="secondary"
              icon={<DownloadSimpleIcon size={16} weight="bold" />}
              disabled={!hasSave}
              onClick={exportSave}
            >
              导出存档
            </Button>
            <label className="home-file-button">
              <UploadSimpleIcon size={16} weight="bold" aria-hidden="true" />
              导入存档
              <input
                type="file"
                accept=".json,application/json"
                onChange={(event) => {
                  void importSave(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {(hasSave || loadError) && (
              <Button
                size="sm"
                variant="ghost"
                icon={<TrashIcon size={16} weight="bold" />}
                onClick={() => {
                  const result = onClearSave();
                  setSaveMessage(
                    result.ok ? "本地存档已经清除。" : result.error,
                  );
                }}
              >
                清除存档
              </Button>
            )}
          </div>
          {saveMessage && <p className="home-save-tools__message">{saveMessage}</p>}
          <p className="home-credits">
            角色手绘与摄影素材均已按许可使用。
            <a
              href={resolvePublicPath("/credits.html")}
              target="_blank"
              rel="noreferrer"
            >
              查看素材来源与许可
            </a>
          </p>
        </Panel>
      </section>

      <Dialog
        open={confirmingNewGame}
        onClose={() => setConfirmingNewGame(false)}
        title="覆盖当前存档？"
        description="开始新游戏后，旧乐队需要等到你手动保存或满年自动保存时才会被新存档覆盖。"
        size="sm"
        footer={
          <>
            <Button onClick={() => setConfirmingNewGame(false)}>取消</Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmingNewGame(false);
                onNewGame();
              }}
            >
              重新开始
            </Button>
          </>
        }
      >
        <p className="dialog-copy">
          重玩不会继承属性、成员或解锁内容。新的乐队将从毕业之夜重新组队并选择全部成员。
        </p>
      </Dialog>
    </main>
  );
}
