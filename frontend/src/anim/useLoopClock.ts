import { useEffect, useState } from "react";

/**
 * Milliseconds into a loop of `loopMs`, advanced by requestAnimationFrame while
 * `running`. Lives inside the map code, so only the map re-renders each frame.
 */
export function useLoopClock(running: boolean, loopMs: number): number {
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number): void => {
      const dt = now - last;
      last = now;
      setTime((t) => (t + dt) % loopMs);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, loopMs]);
  return time;
}
