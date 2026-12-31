# Mobile and Embedded Iframe Compact Mode (iPhone 15)

> **Note:** The `min-w-[620px]` horizontally scrollable Hero Map has been superseded by [ADR 0004](./0004-interactive-hero-map-viewport-and-theater-mode.md); compact chrome and the clip-proof Locked Video Player remain active.

When rendered on narrow screens (`< 640px`, e.g., iPhone 15) or inside an embedded host `<iframe>` (such as Time-to-Play, where host top/bottom bars reduce available height to ~`375×600px`), the app automatically activates compact chrome, a horizontally scrollable SVG Hero Map (`min-w-[620px]`), and a clip-proof Locked Video Player modal with a compact Poster Shield and 2-row controls—while preserving the full spacious comic layout on iPad Gen 9 and desktop.

## Considered Options

- **Keep identical spacing across all viewports**: Rejected because the full header + 2×2 tabs + legend pushed the Hero Map completely below the fold on `375×600px`, the 16-node SVG shrank below thumb-tappable size, and the Video Player modal clipped both its top title/close button and the Poster Shield's play button.
- **Responsive `< 640px` + `body.is-embedded` compact rules (chosen)**: Solves iPhone 15 / iframe usability with zero impact on iPad Gen 9 (`810px`/`1080px`) or desktop layouts.

## Consequences

- `js/main.js` tags `document.body.classList.add('is-embedded')` when `window.self !== window.top`.
- `sw.js` must bump its cache version (`v4`) whenever layout/CSS changes ship so embedded PWA/browser views pick up the fix immediately.
