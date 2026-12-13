import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { loadActivities, loadPaceCurve, loadPlan, loadSessions, loadWeeks } from "./lib/loadSnapshot";
import { useLoaded } from "./lib/useLoaded";
import type { ActivitiesSnapshot } from "./types/snapshot";
import { HOME, parseRender, type Tab } from "./lib/route";
import { useHashView } from "./lib/useHashView";
import { useMediaQuery } from "./lib/useMediaQuery";
import { useViewport } from "./lib/useViewport";
import { stopPositions, type Stop } from "./lib/sheet";
import type { MapPadding } from "./map/MapView";
import type { MapMode } from "./map/layers";
import Panel from "./ui/Panel";
import TabBar from "./ui/TabBar";
import Skeleton from "./ui/Skeleton";
import HomeView from "./ui/views/HomeView";
import PlanView from "./ui/views/PlanView";
import RunsView from "./ui/views/RunsView";
import RunView from "./ui/views/RunView";
import "./styles/app.css";

// The map code starts loading at once, in parallel with the Snapshot, as its own
// chunk; the Panel renders first (docs/DESIGN.md §2.5).
const mapModule = import("./map/MapView");
const MapView = lazy(() => mapModule);

const WIDE_QUERY = "(min-width: 700px)";
/** 28 px inset + 400 px Panel + 28 px gap (docs/DESIGN.md §2.2). */
const PANEL_LEFT_SPACE_PX = 456;
const RENDER = parseRender(window.location.search);
const NO_PADDING: MapPadding = { top: 0, bottom: 0, left: 0, right: 0 };

/**
 * Run Hub: one map with a Panel over it (ADR 0006). Reads only the committed
 * Snapshot (ADR 0001).
 */
export default function App() {
  const [snapshot, setSnapshot] = useState<ActivitiesSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const paceCurve = useLoaded(loadPaceCurve);
  const plan = useLoaded(loadPlan);
  const weeks = useLoaded(loadWeeks);
  const sessions = useLoaded(loadSessions);
  const { view, hash, replace } = useHashView();
  const wide = useMediaQuery(WIDE_QUERY);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const viewport = useViewport();
  const [stop, setStop] = useState<Stop>("middle");
  const [scrollTopSignal, setScrollTopSignal] = useState(0);
  const lastTab = useRef<Tab>("home");
  const viewChanges = useRef(-1);

  useEffect(() => {
    loadActivities()
      .then(setSnapshot)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  // An empty or unknown hash becomes #home without a new history entry.
  useEffect(() => {
    if (window.location.hash !== hash) replace(view);
  }, [hash]);

  // A run that isn't in the Snapshot becomes #home.
  useEffect(() => {
    if (view.kind === "run" && snapshot && !snapshot.activities.some((a) => a.id === view.id)) {
      replace(HOME);
    }
  }, [hash, snapshot]);

  // One run opens at the middle stop, so its route is in view (Q6).
  useEffect(() => {
    viewChanges.current += 1;
    if (view.kind === "run") setStop("middle");
  }, [hash]);

  if (view.kind === "tab" && view.tab !== "map") lastTab.current = view.tab;

  const isMapTab = view.kind === "tab" && view.tab === "map";
  const currentTab: Tab = view.kind === "tab" ? view.tab : lastTab.current;
  const contentTab: Tab = isMapTab ? lastTab.current : currentTab;
  const positions = stopPositions(viewport.height, viewport.safeTop, viewport.safeBottom);

  const goBack = (): void => {
    if (viewChanges.current > 0) window.history.back();
    else replace({ kind: "tab", tab: lastTab.current });
  };

  const mode: MapMode = view.kind === "run" ? "single" : isMapTab ? "moving" : "still";
  const interactive = wide || isMapTab || stop === "low";
  /** A tap on the map at the middle stop folds the sheet to low, freeing the map. */
  const tapToFold = !interactive && stop === "middle";
  const padding: MapPadding = isMapTab
    ? NO_PADDING
    : wide
      ? { ...NO_PADDING, left: PANEL_LEFT_SPACE_PX }
      : { ...NO_PADDING, bottom: viewport.height - positions.middle };

  const run =
    view.kind === "run" && snapshot
      ? (snapshot.activities.find((a) => a.id === view.id) ?? null)
      : null;

  let content;
  if (view.kind === "tab" && contentTab === "home") {
    content = (
      <HomeView
        activities={{ data: snapshot, error }}
        paceCurve={paceCurve}
        plan={plan}
        weeks={weeks}
        sessions={sessions}
        reducedMotion={reducedMotion}
      />
    );
  } else if (error) {
    content = (
      <p className="panel-error">The runs could not be loaded. Try reloading the page. ({error})</p>
    );
  } else if (!snapshot) {
    content = <Skeleton shape={view.kind === "tab" && view.tab === "runs" ? "list" : "cards"} />;
  } else if (view.kind === "run") {
    content = run ? <RunView activity={run} onBack={goBack} /> : null;
  } else if (contentTab === "plan") {
    content = (
      <PlanView
        plan={plan}
        weeks={weeks}
        sessions={sessions}
        activities={snapshot.activities}
        stop={stop}
        wide={wide}
        reducedMotion={reducedMotion}
      />
    );
  } else if (contentTab === "runs") {
    content = <RunsView activities={snapshot.activities} />;
  } else {
    content = null;
  }

  return (
    <div className="app">
      <div
        className="map-layer"
        data-interactive={interactive}
        data-tap-to-fold={tapToFold || undefined}
        onClick={tapToFold ? () => setStop("low") : undefined}
      >
        {snapshot && (
          <Suspense fallback={null}>
            <MapView
              key={RENDER}
              activities={snapshot.activities}
              mode={mode}
              selectedId={view.kind === "run" ? view.id : null}
              interactive={interactive}
              padding={padding}
              render={RENDER}
              reducedMotion={reducedMotion}
            />
          </Suspense>
        )}
      </div>

      <Panel
        wide={wide}
        hidden={isMapTab}
        stop={stop}
        positions={positions}
        viewportHeight={viewport.height}
        onStopChange={setStop}
        reducedMotion={reducedMotion}
        scrollKey={view.kind === "run" ? `run-${view.id}` : contentTab}
        restoreScroll={view.kind !== "run"}
        scrollTopSignal={scrollTopSignal}
      >
        {content}
      </Panel>

      <TabBar current={currentTab} onReselect={() => setScrollTopSignal((n) => n + 1)} />
    </div>
  );
}
