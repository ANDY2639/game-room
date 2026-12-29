import { Plane, Vector3 } from 'three';

// The camera looks down from the player's side, 32 degrees off the vertical, as in the approved screens.
const TILT = (32 * Math.PI) / 180;
const FIELD_OF_VIEW = 22;
const DICE_MIDDLE = 0.85; // Dice, not the felt, are centred on the screen.

const CELL = 2.94; // Screen room for one die, in the same units as its radius.
const MARGIN = 2.12;
const EDGE_GAP = 0.1; // What the invisible walls leave free along every edge, as a share of half the screen height.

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

// Invisible walls just inside the edges of the screen. All but the near one lean in as the view narrows
// towards the camera, so a die is seen whole at any height. Each one faces the middle of the tray.
function createWalls(height, depth, halfAngle, aspect) {
  const halfHeight = Math.tan(halfAngle);
  const innerAngle = Math.atan(halfHeight * (1 - EDGE_GAP));
  const innerHalfWidth = halfHeight * (aspect - EDGE_GAP);
  const createWall = (normal, x, z) => new Plane().setFromNormalAndCoplanarPoint(new Vector3(...normal).normalize(), new Vector3(x, 0, z));

  const near = depth - height * Math.tan(TILT - innerAngle);
  const far = depth - height * Math.tan(TILT + innerAngle);
  // The sides follow the view at the near wall, where it is narrowest.
  const nearDistance = height * Math.cos(TILT) + (depth - near) * Math.sin(TILT);
  const side = nearDistance * innerHalfWidth;
  const sideLean = innerHalfWidth * Math.cos(TILT);
  return {
    left: createWall([1, -sideLean, 0], -side, 0),
    right: createWall([-1, -sideLean, 0], side, 0),
    near: createWall([0, 0, -1], 0, near),
    far: createWall([0, -Math.tan(TILT + innerAngle), 1], 0, far),
  };
}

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
    floor: { left: -right, right, near, far, walls: createWalls(height, depth, halfAngle, aspect) },
  };
}
