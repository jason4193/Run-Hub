# 6. One persistent map with a panel, not a scroll-pinned page

Date: 2026-11-29

## Status

Accepted. Replaces the page flow in `docs/DESIGN.md` §2 (hero → pinned scroll-scrub map → footer).

## Context

The site was one long page: a full-bleed hero with a moving RUN HUB title, then a map section pinned while scrolling, where scroll progress drove the camera and the trail clock. The training progress pages (#9–#12) were planned as a second page, with the map moved to `/map`.

The redesign wants a full map and a view for each run, in the style of Apple Fitness workout screens.

## Decision

- **One map, loaded once:** the page has one MapLibre map with the trail layer, and it stays for the whole visit.
- **A Panel over the map:**
  - Below 700 px: a bottom sheet with three stops.
  - 700 px and wider (iPad, desktop): a floating card on the left, with the tab bar floating under it.
  - Only the Panel changes between views.
- **Tabs:** Home, Plan, Runs and Map, plus a One run view with its own hash link. The Map tab hides the panel.
- **No scroll-driven camera:** the camera moves only when a view asks it to, for example flying to a run when One run opens.
- **Load order:** the panel draws first and the map code loads right after it, in the same page, so the first screen on a phone doesn't wait for the map.
- **Mobile first:** layouts are designed for a phone first, then for iPad and desktop.

## Considered options

- **Two pages, progress at `/` and map at `/map` (#9):** this kept the map code out of the landing page. It was rejected because the map would leave the first screen, and a run's route couldn't sit next to its stats without a page change. The load-order point above keeps most of its phone benefit.
- **Keep the scroll-pinned page and add sections:** this was rejected. The pinned scrub locks the camera while scrolling, has no room for a per-run view, and was the main source of the "vibe is off" feedback in the 16 Nov audit.

## Consequences

- **Every visit loads the map engine:** a phone pays for it on each visit, even one only checking the countdown. How smooth the trail stays over a long visit is #37.
- **Tracking:** the work is tracked in #39 (Shell #40, Home #10, Plan #11, Runs and One run #41, Map #42). #9 is replaced by #40, and #12 is split.
- **Code to remove:** the GSAP ScrollTrigger scene (`useMapScrollScene`) and the kinetic headline (`useKineticHeadline`) go.
- **Deep links:** they need a small hash router (`#plan`, `#runs`, `#run-<id>`). The site stays a single static page on GitHub Pages, with no 404 workaround.
