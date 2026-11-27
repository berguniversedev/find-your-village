# Find Your Village — prototype

A mobile-first web app prototype that matches moms with other moms in similar situations, with similar values, looking for similar things. Includes matchmaking, 1:1 messaging, and groups ("Villages").

**This is a demo.** All 21 moms and 14 villages are fictional, matches and replies are simulated, and everything is stored in the browser's `localStorage`. There are no accounts and no server.

## Run it

It's a static site with no build step. Serve the folder with any static server:

```sh
python3 -m http.server 8000
# open http://localhost:8000/
```

All paths are relative, so it also works from a subpath (for example `https://user.github.io/find-your-village/`). Opening `index.html` straight from disk mostly works too, but use a server so the manifest loads.

## Features

- **Onboarding (6 steps):** name, city/ZIP, kid stages, situation, values, what you're looking for, and a short bio.
- **Discover:** a swipeable card stack ranked by match %. Each card shows a "Why you match" list of shared tags. Use Connect/Pass buttons or drag/swipe, tap a card for the full profile, and filter by distance and looking-for.
- **Mutual matches:** most seeded moms "connect back" 1.5–3 s after you connect. You get an "It's a match!" modal and an opening message from her. A few never connect back, so the "Waiting…" state is visible.
- **Messages:** a new-connections strip with pending requests, a chat list with unread badges, and a chat screen with quick-reply chips, a typing indicator, and keyword-aware auto-replies.
- **Villages:** suggested groups ranked by tag overlap with your profile, join/leave, local/online badges, and a group chat where members reply. You can create a village with an icon, name, description, local/online setting, and up to 6 tags. A couple of well-matched moms then "discover" it and join.
- **Profile:** view and edit your profile, see stats, an About/Prototype sheet, and Reset demo data.
- **App feel:** bottom tab bar, safe-area padding, `100dvh` layout, a web app manifest, home-screen icons, and an Apple standalone meta. On desktop it renders in a centered phone frame.

## Match score

`score = 20 + 79 × (0.24·stage + 0.24·situation + 0.24·values + 0.16·lookingFor + 0.12·distance)`

- Each overlap term is the number of shared tags divided by min(your count, her count, 3), capped at 1.
- A shared kid stage scores 1. An adjacent stage (e.g. newborn ↔ toddler) scores 0.5.
- Distance scores linearly from 0 to 30 mi.
- Village score: `25 + 74 × min(1, sharedTags / min(3, groupTags))`.

## Files

```
index.html              App shell, meta tags, manifest link
manifest.webmanifest    PWA manifest (relative start_url/scope)
css/styles.css          All styles (mobile-first + desktop phone frame)
js/data.js              Tags, 21 seeded moms, 14 seeded villages, reply scripts
js/app.js               State, rendering, matching, chat simulation, events
icons/                  icon.svg + 180/192/512 PNGs
screenshots/            Mobile (390×844) and desktop screenshots
```

## Known limitations

- Distances are fixed per seeded mom. They're illustrative and don't use your ZIP.
- Auto-replies are canned and keyword-based. Pending connect-backs resume on reload, but in-flight replies don't.
- There's no service worker, so the app needs a connection on first load. Google Fonts are optional and fall back to system fonts.
- Data is per browser/device. Clearing site data resets the demo.
