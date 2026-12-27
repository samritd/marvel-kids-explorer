# Modular Local-Server Architecture over Single-File HTML

We refactor the existing 3,966-line `marvel_universe_explorer.html` into a clean modular structure (`index.html`, `css/`, `js/data/`, `js/components/`) served over a local HTTP server, while preserving `marvel_universe_explorer.html` as a backup.

## Considered Options

- **Upgrade single-file HTML (`marvel_universe_explorer.html`)**: Rejected because `file://` origins break YouTube IFrame Player API (`YT.Player`) `postMessage` communication on iPadOS Safari, and a monolithic 4,000-line file prevents clean parallel development and verification.
- **Modular static app with local HTTP server (chosen)**: Works reliably with `YT.Player` on iPad Gen 9 over Wi-Fi (`http://<host-ip>:<port>`), keeps zero build step (vanilla ES modules + Tailwind CDN), and isolates data modules from UI components.

## Consequences

- Opening the app on iPad requires running the local HTTP server on the host PC over the same Wi-Fi network (or deploying to any static HTTP host).
- `localStorage` keys (`marvel_kids_watched_v2`, `marvel_wiki_thumbs_v3`) remain identical so existing progress carries over when served from the same origin.
