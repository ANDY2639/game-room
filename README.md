# Game Room

A collection of family games made to share one tablet, with games to play alone and games to play together. The screens are in Spanish.

Playable today: Match-3, Ball Sort, Memoria del arrecife, Escaleras y serpientes, and a dice roller. On the way: Parqués, Triqui, Damas and Cuatro en línea.

Every game lives in its own folder, so one can change or break without touching the rest. It is all plain HTML, CSS and JavaScript, with nothing loaded from other sites.

## Run it

Needs Node.js 22 or newer.

```bash
npm install   # only for the tests
npm start     # http://localhost:8080, plus the address to open from the tablet on the same Wi-Fi
npm test
```

## Structure

```
www/                 what gets published and packaged
  index.html         home screen
  src/               home screen code (games.js is the list of games)
  games/<id>/        one self-contained game per folder
  covers/<id>.svg    card art
  shared/            page defaults and the link back to the home screen
  fonts/             local fonts and their licences
docs/design/         approved screens, exported from Claude Design
scripts/             development server
tests/
```

## Add a game

1. Write its tests first.
2. Create `www/games/<id>/index.html`. Link `../../fonts/fonts.css`, `../../shared/base.css` and `../../shared/back-home.css`, and add the `back-home` link; copy them from any other game.
3. Add `www/covers/<id>.svg`, about 336 by 206.
4. Register it in `www/src/games.js` with `game(...)`. Use `upcoming(...)` while it is still on the way: it shows as "Pronto".

`npm test` checks that every registered game follows these rules.

## License

[MIT](LICENSE). The fonts in `www/fonts` keep their own open licences, included in `www/fonts/licenses`.
