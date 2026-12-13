import { easyCount, easyRing, ring, type Ring } from "../../lib/home";
import type { WeekRow } from "../../types/training";

const RING_WORD: Record<Ring, string> = { todo: "to do", partial: "partial", done: "done" };

function Tick({ label, state }: { label: string; state: Ring }) {
  return (
    <li className="tick" data-ring={state}>
      <span className="tick__icon" aria-hidden="true">{state === "done" ? "✓" : ""}</span>
      <span>{label}</span>
      <span className="sr-only">, {RING_WORD[state]}</span>
    </li>
  );
}

/** A Week's Quality, Long and Easy rings (docs/DESIGN.md §6.1), shared by Home and the Plan tab. */
export default function WeekTicks({ week }: { week: WeekRow }) {
  const easy = easyCount(week);
  return (
    <ul className="this-week__ticks">
      {week.quality && <Tick label="Quality" state={ring(week.quality.status)} />}
      <Tick label="Long" state={ring(week.long.status)} />
      {easy && <Tick label={`Easy ${easy.done}/${easy.target}`} state={easyRing(easy)} />}
    </ul>
  );
}
