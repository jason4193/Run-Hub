import { useEffect, useState } from "react";

export interface Viewport {
  height: number;
  safeTop: number;
  safeBottom: number;
}

/** Reads the iOS safe areas by measuring a hidden element padded with env(). */
function measure(): Viewport {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;" +
    "padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const v = {
    height: window.innerHeight,
    safeTop: parseFloat(cs.paddingTop) || 0,
    safeBottom: parseFloat(cs.paddingBottom) || 0,
  };
  probe.remove();
  return v;
}

export function useViewport(): Viewport {
  const [viewport, setViewport] = useState<Viewport>(measure);
  useEffect(() => {
    const onResize = (): void => setViewport(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return viewport;
}
