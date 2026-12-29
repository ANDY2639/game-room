// The camera looks down from the player's side, 32 degrees off the vertical, as in the approved screens.
const TILT = (32 * Math.PI) / 180;
const FIELD_OF_VIEW = 22;
const DICE_MIDDLE = 0.85; // Dice, not the felt, are centred on the screen.

const CELL = 2.5; // Screen room for one die, in the same units as its radius.
const MARGIN = 1.8;

// How much one unit along the felt, away from the player, shrinks on the screen.
export const DEPTH_ON_SCREEN = Math.cos(TILT);

// Shortest screen height, in world units, where all the dice fit in some number of rows.
function chooseScreenHeight(diceCount, aspect) {
  const heights = Array.from({ length: diceCount }, (_, index) => {
    const rows = index + 1;
    const columns = Math.ceil(diceCount / rows);
    return Math.max(rows * CELL + MARGIN, (columns * CELL + MARGIN) / aspect);
  });
  return Math.min(...heights);
}

// The far edge of the screen cuts through the air, not only along the felt: this is how far from it,
// in radii, a die has to be for its upper part to be seen.
const FAR_ANGLE = TILT + (FIELD_OF_VIEW * Math.PI) / 360;
export const FAR_ROOM = Math.tan(FAR_ANGLE) + 1 / Math.cos(FAR_ANGLE);

export function createView(diceCount, aspect) {
  const screenHeight = chooseScreenHeight(diceCount, aspect);
  const halfAngle = (FIELD_OF_VIEW * Math.PI) / 360;
  const distance = screenHeight / 2 / Math.tan(halfAngle);
  const height = DICE_MIDDLE + distance * Math.cos(TILT);
  const depth = distance * Math.sin(TILT);

  const near = depth - height * Math.tan(TILT - halfAngle);
  const far = depth - height * Math.tan(TILT + halfAngle);
  // The near edge is the closest to the camera, so it shows the least width.
  const nearDistance = (height * Math.cos(halfAngle)) / Math.cos(TILT - halfAngle);
  const right = nearDistance * Math.tan(halfAngle) * aspect;

  return {
    camera: { fieldOfView: FIELD_OF_VIEW, position: [0, height, depth], target: [0, DICE_MIDDLE, 0] },
    floor: { left: -right, right, near, far },
  };
}
