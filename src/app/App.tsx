import { lazy, Suspense, useEffect, useState } from "react";
import { EVENTS, GENRES, getMusicEraForMonth } from "../data";
import type { EventContent } from "../data/types";
import {
  selectBandAttributes,
  type GameState,
  type MusicEraId,
  type WeightedEventCandidate,
} from "../domain";
import { useGameStore } from "../store";
import { HomeScreen } from "./HomeScreen";
import { MonthEventDialog } from "./MonthEventDialog";
import { RulesDialog } from "./RulesDialog";
import "./app.css";

type AppView = "home" | "opening" | "workstation";

const ERA_EVENT_ID_PREFIX: Readonly<Record<MusicEraId, string>> = {
  indieLivehouse: "era1-",
  shortVideoBoom: "era2-",
  festivalRevival: "era3-",
  aiAndLegacy: "era4-",
};

export function buildWeightedEventCandidates(
  game: GameState,
  eventCatalog: readonly EventContent[] = EVENTS,
): WeightedEventCandidate[] {
  const currentMonth = game.calendar.completedMonths + 1;
  const currentEra = getMusicEraForMonth(currentMonth);
  const currentEraPrefix = ERA_EVENT_ID_PREFIX[currentEra.id];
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
  const releasedWorksCount = game.releasedWorks.length;
  const releasedAlbumsCount = game.releasedWorks.filter(
    (work) => work.kind === "album",
  ).length;
  const hasMemberTension =
    game.belongingCrises.length > 0 ||
    game.band.conflictPenalty > 0 ||
    game.members.some(
      (member) => member.mood === "strained" || member.mood === "burnt",
    );
  const hasFinancialStrain =
    game.financialCrisis.active || game.band.funds < 0;
  const hasLowEnergy = game.band.energy < 35;
  const hasHighReputation = game.band.reputation >= 55;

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
        event.minReleasedWorks !== undefined &&
        releasedWorksCount < event.minReleasedWorks
      ) {
        return false;
      }
      if (
        event.minReleasedAlbums !== undefined &&
        releasedAlbumsCount < event.minReleasedAlbums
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
      if (
        (event.requiresActiveWork || event.requiresActiveAlbum) &&
        !game.activeWork
      ) {
        return false;
      }
      return true;
    })
    .map((event) => {
      let weight = event.weight ?? 1;

      if (event.pool === "industry" || event.pool === "publicOpinion") {
        weight *= commercialMultiplier;
      }

      if (event.id.startsWith(currentEraPrefix)) {
        weight *= 1.85;
      } else if (
        event.minMonth !== undefined &&
        getMusicEraForMonth(event.minMonth).id === currentEra.id
      ) {
        weight *= currentEra.order >= 3 ? 1.7 : 1.35;
      } else if (
        event.maxMonth !== undefined &&
        getMusicEraForMonth(event.maxMonth).id === currentEra.id
      ) {
        weight *= 1.25;
      }

      if (
        game.activeWork &&
        (event.pool === "album" ||
          event.requiresActiveWork ||
          event.requiresActiveAlbum)
      ) {
        weight *= 1.5;
      }

      if (
        hasHighReputation &&
        (event.pool === "industry" ||
          event.pool === "publicOpinion" ||
          event.pool === "performance")
      ) {
        weight *= 1.15;
      }

      if (
        hasFinancialStrain &&
        (event.pool === "life" || event.pool === "industry")
      ) {
        weight *= 1.45;
      }

      if (hasLowEnergy && (event.pool === "life" || event.pool === "member")) {
        weight *= 1.35;
      }

      if (hasMemberTension && event.pool === "member") {
        weight *= 1.55;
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
      view === "workstation" ? (game?.band.genre ?? null) : null;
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
    game?.activeWork,
    game?.band.currentEraId,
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
