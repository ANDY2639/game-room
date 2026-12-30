// A game that is not ready shows as "Pronto" and cannot be opened.
const upcoming = (id, title, players) => ({ id, title, players, path: `games/${id}/index.html`, cover: `covers/${id}.svg`, isReady: false });

// A game the owner is trying: it opens on the dev server, and stays "Pronto" on the website and in the app.
const tryOut = (entry) => ({ ...entry, isOnTrial: true });

// A game the owner has approved: its card opens it.
const turnOn = (entry) => ({ ...entry, isReady: true });

// A shortcut to one mode of a game that has several.
const inMode = (entry, mode, players) => ({ ...entry, players, path: `${entry.path}#${mode}` });

const memory = upcoming('memory', 'Memoria del arrecife', '1 o 2');

export const CATEGORIES = [
  {
    id: 'alone',
    title: 'Para jugar solo',
    games: [
      upcoming('match-3', 'Match-3', '1'),
      upcoming('ball-sort', 'Ball Sort', '1'),
      inMode(memory, 'solo', '1'),
    ],
  },
  {
    id: 'together',
    title: 'Para jugar juntos',
    games: [
      turnOn(upcoming('snakes-and-ladders', 'Escaleras y serpientes', '2 a 6')),
      inMode(memory, 'duo', '2'),
      turnOn(upcoming('parques', 'Parqués', '2 a 6')),
      upcoming('tic-tac-toe', 'Triqui', '2'),
      upcoming('checkers', 'Damas', '2'),
      upcoming('connect-four', 'Cuatro en línea', '2'),
    ],
  },
  {
    id: 'tools',
    title: 'Herramientas',
    games: [
      turnOn(upcoming('dice', 'Dados', 'Para cualquier juego')),
      turnOn(upcoming('coin-flip', 'Cara o sello', 'Para cualquier juego')),
      turnOn(upcoming('turns', 'Turnos', '2 a 10')),
    ],
  },
];
