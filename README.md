# Game Room

A collection of family games made to share one tablet, with games to play alone and games to play together. The screens are in Spanish.

Work in progress: the home screen, the 3D dice, the coin flip, the turn picker, Escaleras y serpientes and Parqués are ready, and every other game shows as "Pronto" for now. Match-3, Ball Sort and Memoria del arrecife are already in the repository. Triqui, Damas and Cuatro en línea come next.

Every game lives in its own folder, so one can change or break without touching the rest. It is all plain HTML and JavaScript with Tailwind CSS, and nothing is loaded from other sites.

## Run it

Needs Node.js 22 or newer and [pnpm](https://pnpm.io/installation).

```bash
pnpm install   # for the tests and Tailwind
pnpm dev       # http://localhost:8080, plus the address to open from the tablet on the same Wi-Fi
pnpm test
pnpm build:css # builds the Tailwind styles once; pnpm dev already does it on every save
pnpm build:vendor # copies Three.js and cannon-es to www/vendor, after updating them
```

With `pnpm dev`, saving a file updates every open browser, the tablet included. Style changes appear without reloading the page.

## Publish

Both run in GitHub Actions, after the tests.

- **Website**: every push to `main` publishes `www/` to <https://andy2639.github.io/game-room/>.
- **Android app**: pushing a tag builds the APK with Capacitor and attaches it to a GitHub release. The version comes from the tag, always `vX.Y.Z` and higher than the last one:

  ```bash
  git tag v1.0.0
  git push origin v1.0.0
  ```

  To try the app before a release, run "Build the APK" by hand from the Actions tab: it leaves the APK in the run and publishes nothing.

Every release must be signed with the same key: Android refuses an update signed with another one, and the app would have to be uninstalled, losing saved games. The key lives in the secrets of the repository, never in the code.

The `android/` project is generated in each build and never committed. What we change in it is in `scripts/android/`: icon, launch screen, permissions, version and signature.

## Structure

```
www/                 what gets published and packaged
  index.html         home screen
  src/               home screen code (games.js is the list of games)
  games/<id>/        one self-contained game per folder
  covers/<id>.svg    card art
  styles/app.css     built by Tailwind, never edited by hand
  shared/            page defaults, the link back to the home screen, and helpers for the DOM, saved data and sound
  vendor/            Three.js and cannon-es with their licences, never edited by hand
  fonts/             local fonts and their licences
styles/app.css       Tailwind source: colours, type and card sizes of the design
docs/design/         approved screens, exported from Claude Design
scripts/             development server, CSS build, copy of the libraries and Android app
tests/
```

## Add a game

1. Write its tests first.
2. Create `www/games/<id>/index.html`. Link `../../fonts/fonts.css`, `../../shared/base.css` and `../../shared/back-home.css`, and add the `back-home` link; copy them from any other game.
3. Add `www/covers/<id>.svg`, about 336 by 206.
4. Register it in `www/src/games.js`. While `isReady` is false it shows as "Pronto" and cannot be opened. Wrapped in `tryOut(…)`, it also opens from the home screen served by `pnpm dev`.

New games use Tailwind through `../../styles/app.css`. Add the game's folder as a `@source` in `styles/app.css`. Match-3, Ball Sort, Memoria and Escaleras y serpientes came with their own styles and keep them.

`pnpm test` checks that every game in the folder follows these rules.

## License

[MIT](LICENSE). The fonts in `www/fonts` keep their own open licences, included in `www/fonts/licenses`.
