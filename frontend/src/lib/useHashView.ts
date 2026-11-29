import { useCallback, useSyncExternalStore } from "react";
import { parseHash, viewHash, type View } from "./route";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const getHash = (): string => window.location.hash;

/** The current view from the hash. `replace` swaps it without a new history entry. */
export function useHashView(): { view: View; hash: string; replace: (v: View) => void } {
  const raw = useSyncExternalStore(subscribe, getHash, () => "");
  const view = parseHash(raw);
  const replace = useCallback((v: View) => {
    window.history.replaceState(window.history.state, "", viewHash(v));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }, []);
  return { view, hash: viewHash(view), replace };
}
