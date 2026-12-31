# Marvel Universe Explorer (Kids Edition)

An interactive Thai-language Marvel Universe guide designed for an 8-year-old on an iPad Gen 9, combining a relationship map, watch-order checklist, universe lore, character encyclopedia, and a locked kid-safe video player.

## Language

### Map & Relationships

**Hero Node**:
A major Marvel character or team displayed as an interactive circle on the SVG relationship map, selectable to inspect details and connected characters.
_Avoid_: Node, dot, vertex, map item

**Relationship Edge**:
A color-coded line connecting two **Hero Nodes** to show how they relate: team/friend, mentor-student, rival, or multiverse link.
_Avoid_: Link, arrow, connection line

**Hero Map Viewport**:
An interactive pan-and-zoom frame displaying **Hero Nodes** and **Relationship Edges** so users can pinch-to-zoom on touch devices or use zoom controls on desktop without magnifying or blocking outer page navigation.
_Avoid_: Map canvas, zoom box, SVG wrapper

**Theater Mode**:
A desktop layout mode inspired by YouTube that expands the **Hero Map Viewport** across the full browser window width and places the Hero Detail Card underneath.
_Avoid_: Wide mode, fullscreen mode, expand view

### Watch Order & Progress

**Watch Entry**:
A single Marvel movie, Disney+ series, Marvel TV series, or animated series listed in the watch-order checklist with Thai summaries, episode highlights, villain, key scene, connections, **Age Guide Badge**, and optional **Locked Video Clip**.
_Avoid_: Movie item, episode, card, media item

**Watch Chapter**:
A chronological or thematic group of **Watch Entries** (e.g., Multiverse Spider-Man, Infinity Saga phases, Multiverse Saga, Animations) that organizes the viewing order.
_Avoid_: Phase, section, category

**Must-Watch**:
A curated subset of **Watch Entries** essential for understanding the core story leading up to *Avengers: Doomsday*.
_Avoid_: Core, essential, summary list

**Age Guide Badge**:
A visual label on each **Watch Entry** indicating suitability and parental guidance notes for an 8-year-old viewer.
_Avoid_: Rating, maturity tag

### Lore & Encyclopedia

**Infinity Stone**:
One of the six cosmic gems (Space, Mind, Reality, Power, Time, Soul) presented as interactive lore cards explaining its power in kid-friendly Thai.
_Avoid_: Gem, stone item

**Encyclopedia Entry**:
A detailed character profile in the 50+ character directory containing team affiliation, powers, relationships, viewing recommendations, **Portrait Pair**, and **Locked Video Clip**.
_Avoid_: Character card, bio, profile

**Portrait Pair**:
A side-by-side comparison of a character's comic-book artwork and live-action actor photo fetched via the Wikipedia MediaWiki API, with an offline comic-style fallback.
_Avoid_: Avatar, thumbnail, dual image

### Video Safety

**Locked Video Clip**:
A YouTube trailer or fight scene played strictly inside the in-app **Kid-Safe Player** using `youtube-nocookie.com`, an iframe sandbox without popup/top-navigation permissions, disabled native controls, a click-blocking overlay, custom bottom controls, and a **Poster Shield** on pause or end.
_Avoid_: Embed, YouTube video, trailer modal

**Poster Shield**:
An opaque comic-styled overlay placed immediately over the video frame whenever a **Locked Video Clip** is paused, ended, or blocked from embedding, preventing access to YouTube's related-video shelf or external links.
_Avoid_: End screen, cover, thumbnail overlay

**Landscape Full-Frame Mode**:
An automatic orientation-responsive layout for short-height landscape phone screens that expands a **Locked Video Clip** to fill the entire available frame with auto-hiding controls while keeping the **Hero Map Viewport** and **Portrait Pair** lightbox unclipped.
_Avoid_: Auto fullscreen, rotate mode, landscape theater
