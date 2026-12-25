import { lazy, Suspense, useEffect, useState } from "react";
import { EVENTS, GENRES } from "../data";
import type { EventContent } from "../data/types";
import {
  selectBandAttributes,
  type GameState,
  type WeightedEventCandidate,
} from "../domain";
import { useGameStore } from "../store";
import { HomeScreen } from "./HomeScreen";
import { MonthEventDialog } from "./MonthEventDialog";
import { RulesDialog } from "./RulesDialog";
import "./app.css";

type AppView = "home" | "opening" | "workstation";

function careerEraForMonth(month: number): 1 | 2 | 3 | 4 | 5 {
  if (month <= 24) return 1;
  if (month <= 60) return 2;
  if (month <= 120) return 3;
  if (month <= 180) return 4;
  return 5;
}

export function buildWeightedEventCandidates(
  game: GameState,
  eventCatalog: readonly EventContent[] = EVENTS,
): WeightedEventCandidate[] {
  const currentMonth = game.calendar.completedMonths + 1;
  const currentEra = careerEraForMonth(currentMonth);
  const attributes = selectBandAttributes(game);
  const genreConfig = GENRES.find((item) => item.id === game.band.genre);
  const commercialMultiplier =
    genreConfig?.hiddenModifiers.commercialEventWeightMultiplier ?? 1;
  const memberIds = new Set(game.members.map((member) => member.id));
  const storyTags = new Set(game.members.flatMap((member) => member.hiddenTags));
  const scheduledIds = new Set(
    game.scheduledEvents
      .filter((event) => event.dueMonth <= currentMonth)
      .map((event) => event.eventId),
  );
  const hasMemberTension =
    game.belongingCrises.length > 0 || game.band.conflictPenalty > 0;
  const hasFinancialStrain =
    game.financialCrisis.active || game.band.funds < 0;

  return eventCatalog
    .filter((event) => {
      if (scheduledIds.has(event.id)) {
        return true;
      }
      if (event.minMonth && currentMonth < event.minMonth) {
        return false;
      }
      if (event.maxMonth && currentMonth > event.maxMonth) {
        return false;
      }
      if (event.genres && !event.genres.includes(game.band.genre)) {
        return false;
      }
      if (
        event.minPopularity !== undefined &&
        attributes.popularity < event.minPopularity
      ) {
        return false;
      }
      if (
        event.maxPopularity !== undefined &&
        attributes.popularity > event.maxPopularity
      ) {
        return false;
      }
      if (
        event.minReleasedAlbums !== undefined &&
        game.releasedAlbums.length < event.minReleasedAlbums
      ) {
        return false;
      }
      if (
        event.minVenueLevel !== undefined &&
        game.band.unlockedVenueLevel < event.minVenueLevel
      ) {
        return false;
      }
      if (
        event.requiresMemberIds &&
        !event.requiresMemberIds.some((memberId) => memberIds.has(memberId))
      ) {
        return false;
      }
      if (
        event.requiresTags &&
        !event.requiresTags.every((tag) => storyTags.has(tag))
      ) {
        return false;
      }
      if (
        event.excludesTags &&
        event.excludesTags.some((tag) => storyTags.has(tag))
      ) {
        return false;
      }
      if (event.requiresActiveAlbum && !game.activeAlbum) {
        return false;
      }
      return true;
    })
    .map((event) => {
      let weight = event.weight ?? 1;

      if (event.pool === "industry" || event.pool === "publicOpinion") {
        weight *= commercialMultiplier;
      }

      if (
        event.minMonth !== undefined &&
        careerEraForMonth(event.minMonth) === currentEra
      ) {
        weight *= currentEra >= 3 ? 1.8 : 1.35;
      }

      if (
        game.activeAlbum &&
        (event.pool === "album" || event.requiresActiveAlbum)
      ) {
        weight *= 1.5;
      }

      if (
        hasFinancialStrain &&
        (event.pool === "life" || event.pool === "industry")
      ) {
        weight *= 1.45;
      }

      if (hasMemberTension && event.pool === "member") {
        weight *= 1.6;
      }

      if (
        event.requiresTags &&
        event.requiresTags.length > 0 &&
        event.requiresTags.every((tag) => storyTags.has(tag))
      ) {
        weight *= 1.75;
      }

      return {
        id: event.id,
        weight: Math.max(0.1, Math.round(weight * 100) / 100),
      };
    });
}

const OpeningFlow = lazy(() =>
  import("../features/opening/OpeningFlow").then((module) => ({
    default: module.OpeningFlow,
  })),
);
const Workstation = lazy(() => import("../features/workstation/Workstation"));

function LoadingView({ label }: { label: string }) {
  return (
    <main className="app-loading" aria-live="polite">
      <span />
      <strong>{label}</strong>
      <p>正在整理排练清单和本月消息。</p>
    </main>
  );
}

export function App() {
  const game = useGameStore((state) => state.game);
  const hydrated = useGameStore((state) => state.hydrated);
  const loadSavedGame = useGameStore((state) => state.loadSavedGame);
  const startNewGame = useGameStore((state) => state.startNewGame);
  const prepareEvent = useGameStore((state) => state.prepareEvent);
  const lastError = useGameStore((state) => state.lastError);
  const clearSavedGame = useGameStore((state) => state.clearSavedGame);
  const clearCurrentGame = useGameStore((state) => state.clearCurrentGame);
  const exportSave = useGameStore((state) => state.exportSave);
  const importSave = useGameStore((state) => state.importSave);
  const [view, setView] = useState<AppView>("home");
  const [rulesOpen, setRulesOpen] = useState(false);

  useEffect(() => {
    if (!hydrated) {
      loadSavedGame();
    }
  }, [hydrated, loadSavedGame]);

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }
    const activeGenre =
      view === "workstation" ? game?.band.genre ?? null : null;
    if (activeGenre) {
      document.documentElement.dataset.genre = activeGenre;
    } else {
      delete document.documentElement.dataset.genre;
    }
    return () => {
      delete document.documentElement.dataset.genre;
    };
  }, [game?.band.genre, view]);

  useEffect(() => {
    if (view !== "workstation" || !game || game.month.eventPrepared) {
      return;
    }

    prepareEvent(buildWeightedEventCandidates(game));
  }, [
    game,
    game?.activeAlbum,
    game?.band.genre,
    game?.calendar.completedMonths,
    game?.month.eventPrepared,
    prepareEvent,
    view,
  ]);

  if (view === "opening") {
    return (
      <Suspense fallback={<LoadingView label="正在准备组队资料" />}>
        <OpeningFlow
          onCancel={() => setView("home")}
          onComplete={(input) => {
            startNewGame(input);
            setView("workstation");
          }}
        />
        <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
      </Suspense>
    );
  }

  if (view === "workstation" && game) {
    return (
      <Suspense fallback={<LoadingView label="正在打开后台工作站" />}>
        <Workstation
          onOpenRules={() => setRulesOpen(true)}
          onReturnHome={() => setView("home")}
        />
        <MonthEventDialog game={game} />
        <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
      </Suspense>
    );
  }

  return (
    <>
      <HomeScreen
        hasSave={Boolean(game)}
        isReady={hydrated}
        onContinue={() => {
          if (game) {
            setView("workstation");
          }
        }}
        onNewGame={() => {
          setView("opening");
        }}
        onOpenRules={() => setRulesOpen(true)}
        loadError={lastError}
        onExportSave={exportSave}
        onImportSave={(text) => {
          const result = importSave(text);
          if (result.ok) setView("workstation");
          return result;
        }}
        onClearSave={() => {
          const result = clearSavedGame();
          if (result.ok) clearCurrentGame();
          return result;
        }}
      />
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
}
