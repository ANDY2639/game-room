// The board as numbers. A pawn's progress counts the squares from its own exit.
export const JAIL = -1;
const SQUARES_PER_COLOR = 17;
const SAFE_STEPS = [7, 12];
const EXIT_STEP = 0;
// From the safe square where a colour turns into its lane, the star is this far.
const STEPS_TO_STAR = 8;

// Anticlockwise from the top, the way pawns move.
const ARM_COLORS = {
  four: ['red', 'green', 'yellow', 'blue'],
  six: ['red', 'green', 'blue', 'orange', 'purple', 'yellow'],
};

function createBoard(name) {
  const armColors = ARM_COLORS[name];
  const trackLength = armColors.length * SQUARES_PER_COLOR;
  // The safe square at the tip of the colour's own arm.
  const lastTrackProgress = trackLength - SQUARES_PER_COLOR + SAFE_STEPS[1];
  return { name, armColors, trackLength, lastTrackProgress, starProgress: lastTrackProgress + STEPS_TO_STAR };
}

const BOARD_FOR_FOUR = createBoard('four');
const BOARD_FOR_SIX = createBoard('six');

// Every other choice between the two boards goes by the name of this one.
export const getBoard = (playerCount) => (playerCount > 4 ? BOARD_FOR_SIX : BOARD_FOR_FOUR);

// The square of the track, shared by every colour, or null in jail, in the lane and in the star.
export function getTrackPosition({ armColors, trackLength, lastTrackProgress }, color, progress) {
  if (progress === JAIL || progress > lastTrackProgress) return null;
  return (armColors.indexOf(color) * SQUARES_PER_COLOR + progress) % trackLength;
}

// The other way round: how far that square is for a colour, or null when it is not on its route.
export function getProgressAt({ armColors, trackLength, lastTrackProgress }, color, position) {
  const progress = (position - armColors.indexOf(color) * SQUARES_PER_COLOR + trackLength) % trackLength;
  return progress > lastTrackProgress ? null : progress;
}

export const listPositions = ({ trackLength }) => Array.from({ length: trackLength }, (_, position) => position);
export const isExit = (position) => position % SQUARES_PER_COLOR === EXIT_STEP;
export const isSafeSquare = (position) => SAFE_STEPS.includes(position % SQUARES_PER_COLOR);
export const isWhiteSquare = (position) => !isExit(position) && !isSafeSquare(position);
export const getExitColor = (board, position) => board.armColors[position / SQUARES_PER_COLOR];

// Out of jail and still on the way to the star.
export const isOnBoard = (board, progress) => progress !== JAIL && progress < board.starProgress;
