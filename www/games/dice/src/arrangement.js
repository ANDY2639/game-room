import { Quaternion, Vector3 } from 'three';
import { getSolid, layFlat, uprightTurn } from './solids.js';
import { DEPTH_ON_SCREEN, FAR_ROOM } from './view.js';

const UP = new Vector3(0, 1, 0);
const GAP = 0.12;
const WALL_GAP = 0.05;
const SIDE_ROOM = 1.25; // In radii: seen from above the centre, a die at the side leans over the edge.
const MOST_ROUNDS = 400;
const NATURAL_TURN = 0.2; // Numbers a little askew still read well, and look thrown rather than placed.

// A D6 reads well from any side, so it stays as it fell.
const leewayFor = (kind) => (kind === 'd6' ? Math.PI : NATURAL_TURN);

const clamp = (value, lowest, highest) => Math.min(Math.max(value, lowest), highest);

function keepInside(position, radius, floor) {
  position.x = clamp(position.x, floor.left + radius * SIDE_ROOM, floor.right - radius * SIDE_ROOM);
  position.z = clamp(position.z, floor.far + radius * FAR_ROOM, floor.near - radius - WALL_GAP);
}

// Distance between two dice as the player sees it, and the way out when they are too close.
export function measureCrowding(position, radius, other, otherRadius) {
  const x = position.x - other.x;
  const z = (position.z - other.z) * DEPTH_ON_SCREEN;
  const distance = Math.hypot(x, z);
  const direction = distance > 1e-3 ? { x: x / distance, z: z / distance } : { x: 1, z: 0 };
  return { direction, overlap: radius + otherRadius + GAP - distance };
}

function separate(places, radii) {
  let hasMoved = false;
  for (let first = 0; first < places.length; first += 1) {
    for (let second = first + 1; second < places.length; second += 1) {
      const { direction, overlap } = measureCrowding(places[first], radii[first], places[second], radii[second]);
      if (overlap <= 1e-3) continue;
      const push = overlap / 2;
      places[first].x += direction.x * push;
      places[first].z += (direction.z * push) / DEPTH_ON_SCREEN;
      places[second].x -= direction.x * push;
      places[second].z -= (direction.z * push) / DEPTH_ON_SCREEN;
      hasMoved = true;
    }
  }
  return hasMoved;
}

function straighten(kind, orientation) {
  const flat = layFlat(kind, orientation);
  const turn = uprightTurn(kind, flat);
  const leeway = leewayFor(kind);
  return new Quaternion().setFromAxisAngle(UP, turn - clamp(turn, -leeway, leeway)).multiply(flat);
}

// Where each die ends: on the face it already shows, flat, inside the tray, apart and easy to read.
export function arrangeDice(kinds, poses, floor) {
  const radii = kinds.map((kind) => getSolid(kind).radius);
  const places = poses.map(({ position }, index) => new Vector3(position.x, getSolid(kinds[index]).restHeight, position.z));
  for (let round = 0, isCrowded = true; isCrowded && round < MOST_ROUNDS; round += 1) {
    isCrowded = separate(places, radii);
    places.forEach((place, index) => keepInside(place, radii[index], floor));
  }
  return places.map((position, index) => ({ position, orientation: straighten(kinds[index], poses[index].orientation) }));
}
