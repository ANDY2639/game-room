const game = (id, title, players) => ({ id, title, players, path: `games/${id}/index.html`, cover: `covers/${id}.svg` });
const upcoming = (id, title, players) => ({ ...game(id, title, players), path: null });

// A shortcut to one mode of a game that has several.
const inMode = (entry, mode, players) => ({ ...entry, players, path: `${entry.path}#${mode}` });

const memory = game('memory', 'Memoria del arrecife', '1 o 2');

export const CATEGORIES = [
  {
    id: 'alone',
    title: 'Para jugar solo',
    games: [
      game('match-3', 'Match-3', '1'),
      game('ball-sort', 'Ball Sort', '1'),
      inMode(memory, 'solo', '1'),
    ],
  },
  {
    id: 'together',
    title: 'Para jugar juntos',
    games: [
      game('snakes-and-ladders', 'Escaleras y serpientes', '2 a 6'),
      inMode(memory, 'duo', '2'),
      upcoming('parques', 'Parqués', '2 a 6'),
      upcoming('tic-tac-toe', 'Triqui', '2'),
      upcoming('checkers', 'Damas', '2'),
      upcoming('connect-four', 'Cuatro en línea', '2'),
    ],
  },
  {
    id: 'tools',
    title: 'Herramientas',
    games: [game('dice', 'Dados', 'Para cualquier juego')],
  },
];
