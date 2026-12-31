# Interactive Hero Map Viewport and Theater Mode

To let mobile users see the entire 16-node relationship graph at once without losing thumb-tappable readability—and let desktop (`>= 1024px`) users inspect dense character links across the full screen—we replace the `min-w-[620px]` horizontally scrollable Hero Map from [ADR 0003](./0003-mobile-and-embedded-iframe-compact-mode.md) with a Fit-to-View (`1x`) **Hero Map Viewport** powered by SVG `viewBox` pan/zoom (`1x–3x`) and a desktop **Theater Mode**. At `1x`, the viewport uses `touch-action: pan-y` so vertical page scrolling works naturally on iPhone without scroll-trapping, switching dynamically to `touch-action: none` whenever zoomed `> 1x` for smooth panning and pinching; tapping a **Hero Node** while zoomed in on mobile suppresses auto-scrolling to the Hero Detail Card and shows a jump-to-details pill instead, and changing the team filter resets zoom to `1x` so matching nodes stay in view. On desktop (`>= 1024px`), **Theater Mode** breaks out of `<main>` to span the full browser window width while the Map tab is active, places a 2-column Hero Detail Card underneath, toggles via button or the `T` keyboard shortcut with `localStorage` persistence, and uses `Ctrl+Wheel` or zoom controls so ordinary mouse-wheel scrolling is never hijacked.

## Considered Options

- **Horizontally scrollable `min-w-[620px]` Hero Map (previous ADR 0003 approach)**: Dropped because narrow mobile screens could not show the full graph at once and forced awkward sideways scrubbing without zoom support.
- **Native browser whole-page pinch zoom**: Rejected because it magnifies the outer host iframe chrome in Time-to-Play and blurs or clips the app's navigation tabs.
- **CSS `transform: scale()`**: Rejected because raster scaling blurs vector artwork and labels on Retina/4K displays and complicates SVG hit-testing compared to native SVG `viewBox` scaling.
- **Permanent `touch-action: none`**: Rejected because it traps vertical touch scrolling on iPhone even when the map is at `1x` Fit-to-View.
- **Browser `requestFullscreen()` API**: Rejected because fullscreen hides the Hero Detail Card and navigation tabs, whereas **Theater Mode** expands the map while keeping details and tabs immediately accessible.
- **SVG `viewBox` pan/zoom (`1x–3x`) with dynamic `touch-action` and desktop Theater Mode (chosen)**: Keeps SVG graphics crisp at every zoom level, avoids mobile scroll-trapping and desktop wheel hijacking, and gives desktop users a full-width map paired with a 2-column Hero Detail Card.

## Consequences

- Partially supersedes [ADR 0003](./0003-mobile-and-embedded-iframe-compact-mode.md) by replacing its horizontally scrollable Hero Map, while keeping its compact chrome and clip-proof Locked Video Player intact.
- **Theater Mode** preference persists in `localStorage` and applies only when the Map tab is active so other tabs preserve their normal reading layout.
- Shipping these map/layout updates requires rebuilding the single-file bundle (`marvel_universe_explorer.html`) via `node build_single_file.mjs` and bumping the service worker cache in `sw.js` to `v5`.
