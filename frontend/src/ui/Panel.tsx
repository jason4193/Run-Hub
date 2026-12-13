import { useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { Stop, StopPositions } from "../lib/sheet";
import Sheet from "./Sheet";
import Wordmark from "./Wordmark";

export interface PanelProps {
  wide: boolean;
  /** The Map tab hides the Panel; it stays mounted so its scroll position survives. */
  hidden: boolean;
  stop: Stop;
  positions: StopPositions;
  viewportHeight: number;
  onStopChange: (stop: Stop) => void;
  reducedMotion: boolean;
  /** Which view's scroll position to keep: a tab name, or "run-<id>". */
  scrollKey: string;
  /** False for One run, which always opens at the top. */
  restoreScroll: boolean;
  /** Bumped when the current tab is tapped again: scroll to the top. */
  scrollTopSignal: number;
  children: ReactNode;
}

/** The views over the map (docs/DESIGN.md §2): a sheet below 700 px, a card from 700 px. */
export default function Panel(p: PanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const saved = useRef(new Map<string, number>());
  const keyRef = useRef(p.scrollKey);

  // Only a sheet at full scrolls, so below full a view always shows from its top.
  const scrolls = p.wide || p.stop === "full";

  useLayoutEffect(() => {
    keyRef.current = p.scrollKey;
    const el = scrollRef.current;
    if (el) el.scrollTop = p.restoreScroll && scrolls ? (saved.current.get(p.scrollKey) ?? 0) : 0;
  }, [p.scrollKey]);

  // Leaving full, the sheet goes back to the top of its view, so the middle stop shows what it was made to show.
  useEffect(() => {
    if (scrolls) return;
    const el = scrollRef.current;
    if (el && el.scrollTop > 0) el.scrollTo({ top: 0, behavior: p.reducedMotion ? "auto" : "smooth" });
  }, [scrolls]);

  useEffect(() => {
    if (p.scrollTopSignal === 0) return;
    scrollRef.current?.scrollTo({ top: 0, behavior: p.reducedMotion ? "auto" : "smooth" });
  }, [p.scrollTopSignal]);

  const body = (
    <div
      className="panel__scroll"
      ref={scrollRef}
      onScroll={(e) => saved.current.set(keyRef.current, e.currentTarget.scrollTop)}
    >
      {p.children}
    </div>
  );

  if (p.wide) {
    return (
      <aside className="panel panel--wide" data-hidden={p.hidden} aria-hidden={p.hidden || undefined}>
        <header className="panel__header">
          <Wordmark />
        </header>
        {body}
      </aside>
    );
  }

  return (
    <Sheet
      stop={p.stop}
      positions={p.positions}
      viewportHeight={p.viewportHeight}
      onStopChange={p.onStopChange}
      reducedMotion={p.reducedMotion}
      hidden={p.hidden}
      header={<Wordmark />}
    >
      {body}
    </Sheet>
  );
}
