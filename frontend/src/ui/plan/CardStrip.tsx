import { useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import type { PlanCard } from "../../lib/plan";

/** A scroll that has stopped this long is a settle, so the centre card is read then. */
const SETTLE_MS = 120;

/** The index of the card whose centre is nearest the strip's centre. */
function nearest(row: HTMLDivElement): number {
  const r = row.getBoundingClientRect();
  const mid = r.left + r.width / 2;
  let best = 0;
  let bestGap = Infinity;
  Array.from(row.children).forEach((child, i) => {
    const b = child.getBoundingClientRect();
    const gap = Math.abs(b.left + b.width / 2 - mid);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  });
  return best;
}

/** The scrollLeft that puts card `i` in the middle of the strip. */
function scrollLeftFor(row: HTMLDivElement, i: number): number {
  const r = row.getBoundingClientRect();
  const b = row.children[i].getBoundingClientRect();
  return row.scrollLeft + (b.left + b.width / 2) - (r.left + r.width / 2);
}

/** The big number's colour: km blue and pace teal once run, light grey while planned, red when missed, volt for Osaka. */
function bigTone(card: PlanCard): string {
  if (card.kind === "race") return "volt";
  if (card.state === "missed") return "missed";
  if (card.state !== "run") return "plain";
  return card.big?.unit === "km" ? "dist" : "pace";
}

function CardView({ card }: { card: PlanCard }) {
  const body = (
    <>
      <p className="plan-card__title">
        <span className="plan-card__swatch" data-kind={card.kind} data-state={card.state} aria-hidden="true" />
        <span className="plan-card__ellipsis">{card.title}</span>
      </p>
      <p className="plan-card__ellipsis plan-card__when">{card.when}</p>
      {card.big && (
        <p className="plan-card__big" data-tone={bigTone(card)}>
          <span className="plan-card__value">{card.big.value}</span>
          <span className="plan-card__unit"> {card.big.unit}</span>
        </p>
      )}
      {card.stats.length > 0 && (
        <p className="plan-card__stats">
          {card.stats.map((s, i) => <span key={i} data-tone={s.tone}>{s.text}</span>)}
        </p>
      )}
      <p className="plan-card__footer">
        <span className="plan-card__ellipsis">{card.footer}</span>
        {card.chip && <span className="plan-card__chip">{card.chip}</span>}
      </p>
    </>
  );
  if (card.runId !== null) {
    return <a className="plan-card" data-kind={card.kind} data-state={card.state} href={`#run-${card.runId}`}>{body}</a>;
  }
  return <div className="plan-card" data-kind={card.kind} data-state={card.state}>{body}</div>;
}

export interface CardStripProps {
  cards: PlanCard[];
  index: number;
  reducedMotion: boolean;
  onCentre(index: number): void;
}

/** The Plan's cards in one strip that swipes sideways and snaps to the centre card (docs/DESIGN.md §6.2). */
export default function CardStrip({ cards, index, reducedMotion, onCentre }: CardStripProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  // Set while this strip scrolls itself to `index`, so that scroll is not read back as a swipe.
  const programmatic = useRef(false);
  const mounted = useRef(false);

  // Scrolls to `index` unless the strip is already centred on it. The first placement is instant.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const instant = !mounted.current || reducedMotion;
    mounted.current = true;
    if (nearest(row) === index) return;
    const left = scrollLeftFor(row, index);
    if (Math.abs(left - row.scrollLeft) < 1) return;
    programmatic.current = true;
    row.scrollTo({ left, behavior: instant ? "auto" : "smooth" });
  }, [index]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onScroll = (): void => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const row = rowRef.current;
      if (!row) return;
      if (programmatic.current) {
        programmatic.current = false;
        return;
      }
      onCentre(nearest(row));
    }, SETTLE_MS);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    onCentre(e.key === "ArrowLeft" ? Math.max(0, index - 1) : Math.min(cards.length - 1, index + 1));
  };

  return (
    <div
      className="plan-strip"
      ref={rowRef}
      role="region"
      tabIndex={0}
      aria-label="Runs and sessions"
      onScroll={onScroll}
      onKeyDown={onKeyDown}
    >
      {cards.map((card) => <CardView key={card.key} card={card} />)}
    </div>
  );
}
