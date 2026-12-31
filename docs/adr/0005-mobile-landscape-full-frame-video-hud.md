# Mobile Landscape Full-Frame Video HUD

When an iPhone rotates to landscape (e.g., `852×393px` standalone or `852×340px` inside an embedded iframe), viewport width exceeds Tailwind's `sm:` (`640px`) breakpoint, causing tall modal headers and a full-width 16:9 stage to slice the **Locked Video Clip** vertically and push custom controls off-screen. We target `@media (orientation: landscape) and (max-height: 540px)`—leaving iPad Landscape (`810px`) and desktop untouched—to automatically activate **Landscape Full-Frame Mode**: an edge-to-edge full-viewport video stage with Dynamic Island `env(safe-area-inset-left/right)` HUD padding, translucent top/bottom HUD controls that auto-hide after 3 seconds while playing (tapping the click-blocker toggles HUD visibility in landscape instead of pausing, while pause, end, or error still raises the opaque 100% **Poster Shield**), compact single-row header/navigation, and viewport-fitted height constraints for the **Hero Map Viewport** and **Portrait Pair** lightbox.

## Considered Options

- **Enable native YouTube fullscreen (`fs: 1` / `allowfullscreen`)**: Rejected because it violates [ADR 0002](./0002-kid-safe-locked-video-player.md)'s Kid-Safe guarantee by exposing YouTube's native UI and external recommendations.
- **Width-based responsive media queries (`max-width: 932px`)**: Rejected because modern iPhones in landscape overlap tablet widths (`844–932px`) where vertical height is abundant.
- **Permanent slim bottom control bar instead of auto-hide HUD**: Rejected because a fixed ~48px bar sacrifices ~15% of the already tight ~340px landscape iframe height.
- **Orientation and short-height media query with auto-hide HUD (chosen)**: Targets only short landscape viewports (`max-height: 540px`), maximizing playback area with safe-area-padded translucent controls while keeping portrait phones, iPad, and desktop layouts unchanged.

## Consequences

- Preserves [ADR 0002](./0002-kid-safe-locked-video-player.md)'s Kid-Safe sandbox, click-blocker, and opaque **Poster Shield**, as well as [ADR 0003](./0003-mobile-and-embedded-iframe-compact-mode.md) and [ADR 0004](./0004-interactive-hero-map-viewport-and-theater-mode.md) layouts on portrait phones, iPad, and PC.
- In **Landscape Full-Frame Mode**, tapping the click-blocker reveals or hides the translucent HUD instead of pausing playback, while pausing, ending, or embed errors still immediately raise the opaque **Poster Shield**.
- Shipping these updates requires bumping the service worker cache in `sw.js` to `v6` and rebuilding `marvel_universe_explorer.html`.
