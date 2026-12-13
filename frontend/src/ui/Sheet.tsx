import { useLayoutEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { settleStop, type Stop, type StopPositions } from "../lib/sheet";

export interface SheetProps {
  stop: Stop;
  positions: StopPositions;
  viewportHeight: number;
  onStopChange: (stop: Stop) => void;
  reducedMotion: boolean;
  hidden: boolean;
  header: ReactNode;
  children: ReactNode;
}

const NEXT: Record<Stop, Stop> = { low: "middle", middle: "full", full: "low" };
const LABEL: Record<Stop, string> = { low: "low", middle: "middle", full: "full" };
const DRAG_SLOP_PX = 4;
const VELOCITY_WINDOW_MS = 100;
const EASE = "320ms cubic-bezier(0.2, 0.8, 0.2, 1)";
const SETTLE = `transform ${EASE}, --sheet-solid ${EASE}, --sheet-grab ${EASE}`;
/** A click this soon after a pointer tap or drag is that pointer's own click. */
const POINTER_CLICK_MS = 500;

interface Drag {
  pointerId: number;
  startY: number;
  startTop: number;
  moved: boolean;
  /** Pointer captured by the sheet: at once from the header, after the slop from content. */
  captured: boolean;
  /** Pressed on the grab handle, so a tap steps the stop. */
  onGrab: boolean;
  samples: { t: number; y: number }[];
}

/**
 * The phone Panel: a bottom sheet with three stops (docs/DESIGN.md §2.1). It is
 * dragged anywhere below full and by its header at full, follows the finger with
 * transform only, and settles on release. The transform is set by hand, never through React's style prop, so a
 * drag never re-renders anything.
 */
export default function Sheet({
  stop, positions, viewportHeight, onStopChange, reducedMotion, hidden, header, children,
}: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const pointerHandledAt = useRef(-Infinity);
  const placed = useRef(false);
  const top = positions[stop];

  /**
   * Moves the sheet's top to `y` (also given to the CSS as --sheet-y). Toward full its fade turns solid; the grab handle
   * shows at low and full and fades out toward middle, where the sheet has no edge.
   */
  const move = (el: HTMLDivElement, y: number): void => {
    const { full, middle, low } = positions;
    const ratio = (n: number, d: number): number => (d > 0 ? Math.min(1, Math.max(0, n / d)) : 1);
    const solid = ratio(middle - y, middle - full);
    el.style.transform = `translateY(${y}px)`;
    el.toggleAttribute("data-folded", y >= low);
    el.style.setProperty("--sheet-solid", String(solid));
    el.style.setProperty("--sheet-y", `${y}px`);
    el.style.setProperty("--sheet-grab", String(y <= middle ? solid : ratio(y - middle, low - middle)));
  };

  const place = (y: number, animate: boolean): void => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = animate && !reducedMotion ? SETTLE : "none";
    move(el, y);
    // The content is always sized for full, the only stop where it scrolls. Sized for
    // the current stop, it ran short of the sheet while a drag or settle moved it up.
    el.style.setProperty("--sheet-full-visible", `${viewportHeight - positions.full}px`);
  };

  useLayoutEffect(() => {
    place(top, placed.current);
    placed.current = true;
  }, [top, viewportHeight]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (e.button !== 0) return;
    const target = e.target instanceof Element ? e.target : null;
    const inHeader = target?.closest(".sheet__header") != null;
    // At full the content scrolls, so only the header drags.
    if (!inHeader && stop === "full") return;
    // The header is captured at once, so a fast drag off its 72 px keeps the sheet.
    // Under capture the click goes to the sheet, not the handle, so a tap on the
    // handle is handled on pointerup. Content is captured only once it drags, so
    // a tap on a link still clicks it.
    if (inHeader) e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointerId: e.pointerId, startY: e.clientY, startTop: top, moved: false, captured: inHeader,
      onGrab: target?.closest(".sheet__grab") != null,
      samples: [{ t: e.timeStamp, y: top }],
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const d = drag.current;
    const el = ref.current;
    if (!d || !el || d.pointerId !== e.pointerId) return;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.abs(dy) < DRAG_SLOP_PX) return;
    d.moved = true;
    if (!d.captured) {
      e.currentTarget.setPointerCapture(e.pointerId);
      d.captured = true;
    }
    const y = Math.min(positions.low, Math.max(positions.full, d.startTop + dy));
    el.style.transition = "none";
    move(el, y);
    d.samples.push({ t: e.timeStamp, y });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > VELOCITY_WINDOW_MS) {
      d.samples.shift();
    }
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) {
      if (d.onGrab && e.type === "pointerup") {
        pointerHandledAt.current = performance.now();
        onStopChange(NEXT[stop]);
      }
      return;
    }
    pointerHandledAt.current = performance.now();
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const dt = last.t - first.t;
    const velocity = dt > 0 ? (last.y - first.y) / dt : 0;
    const next = settleStop(positions, last.y, velocity);
    place(positions[next], true);
    onStopChange(next);
  };

  return (
    <div
      className="panel sheet"
      ref={ref}
      data-hidden={hidden}
      data-stop={stop}
      aria-hidden={hidden || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <div className="panel__header sheet__header">
        <button
          type="button"
          className="sheet__grab"
          aria-label={`Sheet size: ${LABEL[stop]}. Change size`}
          onClick={() => {
            // Keyboard and VoiceOver; a pointer's tap was already handled.
            if (performance.now() - pointerHandledAt.current < POINTER_CLICK_MS) return;
            onStopChange(NEXT[stop]);
          }}
        />
        {header}
      </div>
      {children}
    </div>
  );
}
