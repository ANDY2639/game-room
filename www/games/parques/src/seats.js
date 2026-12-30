import { getBoard } from './board.js';

// Where each colour sits: the corner or the side of the screen beside its jail.
const SEATS = {
  four: { red: 'top-left', green: 'bottom-left', yellow: 'bottom-right', blue: 'top-right' },
  six: { red: 'top-left', green: 'left', blue: 'bottom-left', orange: 'bottom-right', purple: 'right', yellow: 'top-right' },
};

export const findSeat = (playerCount, color) => SEATS[getBoard(playerCount).name][color];
