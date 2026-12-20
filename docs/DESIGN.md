# Run Hub: Frontend Design

The design system, layout and map model for the Run Hub frontend.

- Grilled on 29 Nov 2026 as the round 3 redesign: dark and sporty, after Apple Fitness workout screens.
- The data contract is unchanged: see `CONTEXT.md` and ADR 0001.
- Layout rationale: ADR 0006. Basemap rationale: ADR 0002.

**Mobile first:** every layout is designed for a phone first, then for iPad and desktop.

---

## 1. Concept

- **What it is:** a dark, sporty personal running site, with one map that stays for the whole visit.
- **The map:** all the Athlete's routes over Sydney.
- **The Panel:** sits over the map and holds the views (Home, Plan, Runs, One run). The Map tab hides it.
- **The look comes from three things:**
  - black surfaces
  - one saturated colour per kind of metric
  - very large numbers
- **What is not the look:** the font and motion. The type stays calm, and motion is kept for the map.

## 2. Layout

### 2.1 Phone, below 700 px
- **The map:** fills the screen behind everything.
- **The Panel:** a bottom sheet with three stops:
  - **Low:** the sheet folds behind the tab bar, with only its grab handle showing above it (about 32 px); its content hides until it opens. Tap the handle or swipe up to open it. The map is almost fully visible.
  - **Middle:** the default; the sheet's top sits high enough to show Home's whole card row and its dots above the tab bar (314 px of content under the header). It never sits lower than 45% of the screen height, and never higher than 20%, so a strip of map with Sydney always shows. On a phone shorter than about 590 px the 20% wins and the card row is cut.
  - **Compact cards on the phone:** to leave the map as much room as it can, the sheet's Goal and Lifetime cards are tighter than on desktop: a 56 px big number, 28 px stat numbers and closer spacing.
  - **Full:** the map is hidden, for long lists. The sheet stops 12 px under the safe area.
- **Sheet surface, middle to full** (like the Fitness app's workout page):
  - **At middle** the sheet has no edge. The map runs into the content through a long see-through fade (`--surface` from 0% at the top to 40% at 140 px, 62% at 360 px and 80% at the bottom), under a blur that starts at 24 px, is full from 110 px down, and is 22 px strong. The wordmark sits over the clear map. Cards are frosted (white at 9%), lines are white at 14%, and muted text is `--fg` at 75%, so the map's colour shows through and the page reads as one with the desktop glass.
  - **Dragged up**, the fade, the blur (up to 40 px) and the cards turn solid step by step with the sheet's position, and the rounded top corners and the edge line come back.
  - **At full** the sheet is solid `--surface` with `--card` cards, as before, so the numbers get the focus.
- **Grab handle:** shows at low and full, and fades out toward middle, where the header is still dragged. It stays reachable by keyboard and VoiceOver at every stop.
- **Sheet motion:**
  - At low and middle you drag it anywhere, so there is nothing to find. At full you drag it by its top strip: the grab handle and the wordmark row.
  - It follows the finger while dragged.
  - On release it settles at the nearest stop.
  - A fast flick goes to the next stop in that direction.
  - The grab handle is also a button that steps through the stops, for the keyboard and VoiceOver.
  - Content scrolls inside the sheet at full only. A tap on a link still opens it at every stop.
- **Stop across views:** the sheet keeps its stop when you change tab. The Map tab hides it and brings it back at the same stop. One run opens at the middle stop, so its route is in view.
- **The tab bar:** a floating glass capsule (blurred, see-through) above the bottom edge. It sits over the sheet. At middle the sheet's content fades out over the 36 px just above it, so nothing peeks half-hidden under the bar; toward full the fade goes, and content scrolls under it.
- **Gestures:** the map pans and zooms only when the sheet is at the low stop, and on the Map tab. At the middle stop a tap on the map folds the sheet to low, so the map is free to move. Otherwise touches on the map do nothing at middle and full, so a drag is never confused with the sheet.
- **Framing:** fixed for the middle stop, with Sydney in the clear top part. Moving the sheet never moves the camera.

### 2.2 iPad and desktop, 700 px and wider
- **The Panel:** a floating glass card on the left, about 400 px wide, inset from the edges. It shares the tab bar's glass, so the two read as a set. Its scrollbar is a thin, faint thumb with no track.
- **The tab bar:** a glass capsule floating under the Panel.
- **The map:** fills the rest of the screen. Routes are framed to the right of the Panel. The map pans and zooms beside the Panel on every tab.
- **Map tab:** the Panel hides and the tab bar stays where it was, at the bottom left.

### 2.3 Views and links
Each view has a hash link, so back, reload and shared links work.

| View | Link | Panel | Map mode (§3.4) |
| --- | --- | --- | --- |
| Home | `#home` (default) | Goal card or Lifetime card, latest run, next Quality Session, small print | still |
| Plan | `#plan` | Month calendar (one Week row at the phone's middle stop), the Week line, a strip of run and session cards, Week notes, the 4-lap Test, standing rules | still |
| Runs | `#runs` | Every run by Week, then by month before the Plan | still |
| Map | `#map` | Hidden. Place chips on top | moving |
| One run | `#run-<id>` | The run's header, Plan card, details, splits or reps, heart-rate zones | single |

- **Unknown links:** an unknown hash falls back to `#home`.
- **Leaving One run:** its back arrow returns to the tab and scroll position it was opened from.
- **Scroll memory:** each tab keeps its scroll position until reload. Tapping the tab you are on scrolls it to the top.
- **History:** each tab change and each One run adds a history entry, so back goes to the last view. A `#run-<id>` that isn't in the Snapshot becomes `#home`.

### 2.4 Wordmark
- **Placement:** a still `JASON’S RUN HUB` at the top of the Panel. It says whose site this is; the site's name stays Run Hub.
- **Style:** Anybody at 17 px, normal width (100%) and weight 800, in volt, with letter-spacing. Wider and heavier settings made the longer name look squashed.
- **Phone spacing:** about 9 px above the first card, so the wordmark reads as the card's title, not a loose label over the map.
- **No animation:** there is no moving title any more.

### 2.5 Load order
- **First:** the Panel renders.
- **Then:** the map code (deck.gl, MapLibre) loads as its own chunk, right after the Panel.
- **Why:** the countdown appears at once, and the map fades in a moment later.
- **While loading:** the Panel shows skeleton blocks in the shape of the view's cards, never a "Loading…" line.

## 3. Map model

### 3.1 Library and integration
- **Layers:** deck.gl 9.x, using `TripsLayer` (`@deck.gl/geo-layers`) for moving trails and `PathLayer` for still lines.
- **Basemap:** MapLibre GL JS via `react-map-gl/maplibre`, with the free CARTO dark style. No token, no browser secret (ADR 0002).
- **Render mode:** overlaid (`MapboxOverlay`, `interleaved: false`): deck.gl draws on its own canvas over the map. The map owns the camera.
  - Why not interleaved: interleaved redraws the whole basemap (roads, water, buildings, labels) on every frame the trails move, which warmed a phone in testing. Its shared depth buffer also made the trails glitter against the ground.
  - The cost: trails draw over the place names, and 3D buildings no longer hide the trails behind them.
- **Measuring switch:** `?render=interleaved` in the link draws deck.gl between the map's layers instead. It exists so #37 can measure the two on a phone; it is not a visitor setting.

### 3.2 Basemap styling
- **Base:** CARTO `dark-matter`, recoloured into a coloured night map: light neutral slate land `#4E535E`, soft green parks `#4A6855`, soft blue water `#5068A0`, and roads kept quieter than the trails (major `#8A90A3`). CARTO's labels and rail lines, made for a black map, are recoloured light with a slate halo. The trail is the strongest thing on the map. A near-black base made every bright trail look like neon; on a coloured base a solid trail reads calmly (`map/basemapStyle.ts`).
- **3D buildings:** from the style's OpenMapTiles `building` source, as a modest, slate `#5A606C`, low-opacity `fill-extrusion`. No terrain.
- **Labels:** in overlaid mode the trails draw over everything, place names included (§3.1). Interleaved would put them under the names.

### 3.3 Trails (the Route Heatmap)
- **Data:** one layer fed by every Activity's `latlngs`.
- **Moving trails:** each route is a comet that sweeps its full path once per loop, with a short fading tail.
  - **Phase:** each route gets a deterministic offset (a hash of its `id`), so comets don't move in step.
  - **Seamless loop:** each route is emitted as two copies, this loop and the previous one, so a comet wraps across the loop boundary without a gap.
  - **Timing:** per-vertex timestamps are spread across `movingTime` by distance, until real `time[]` arrives (§3.6).
- **Colour and blending:**
  - Every route is drawn in `--route` with normal blending, painted over the map like ink. A route run once is a see-through line; a route run often turns solid. That build-up is the heatmap; there is no separate raster, and overlaps never turn white.
  - Still lines use the same colour and blending, so the look holds without motion. They draw thin (4 m, 1.5 to 3.5 px) as two layers: a base at about 38% that does not stack, so every street run at least once gets the same strength, and a build-up at 20% that does. A street run once is 50%, twice 60%, 4 times 74%, 8 times 90%. Tuned by eye on a phone.

### 3.4 Map modes
The view sets the mode.

| Mode | When | What draws | Animation loop |
| --- | --- | --- | --- |
| `still` | Home, Plan, Runs | Every route as a static line | none |
| `moving` | Map tab | Every route as a comet (§3.3) | running |
| `single` | One run | That route in amber as one comet looping every 8 s, with start and end dots; every other route a flat coral at about 20% that does not stack | running |

- **Pointing at a row in Runs** (700 px and wider) lights that run's route while the map is `still`.
- **Reduced motion:** `prefers-reduced-motion` turns `moving` and `single` into `still`. In One run the route stays lit, with its dots.
- **Only the map redraws:** the animation clock lives inside the map code, so the Panel never re-renders on an animation frame.
- **Long visits:** keeping the trails smooth on phones over long visits is #37.

### 3.5 Camera
- **Start:** an oblique framing pinned to Sydney CBD at city zoom. The Snapshot spans the country, so fitting every Activity would zoom out to a continent (`lib/bounds.ts`, CONTEXT.md).
- **One run:** the camera flies to the run's bounds, framed in the visible part of the map: above the sheet on a phone, right of the Panel on wider screens.
  - It looks straight down, north up, so the route's shape reads true and fills the space. Every other view keeps the oblique tilt.
  - Leaving One run tilts and turns the map back to where it was. The visitor can still pan, zoom and tilt while in One run.
- **Map tab:**
  - The map is free to pan, zoom and tilt.
  - Place chips fly to Sydney, Cairns or Hobart.
  - Tapping a route shows a small card for the nearest run, or up to three runs where routes overlap. The card opens One run.
- **Other tabs:** taps on the map do nothing.
- **Never from scroll:** the camera never moves because of scrolling.

### 3.6 Reserved
- **Real pace in the animation:** fill the reserved `time[]` per Activity from intervals.icu `/streams`. The trail builder then reads real time instead of spreading `movingTime`.
- **Heart-rate charts and pace-coloured routes:** both need the same per-second streams.

## 4. Typography

- **Inter for everything you read:** numbers, titles, labels and text. Variable font with `wght` and `opsz`, self-hosted.
  - **Why Inter:** it is the closest free face to Apple's SF Pro, and its digits are all the same width, so times and paces line up.
  - **Numbers:** always use `font-variant-numeric: tabular-nums`.
- **Anybody, only for the `JASON’S RUN HUB` wordmark** (§2.4). Variable font with `wdth` and `wght`, self-hosted.
- **Rejected:**
  - a display face for titles and numbers paired with a text face (Anybody, Saira, Barlow or Geist): two sets of rules across about 40 number slots, and the colour already carries the sport
  - the system font: real SF Pro on Apple devices, but a different look on every other device

### 4.1 Scale on a phone

| Use | Size and weight | Example |
| --- | --- | --- |
| Goal or Lifetime number | 76 px, 800, tracking −0.04em | `91`, `866.8` |
| Card title | 24 px, 700 | "days", "km" after the big number |
| Metric value | 34 px, 600–700, tracking −0.02em | `1:43:06`, `6:50` |
| Row title | 15 px, 700 | "Long Run, this morning" |
| Label and secondary text | 13–15 px, 500 | "Avg pace", "Sun 28 Feb 2027" |
| Card eyebrow | 13 px, 600, uppercase, tracking 0.06em | "DAYS TO THE OSAKA MARATHON" |

- **Units:** shown after a number at 0.55× its size, e.g. `15.07 KM`, `6:50 /KM`.
- **Motion:** none on text. There are no count-ups and no axis animation.

## 5. Colour

Dark only for now. A light theme is wanted, and will be designed once this layout ships.

### 5.1 Surfaces and text

| Token | Hex | Role |
| --- | --- | --- |
| `--bg` | `#07090C` | Page and map base |
| `--surface` | `#11151B` | Phone sheet |
| `--card` | `#1A1F27` | Cards in the phone sheet at full; frosted white at 9% at middle; in the glass Panel from 700 px, white at 10% |
| `--line` | `#262D38` | Dividers, table rules and the empty km track; white at 14% on the glass Panel and the frosted sheet |
| `--fg` | `#EEF1F5` | Primary text |
| `--muted` | `#8C96A6` | Secondary text and labels; in the glass Panel, `--fg` at 72%; in the frosted sheet, `--fg` at 75% |

### 5.2 Metric colours
One colour per kind of metric, the same everywhere.

| Token | Hex | Used for |
| --- | --- | --- |
| `--volt` | `#C6F54A` | The headline number, the selected tab, done ticks, the wordmark |
| `--c-time` | `#FFD84D` | Time |
| `--c-dist` | `#4DB5FF` | Distance, km bars |
| `--c-pace` | `#5FE3D2` | Pace |
| `--c-hr` | `#FF5B50` | Heart rate |
| `--c-eff` | `#A88BFF` | Effort, the Plan and Quality Sessions |
| `--route` | `#D97159` | Routes on the map (coral) |
| `--route-selected` | `#FFB020` | One run's own route and its comet (amber) |
| `--start` / `--end` | `#3DDC84` / `#FF4D3D` | Start and end dots of a run in One run |

- **Text on colour:** a metric colour is for the number itself; labels stay `--fg` or `--muted`.
- **Glass:** the tab bar, the floating controls and, from 700 px, the Panel use the blurred glass background: a light tint (22%) and a heavy blur (30 px, saturated), so the map's colours show through, like Apple Maps. The phone sheet is frosted at middle and solid at full (§2.1). On the glass Panel, cards are a lighter frosted tile (white at 10%), and muted text is `--fg` at 72% so it keeps its contrast. The route thumbnail's dark square is `--surface` at 40%.
- **Selected tab:** a light pill with volt for the selected tab. The other labels stay neutral.

## 6. Panel content

### 6.1 Home
1. **Goal card or Lifetime card**, one at a time. The cards slide with the finger and snap to one; on desktop, the dots (`--fg` at 28%, the current one `--fg`), the arrow keys or a trackpad swipe do the same. The Goal card is shown first.
   - **Goal card:** shown only while the Plan has a goal date on or after Today.
     - "Days to the" and the goal's name from the Plan ("Days to the Osaka Marathon"), the days left as the big number, then the date and "Goal: under 5 h" on two lines. On race day the eyebrow is the goal's name alone.
     - One small line for the 4-lap test while it has a date ("4-lap test in 16 days", "4-lap test today"); none while it is postponed.
     - On race day it reads "Race day".
     - **This week:** at the bottom of the card, so any spare height (the card is as tall as the Lifetime card) sits above its divider. Km actual / planned with a bar, then Quality (left out in a Week with no Quality Session), Long and an Easy count, each with a ring: empty while to do, half while partial, a volt ✓ when done. Mid-week nothing reads "missed".
     - **Easy:** the Week's runs that are neither the Quality Session nor the Long Run, the Bagels Run included, against the run range − 2 (− 1 in a Week with no Quality Session). There is no Bagels tick; that run is optional.
   - **Lifetime card:** total km as the big number; runs, hours and Places as three stat columns; best efforts (1 km, 5 km, 10 km, Half) with time and pace.
     - **Places:** runs that start within 50 km of each other share one Place.
     - It has the same height as the Goal card, so nothing below it moves on a swipe.
     - With no goal ahead it is the only card, with no dots and no swipe.
     - The two cards have square inner corners; the row rounds the outside, so they slide as one strip.
2. **Latest run:** route thumbnail (the route's shape as an amber line, no map), title and when ("Long Run, this morning"), km, pace and heart rate. It opens One run.
3. **Next Quality Session:** its target and lap-time range, labelled "this week" or "next week".
4. **Small print:** when the Sync last ran, the data source ("My runs, synced from intervals.icu"), and a link to the repo.
   - **Last sync:** one muted line in Sydney time: "Synced today, 3:15 pm", "Synced yesterday, 3:15 pm", else "Synced Sun 29 Nov, 3:15 pm". No coloured badge: a stale date speaks for itself.
   - **Repo link:** the GitHub mark only, named "Source on GitHub" for screen readers.
5. **Loading:** each card appears once its own files arrive, so the Goal card shows before the routes finish loading.

### 6.2 Plan
For knowing the Plan: what was run, what comes next, and how past Weeks lined up. A month calendar and a strip of cards are the two main parts. No charts.

1. **Calendar:** Monday first, and only the Plan's months (October 2026 to February 2027). Older runs are in the Runs tab.
   - **Phone, middle stop:** only the selected day's Week row, headed "Week 9, 7–13 Dec". ‹ › and a sideways swipe on the row move a Week.
   - **Phone, toward full:** the other rows open above and below that Week with the sheet's position, and the header becomes "December 2026". At full, ‹ › and a swipe move a month. Dragging back folds the month to the selected day's Week. Under reduced motion the rows follow the finger and jump on settle.
   - **700 px and wider:** the whole month, always. ‹ › move a month.
   - **A day:** every row 56 px. A 14 px bar per session with its km inside: filled in the session colour with `--surface` text for a run, a dashed outline with text in the session colour for a planned session, red for a missed one. A planned Quality Session's bar is empty, as the Plan gives it no km. Today has a volt date pill and the selected day a ring. Days outside the Plan are dimmed and can't be tapped.
   - **Session colours:** Quality Session and the 4-lap Test `--c-eff`, Long Run `--c-dist`, Easy and Bagels Run `--muted`, Osaka `--volt`.
   - **Planned sessions** sit on their Suggested Day. The Bagels Run sits on its weekday, only between its dates.
2. **Week line:** the selected day's Week, with km actual / planned and the Quality, Long and Easy rings, the same as Home's This week (§6.1).
3. **Cards:** every run since Week 0 and every planned session still to come, in date order, in one strip that swipes sideways and snaps to the centre card. No dots: the selected day in the calendar shows where you are.
   - **Linked both ways:** a swipe moves the selected day, and the Week or month with it. Tapping a day brings its card to the centre. A rest day stays selected, and the strip moves to the next card after it.
   - **Opens on** today's run, else the next planned session.
   - **Shape:** the session's name with its calendar bar as a swatch, the date, one big number in the km style, one line of stats and one footer line. Nothing wraps.
   - **A run:** km, pace and heart rate, then "Plan: …". It opens One run. Over the HR cap: an "Over HR cap" chip and the cap on that date, never on the Bagels Run.
   - **A Quality run:** the average rep pace is the big number, with the reps ("2 of 3 reps" when short), the target and the spread. A race in its place shows its Official Time pace. With no pace at all (the Week 1 time trial) it shows the km like any run.
   - **Planned:** dashed, "Suggested Sun 20 Dec", the Plan's km, and "Any day of Week 10 counts." A Quality Session shows its target pace as the big number with the session under it ("2 × 12 min, 3 min rest"). The Bagels Run reads "optional", with no "Suggested".
   - **Not run yet:** once its day has passed, until its Week ends ("Week 9 ends today"). **Missed:** a red outline once the Week is over. Mid-Week nothing reads "missed".
   - **Osaka:** a volt outline, its distance, pace and the goal line. A volt run card once run.
   - **No card** for the 4-lap Test while it is postponed, for a Week with no Quality Session, or for an easy run before it is run.
4. **Week notes:** the Coach's notes for the selected Week.
5. **The 4-lap Test:** "Postponed until after Osaka" while it has no date, the Test Pace with its status chip, and the pace rule on tap.
   - **Checkpoints** are left out for now: as full text they read too long. How to show them is #66.
6. **Standing rules:** collapsed.

### 6.3 Runs
- **Grouping:** every run, grouped by Week from Week 0, with each Week's km actual / planned in its header. Runs before the Plan are grouped by month.
- **Row:** a title from the session type (Long Run, Quality Session, Easy Run, Bagels Run), then day, km, and pace or reps.

### 6.4 One run
1. **Header:** place, Week, date and time, title, distance.
2. **Plan card:** target against actual, with chips such as "Over HR cap".
3. **Details:** time, avg pace, avg and max heart rate, effort.
4. **Splits or reps:** 1 km splits on steady runs, or reps against the target pace on a Quality Session.
5. **Heart-rate zones:** the 7 intervals.icu zones.

### 6.5 Honest values
- **Missing values:** shown as "not logged", or "-" in tight cells, never `0`.
- **Separators:** no em dash and no `·` in the site's text. Use a comma or a line break instead.
- **Checkpoint verdicts:** shown only as the Plan records them, never inferred.
- **Dates:** every date and countdown uses Today (the Sydney date), computed in the browser, so the page stays right if the Sync stops.

## 7. Performance and accessibility

- **Load order:** the map code loads after the Panel (§2.5), and only the Map tab and One run run an animation loop (§3.4).
- **Switching views:** each set of route layers (still, moving, One run's dimmed routes) is built the first time it shows, then kept hidden, not dropped. Rebuilding them from every route point froze each switch for 100–270 ms on a desktop. Keeping all three costs about 18 MB of GPU memory.
- **Route detail:** `data/` keeps every GPS point, because Coach reads it. The build's copy for the site drops every point within 1 m of the line (Douglas–Peucker), keeping about a fifth. Phone GPS is only accurate to 3–5 m, so nothing changes even at street zoom. Map memory with all three layer sets fell from 88 MB to 18 MB.
- **Reduced motion:** `prefers-reduced-motion` makes the sheet jump between stops, turns the map still, and makes the flight to a run a jump.
- **Reduced transparency:** `prefers-reduced-transparency` turns the sheet, the Panel and the tab bar solid `--surface`, with the solid card, line and muted colours.
- **iOS Safari:** use `100dvh`, and pad the tab bar with `env(safe-area-inset-bottom)`.
- **Contrast:** body text at least 4.5:1 on its surface; `--muted` on `--card` is the floor to check.
- **Keyboard:** every control can be reached with the keyboard on desktop, with a visible focus ring.
- **Hosting:** everything is client-side with no secrets, and it works on GitHub Pages under `/Run-Hub/`.

## 8. Out of scope for now

- **Light theme:** after this layout ships.
- **Elevation, cadence and temperature:** these need the Sync to keep them (#38).
- **Real pacing in the animation, heart-rate charts, pace-coloured routes:** these need streams (§3.6).
- **Trails coloured by recency or pace.**
