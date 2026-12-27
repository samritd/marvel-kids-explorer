# Kid-Safe Locked Video Player with Playsinline and Poster Shield

Every trailer and fight scene plays exclusively inside an in-app locked modal using `youtube-nocookie.com`, the YouTube IFrame Player API (`YT.Player`), `sandbox="allow-scripts allow-same-origin allow-presentation"`, `controls: 0`, `rel: 0`, `playsinline: 1`, a transparent click-blocker overlay during playback, custom bottom controls, and an opaque **Poster Shield** on `PAUSED`/`ENDED` or embed error—with zero `<a target="_blank">` or external YouTube URLs anywhere in the app.

## Considered Options

- **Standard YouTube `<iframe>` embed with fallback link**: Rejected because native YouTube controls, end-screen recommendations, channel watermarks, and `<a target="_blank">` links allow an 8-year-old to escape into the YouTube app or open browser.
- **Allowing native iPadOS fullscreen video**: Rejected because iPadOS Safari's native fullscreen player bypasses HTML overlays, exposing YouTube UI and end screens.

## Consequences

- Tapping play keeps video inline inside our expanded modal (`playsinline: 1`), preserving the click-blocker and **Poster Shield** on iPadOS.
- If a YouTube clip disallows embedding (`Error 101`/`150`/`153`), the player displays a kid-friendly in-app notice with retry/close controls instead of linking out to YouTube.
