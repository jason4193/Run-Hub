// Hash links for the views (docs/DESIGN.md §2.3). No router library.

export const TABS = ["home", "plan", "runs", "map"] as const;
export type Tab = (typeof TABS)[number];

export type View = { kind: "tab"; tab: Tab } | { kind: "run"; id: string };

export const HOME: View = { kind: "tab", tab: "home" };

/** `#plan` → the Plan tab, `#run-<id>` → One run; anything else → Home. */
export function parseHash(hash: string): View {
  const h = hash.startsWith("#") ? hash.slice(1) : hash;
  if ((TABS as readonly string[]).includes(h)) return { kind: "tab", tab: h as Tab };
  if (h.startsWith("run-") && h.length > "run-".length) {
    return { kind: "run", id: h.slice("run-".length) };
  }
  return HOME;
}

export function viewHash(view: View): string {
  return view.kind === "tab" ? `#${view.tab}` : `#run-${view.id}`;
}

/**
 * How the trails are drawn. Overlaid: deck.gl on its own canvas, so moving trails
 * don't redraw the basemap. `?render=interleaved` is for measuring only (#37).
 */
export type RenderMode = "interleaved" | "overlaid";

export function parseRender(search: string): RenderMode {
  return new URLSearchParams(search).get("render") === "interleaved" ? "interleaved" : "overlaid";
}
