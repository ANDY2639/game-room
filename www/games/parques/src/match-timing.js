// The rhythm of a match, in milliseconds.
export const DIE_FACE_MS = 90;
export const DIE_FACE_COUNT = 8;
// The time to read the dice before anything moves.
export const DICE_REST_MS = 600;
export const DOUBLE_REST_MS = 1100;
export const MACHINE_ROLL_MS = 900;
export const MACHINE_MOVE_MS = 700;

export const HOP_MS = 190;
export const LEAP_MS = 1300;
export const LEAP_REST_MS = 900;
export const FLIGHT_MS = 1300;
export const RETURN_MS = 1200;
export const SWAP_MS = 900;
export const EXPLOSION_MS = 350;
export const JAIL_BOUNCE_MS = 330;
export const SETTLE_MS = 180;
// When nothing moves, the time to notice that a pawn is in another place.
export const STILL_MS = 500;

export const FOUND_MS = 700;
export const SCENE_REST_MS = 250;
export const STAR_MS = 1200;
export const WIN_MS = 3000;
// Short news on the card, without a sign.
export const NEWS_MS = { 'jail-try': 1200, 'no-move': 1500, 'turn-skipped': 1100, 'next-turn': 350 };
// The last throw of a turn stays in sight for this long before the next player's card takes its place.
export const LAST_LOOK_MS = 700;

// Several signs in a row are read faster and faster: the players already know what they are.
const SIGN_TIMES = [2800, 2200, 1700, 1300];
export const findSignTime = (index) => SIGN_TIMES[Math.min(index, SIGN_TIMES.length - 1)];
