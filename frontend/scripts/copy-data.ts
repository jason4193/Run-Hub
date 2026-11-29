// Copies data/ into public/data/ for the site, simplifying each route on the way.
// data/ keeps every point because Coach reads it; the site needs only what can be
// seen (docs/DESIGN.md §7).
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { simplifyRoute } from "../src/lib/simplify.ts";
import type { ActivitiesSnapshot } from "../src/types/snapshot.ts";

/** Phone GPS is accurate to 3–5 m, so a 1 m drift can't be seen even at street zoom. */
const ROUTE_TOLERANCE_M = 1;

const out = new URL("../public/data/", import.meta.url);
cpSync(new URL("../../data/", import.meta.url), out, { recursive: true });

const file = new URL("activities.json", out);
const snapshot = JSON.parse(readFileSync(file, "utf8")) as ActivitiesSnapshot;
let before = 0;
let after = 0;
for (const a of snapshot.activities) {
  before += a.latlngs.length;
  a.latlngs = simplifyRoute(a.latlngs, ROUTE_TOLERANCE_M);
  after += a.latlngs.length;
}
writeFileSync(file, JSON.stringify(snapshot));
console.log(`copy-data: routes simplified to ${ROUTE_TOLERANCE_M} m, ${before} → ${after} points`);
