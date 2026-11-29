import { useRef, useState } from "react";
import type { ReactNode } from "react";

export interface CardSwitcherProps {
  cards: ReactNode[];
  /** One accessible name per card, for its dot. */
  labels: string[];
  reducedMotion: boolean;
}

/** The Goal and Lifetime cards side by side: they slide with the finger and snap (docs/DESIGN.md §6.1). */
export default function CardSwitcher({ cards, labels, reducedMotion }: CardSwitcherProps) {
  const row = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const go = (i: number): void => {
    const el = row.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: reducedMotion ? "auto" : "smooth" });
  };
  return (
    <div className="card-switcher">
      <div
        className="card-switcher__row"
        ref={row}
        tabIndex={0}
        aria-label={labels.join(" and ")}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); go(Math.min(cards.length - 1, index + 1)); }
          if (e.key === "ArrowLeft") { e.preventDefault(); go(Math.max(0, index - 1)); }
        }}
      >
        {cards.map((card, i) => (
          <div key={labels[i]} className="card-switcher__slide" aria-hidden={i !== index || undefined}>
            {card}
          </div>
        ))}
      </div>
      <div className="card-switcher__dots">
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            className="card-switcher__dot"
            aria-label={label}
            aria-current={i === index || undefined}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </div>
  );
}
