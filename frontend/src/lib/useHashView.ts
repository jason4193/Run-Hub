import { useCallback, useEffect, useSyncExternalStore } from "react";
import { parseHash, viewHash, type View } from "./route";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  // Back and Forward over entries made by pushState below.
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

const getHash = (): string => window.location.hash;

/**
 * Follows a plain click on a `#…` link with pushState instead of letting the browser
 * navigate. A Home Screen web app on iPhone shows a loading bar for a navigation, even
 * one that only changes the hash; pushState is not a navigation. The link stays a real
 * link, so a modified click, VoiceOver and "open in new tab" behave as before.
 */
function onHashLinkClick(e: MouseEvent): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target instanceof Element ? e.target.closest("a") : null;
  const href = link?.getAttribute("href");
  if (!href || !href.startsWith("#") || link?.target) return;
  e.preventDefault();
  if (href === window.location.hash) return;
  window.history.pushState(window.history.state, "", href);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/** The current view from the hash. `replace` swaps it without a new history entry. */
export function useHashView(): { view: View; hash: string; replace: (v: View) => void } {
  const raw = useSyncExternalStore(subscribe, getHash, () => "");
  const view = parseHash(raw);
  useEffect(() => {
    document.addEventListener("click", onHashLinkClick);
    return () => document.removeEventListener("click", onHashLinkClick);
  }, []);
  const replace = useCallback((v: View) => {
    window.history.replaceState(window.history.state, "", viewHash(v));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }, []);
  return { view, hash: viewHash(view), replace };
}
