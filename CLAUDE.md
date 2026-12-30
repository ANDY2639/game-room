# Game Room

A collection of family games for one shared tablet, also installable on phones. Players are children aged 7 to 10. See README.md for the structure and how to add a game.

## Roadmap

1. Done and approved: the home screen, with every category and card. Games not turned on show as "Pronto" and cannot be opened.
2. Done and approved: the tools row, in this order: dice, coin flip, turns.

   Done and approved: the 3D dice simulator, built with Three.js and cannon-es (approved), bundled in the project:
   - The tray takes most of the screen, with room left for the controls.
   - The dice come in from one side, as if thrown by hand, roll and bounce across the tray, and come to rest near the centre with their numbers clearly readable.
   - It opens with one six-sided die. The player adds or removes dice of any kind: D4, D6, D8, D10, D12, D20 and D100, mixed freely. Two D6 are enough to play Parqués.
   - Throw with the Lanzar button or by tapping anywhere on the tray.
   - Sound: dice rolling and knocking while they move, and a splash effect as they land.
   - Doubles: when two or more dice of the same kind land on the same number, those dice flash, a "¡Doble!" burst appears and a short, happy victory sound plays. A single die never triggers it.
   - Sounds are our own, made with Web Audio, with a mute button.

   Done and approved: the coin flip (`coin-flip`, "Cara o sello"), with 1, 2 or 3 coins, side by side in landscape and stacked on a phone in portrait. `docs/design/coin-*` shows a single coin.

   Done and approved: the turn picker (`turns`, "Turnos"). `docs/design/turns-start.dc.html` is interactive and holds the logic:
   - Mode "¿Quién empieza?": the light jumps between fingers and picks one person.
   - Mode "Orden de turnos": every finger gets a random number, from 1 to the last.
   - 2 to 10 fingers, placed anywhere. Lifting or adding a finger restarts the countdown.
3. Now: turn the games on one by one, each approved by the owner. Escaleras y serpientes and Parqués are done and approved; the rules of Parqués are in `docs/parques-rules.md`. Match-3, Ball Sort and Memoria are already in `www/games/`; Triqui, Damas and Cuatro en línea are still to be designed and built.
4. Shared players and a ranking across all games. Players are set up once from the home screen (Jugadores, up to 6) and saved with their turn order. Games played in turns, such as Escaleras y serpientes and Parqués, start with that order. Show the turn number and the name; without a name, "Jugador 1", "Jugador 2"… Design approved; `docs/design/players-start.dc.html` is interactive: each player has a colour and a name, and puts a finger on their own colour to draw the order. The home design has the "Jugadores" and "Quién ha ganado más" buttons in its header; the code does not have them yet. Each game keeps its own saved data, apart from every other; the players and the wins of all games live in one shared store of their own, and each game adds its winner there. The wins Escaleras y serpientes already keeps should be carried over.
5. Set up, first release pending: Capacitor and the GitHub Actions workflows that publish the website and build the APK for tablet and phone. Day to day, everything is tried in the browser with `pnpm dev`.

A game is on when its entry in `www/src/games.js` has `isReady: true`. Never turn one on without asking.

While the owner tries a game, wrap its entry in `tryOut(…)`: its card opens on the local server (`pnpm dev`), so the owner enters from the home screen, and still shows "Pronto" on the website and in the app. Do this for every new game as soon as it can be played, and replace it with `turnOn(…)` once approved.

## Stack

- HTML, CSS and JavaScript ES modules. No UI framework and no TypeScript.
- Tailwind CSS 4 for the home screen and every new game. Source in `styles/app.css`, built to `www/styles/app.css` with `pnpm build:css`. Commit the built file.
- Match-3, Ball Sort, Memoria and Escaleras y serpientes keep their own styles.
- No bundler: `pnpm build:vendor` copies the browser modules of Three.js and cannon-es to `www/vendor/`, and an import map in the page finds them. Run it after updating either one, and commit the copies.
- `pnpm dev` serves `www/` with live reload and rebuilds Tailwind on every save. It is our own small server in `scripts/`, with no dependency; published files never contain the reload client.
- Tests: `node:test` with jsdom.
- pnpm is the package manager, pinned in `packageManager`.
- App: Capacitor wraps `www/` into one APK for the whole collection. `android/` is generated in each build and never committed; our changes to it are in `scripts/android/`.
- APK builds run in GitHub Actions. Pushing a `vX.Y.Z` tag publishes the APK as a release, always signed with the same key.
- Every push to `main` publishes `www/` to GitHub Pages, under `/game-room/`: paths are always relative.

## Device features

- Touch works as in any web page: use pointer events.
- Vibration, camera, microphone and sensors go through the official Capacitor plugins (Haptics for vibration), with a web fallback so the game still runs in a browser.
- Consider Expo, in a separate repository, only for a game that needs heavy graphics or real-time physics, such as 3D racing. Ask first.

## Product rules

- Everything works offline.
- One tablet, one screen: players take turns, with everything in view of everyone.
- Tablet in landscape first: the family's Lenovo Tab M8 (4th Gen), 1280x800 pixels, about 962x601 in CSS. Then desktop (1280x800) and phones (390x844). The tablet is slow: keep every game light. Touch targets of at least 48px.
- On-screen text in Spanish. Everything else in English: see Naming.
- Each game lives in `www/games/<id>/`, links back to the home screen and stands on its own.
- A game can appear in several categories: they are shortcuts to the same game, optionally to one of its modes.

## Design

- The source of truth is the "Game Room" project in Claude Design: a Home page with only the home screen, and one page per game. Never start a separate design for a game.
- Design before code: the owner approves a game's screens first, then they are exported to `docs/design/` and built from there.
- Colours, fonts and shadows are the tokens in `styles/app.css`. Use them through Tailwind classes; add a token rather than a loose value.
- Look: deep green ground, mango accent, cream text, square corners, Lilita One for titles and Nunito for the rest. Boards follow the traditional game: Parqués has curved lanes and rounded corners.
- Home screen: rows by category that scroll sideways, with the next card peeking out and arrows at the sides. Order: play alone, play together, tools.
- Trays have a thin wooden frame, the same in every tool: a 10px border and a 7px inner shade.
- In games around the table, each player's panel sits at their own corner and is turned towards them.

## Naming

Every name is in English: files, folders, variables, functions, CSS tokens, data attributes, tests, branches and commits. Only the text a player reads is in Spanish, except the name of the app, Game Room, which is the same everywhere. Parqués is a proper name, so its id is `parques`.

- Files, folders, game ids and branches: `kebab-case` (`snakes-and-ladders`, `build-css.js`). Tests: `<subject>.test.js`.
- Variables and functions: `camelCase`. Classes: `PascalCase`. Fixed constants: `UPPER_SNAKE_CASE`.
- Functions start with a verb: `rollDice`, `movePawn`, `createBoard`. Event handlers start with `handle`.
- Booleans read as a question: `isSafe`, `hasMoves`, `canRoll`.
- Collections are plural (`players`), a single item is singular (`player`), counts end in `Count`.
- CSS tokens: `--color-mango`, `--shadow-tile`. Data attributes: `data-player-name`. Storage keys: `<game-id>-<what>`, such as `parques-match`.
- Say what it is, in full: no abbreviations, no single letters outside short callbacks and coordinates, no `data`, `info` or `temp`.
- The four original games keep the names they came with, storage keys included.
- In Escaleras y serpientes the player reads "ayuda" and "trampa"; the code says buff and debuff.

## Way of working

- TDD, always: write the failing test, see it fail, write the code. Tests check behaviour, not implementation.
- Clean code: small functions, clear names, no duplication, no dead code. Rules stay separate from the screen.
- Keep dependencies few and on their latest stable version. Check the current docs before using a library's API.
- Run `pnpm test` before every commit. `main` stays green.
- One feature at a time (home screen, dice, Parqués…), kept apart: never mix changes from two features in the same commit or upload.
- Each feature is built by its own subagent, with only the context it needs: the approved screens, this file and its scope. It reports back a short summary, so the main conversation stays clean.
- Finish a feature, say it is ready to try, and ask whether to upload it. Commit and push only after the owner says yes, each time.
- Conventional commits, authored with the owner's git identity.

## Never

- Load anything from the network: no CDN, remote font, analytics or ads.
- Add a UI framework, TypeScript or a runtime dependency without asking.
- Use npm or yarn, or commit their lockfiles.
- Edit `www/styles/app.css` or `www/vendor/` by hand, or move the four original games to Tailwind.
- Build the APK on the owner's PC: it has few resources and no Android Studio.
- Make a game that needs hidden information, such as dominoes: everyone shares the same screen.
- Add Tangram back: the owner dropped it.
- Rename a game's storage keys: players would lose their progress.
- Copy art, names or characters from commercial games.
- Commit, push or touch git on the owner's computer without his explicit yes for that change.
- Commit with failing tests, or commit secrets or signing keys.
- Add Claude attribution to commits or pull requests: no co-author trailer, no "Generated with" line, no session link.
