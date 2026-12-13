# Run Hub

A personal, frontend-only website that displays my running logs in a minimal,
personalised style. Data comes from [intervals.icu](https://intervals.icu); the
site itself ships as static files.

> **Status:** scaffolded and runnable locally. The data layer (fetch script,
> Snapshot schema, loader) and the deploy workflow are in place; the visual
> frontend (Hero, heatmap, popover) is next — see [`docs/DESIGN.md`](./docs/DESIGN.md).

## What it shows

- **Hero** — a full-page intro describing the site.
- **Route Heatmap** — revealed on scroll; an aggregate of every run's GPS path,
  pannable/zoomable, minimal and custom-styled (no 3D terrain). Full experience
  on desktop; responsive/mobile-first elsewhere.
- **Best-efforts popover** — a side panel of all-time best pace over standard
  distances (400 m → half-marathon), each showing the run that set it.

## How it works

The browser **never calls intervals.icu directly.** A build-time fetch script
authenticates with my API key and writes a static **Snapshot** (`data/*.json`)
that the React app reads. This sidesteps CORS, keeps the (full-access) API key
out of the bundle, and flattens the heatmap's per-activity fetch into one
pre-built file. See [ADR 0001](./docs/adr/0001-prefetch-snapshot-over-live-api.md).

```
intervals.icu API ──(API key, build env only)──> scripts/fetch-snapshot.ts
                                                          │
                                          writes + commits Snapshot
                                                          ▼
                                                   data/*.json (in repo)
                                                          │
                                              Vite build copies to dist/data/
                                                          ▼
   Browser ──(fetch static JSON, no auth)──> React app  (GitHub Pages / Cloudflare)
```

**Snapshot rebuild strategy — *list-full, map-incremental*:** every rebuild
fetches the full activity list (one slim request, so backfilled past-dated runs
are caught), diffs by activity `id`, and pays the per-activity `/map` cost only
for runs not already stored. The Snapshot is committed back to the repo as the
versioned store of record.

The same list call also carries each run's heart rate, HR zones, RPE, feel,
name and description, so `data/run-details.json` refreshes those on every
rebuild at no extra cost — a note or RPE added days later is picked up. Its
detected intervals come from `/activity/{id}/intervals`, fetched only for a run
that is new, whose intervals.icu `analyzed` time has moved since it was stored,
or that is under 14 days old. Keys keep intervals.icu's own field names.

## Tech stack

| Concern | Choice |
|---|---|
| Frontend | TypeScript 7 · React 19 · Vite 8 |
| Fetch script | Node 24 + TypeScript (`tsx`), native `fetch`; `yaml` + `zod` to read the Plan |
| Package manager | **pnpm only** (version pinned in `devEngines`; npm is blocked) |
| Data source | intervals.icu API (HTTP Basic, API key) |
| Hosting (v1) | GitHub Pages — cron, manual and source-push rebuilds via GitHub Actions |
| Hosting (target) | Cloudflare Pages + Workers |
| Heatmap lib | TBD in `docs/DESIGN.md` (MapLibre GL JS or Leaflet) |

No Next.js / SSR — the site is static, personal, and not SEO-targeted, so a
lightweight SPA on a free static host is the right fit.

## Data freshness & auto-update

intervals.icu has **no webhook in the personal API**, and a static site can't
receive one anyway. v1 refreshes via a daily GitHub Actions cron (21:00 Sydney,
after both morning and evening runs), a manual "just finished a run" trigger, and any push to
`main` that touches `training/`, `frontend/`, `scripts/`, the root
`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` or the workflow
(Snapshot-only `data/` commits never trigger a rebuild). The planned **Option B** (final target) adds a
small Cloudflare Worker that catches an intervals.icu app webhook and triggers a
rebuild — the fetch script is already designed to stay relay-ready.

## Repository layout

```
.github/workflows/build.yml   GitHub Actions: rebuild Snapshot + deploy to Pages
docs/
  CONTEXT.md      glossary + resolved decisions
  adr/            architecture decision records
  DESIGN.md       frontend/visual design (next)
scripts/
  fetch-snapshot.ts   Snapshot builder (the data layer)
  derive.ts           builds the Outputs in data/training/ from run-details.json and training/*.yaml (offline, no clock)
  local-test.sh       one-shot local end-to-end check
  lib/plan.ts         reads and checks training/plan.yaml (format only, never values)
  lib/plan-view.ts    what the Plan implies: week dates, session ids, phase, session text, lap times
  lib/fixtures/       frozen Plan, notes and pace curve for the logic tests; updated for a schema change, never for a Change Brief
training/         Inputs: settings agreed with the Coach, hand-edited only via a Change Brief
  plan.yaml         the Plan: goals, phases, weekly targets, checkpoints, standing rules
  notes.yaml        Notes: optional additions to one run's log
data/             committed Snapshot JSON (store of record)
  activities.json   GPS paths per run (heatmap only)
  pace-curve.json   best efforts
  run-details.json  Run Details: HR, effort, notes and intervals per run, no GPS
  training/         Outputs, regenerated by derive, never edited by hand
    sessions.json     one row per run, matched to its Week's sessions
    weeks.json        one row per Week: targets against actuals, statuses, flags
    status.json       the Coach's entry point (one line, under 10 KB)
    plan.json         the Plan as loaded, for the page
frontend/         Vite + React frontend workspace
  public/         Vite static root (build copies data/ → public/data/)
  src/
    types/snapshot.ts   shared Snapshot contract
    lib/loadSnapshot.ts host-agnostic data loader
    App.tsx, main.tsx   React shell
  index.html      Vite entry point
  vite.config.ts  Vite config (base path: /Run-Hub/ on Pages, override with BASE_PATH)
  tsconfig.json   Vite/React TypeScript config
  package.json    Frontend dependencies and scripts
package.json      Root workspace configuration (orchestrates commands)
intervals.icu.openapi-spec.json   vendored API spec
```

## Getting started

```bash
cp .env.example .env     # add INTERVALS_API_KEY (+ INTERVALS_ATHLETE_ID; 0 = self)
pnpm install
pnpm run fetch           # build data/*.json from the live API
pnpm run derive          # rebuild data/training/ offline; Today = the Sydney date of run-details.json's generatedAt
pnpm --filter scripts exec tsx derive.ts --today 2026-10-28   # derive as that Sydney date; later runs are left out
pnpm run dev             # Vite dev server, reads the static Snapshot
```

### Test locally before pushing

`pnpm run local-test` runs the full pipeline end-to-end — fetch the live
Snapshot → typecheck → production build → serve it — so you can verify
everything works before anything reaches GitHub:

```bash
pnpm run local-test             # fetch + build + preview the production bundle
pnpm run local-test --no-fetch  # reuse existing data/*.json (no API call)
```

It installs dependencies if needed and fails fast with a clear message if `.env`
is missing. Open the printed preview URL; Ctrl+C to stop.

### Scripts

| Script | Does |
|---|---|
| `pnpm run dev` | Vite dev server (reads `data/*.json`) |
| `pnpm run fetch` | Build the Snapshot from the live API into `data/*.json` |
| `pnpm run build` | Typecheck + production build into `dist/` |
| `pnpm run preview` | Serve the production `dist/` build |
| `pnpm run local-test` | Full local pipeline: fetch → build → preview |
| `pnpm run typecheck` | Type-check only |

Always write `pnpm run <script>`. `pnpm fetch` is a built-in pnpm command
(it pre-downloads packages) and would silently skip the Sync. Any `npm`
command in this repo fails immediately with `EBADDEVENGINES`, before it
downloads anything.

## Deploying

Pushing to GitHub is **not** required to develop locally. When ready: create the
repo, add `INTERVALS_API_KEY` and `INTERVALS_ATHLETE_ID` as Actions secrets, and
enable Pages (source: GitHub Actions). The workflow then rebuilds the Snapshot on
the daily cron, a manual run or a source push, commits it back with the
built-in `GITHUB_TOKEN` (no personal access token needed) when a run changed or
as the once-a-day heartbeat, and deploys. The deploy is its own job, so if only
the deploy fails, "Re-run failed jobs" deploys the same build without syncing
again. Update
`frontend/vite.config.ts` `base` (or `BASE_PATH`) to match the repo name.

## Documentation

- [`docs/CONTEXT.md`](./docs/CONTEXT.md) — glossary and resolved decisions.
- [`docs/adr/`](./docs/adr/) — architecture decision records.
