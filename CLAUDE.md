# Game Room

A collection of family games for one shared tablet, also installable on phones. Players are children aged 7 to 10. See README.md for the structure and how to add a game.

## Stack

- HTML, CSS and JavaScript ES modules. No UI framework and no TypeScript.
- Tailwind CSS 4 for the home screen and every new game. Source in `styles/app.css`, built to `www/styles/app.css` with `npm run build:css`. Commit the built file; never edit it by hand.
- Match-3, Ball Sort, Memoria, Escaleras y serpientes and the dice keep their own styles. Do not move them to Tailwind.
- Tests: `node:test` with jsdom.
- App: Capacitor wraps `www/` into one APK for the whole collection. Not set up yet.
- APK builds run in GitHub Actions, never on the owner's PC, which has few resources and no Android Studio. Pushing a tag publishes the APK as a release.

## Device features

- Touch works as in any web page: use pointer events.
- Vibration, camera, microphone and sensors go through the official Capacitor plugins (Haptics for vibration), with a web fallback so the game still runs in a browser.
- Consider Expo, in a separate repository, only for a game that needs heavy graphics or real-time physics, such as 3D racing. Ask first.

## Product rules

- Everything works offline: no CDN, remote font or request to another site.
- One tablet, one screen: players take turns, so never hide information from the player beside them.
- Tablet in landscape first (1280x800), then phones (390x844). Touch targets of at least 48px.
- On-screen text in Spanish. Code, file names, comments, commits and docs in English.
- Each game lives in `www/games/<id>/`, links back to the home screen and never depends on another game.
- A game can appear in several categories: they are shortcuts to the same game, optionally to one of its modes.
- Do not copy art, names or characters from commercial games.

## Way of working

- TDD, always: write the failing test, see it fail, write the code. Tests check behaviour, not implementation.
- Clean code: small functions, clear names, no duplication, no dead code. Rules stay separate from the screen.
- Keep dependencies few and on their latest stable version. Check the current docs before using a library's API.
- Design before code: a new game gets its own page in the Game Room design, and the approved screens are exported to `docs/design/`.
- Run `npm test` before every commit. `main` stays green.
- Conventional commits, authored with the owner's git identity. No Claude attribution: no co-author trailer, no "Generated with" line, no session link.
