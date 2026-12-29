import { Quaternion, Vector3 } from 'three';
import { listValues } from './kinds.js';

const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);
const GOLDEN = (1 + Math.sqrt(5)) / 2;
const SIGNS = [-1, 1];
const EPSILON = 1e-6;

// Radius of the sphere around each solid. A D6 of this size looks as big as the rest.
const RADII = { d4: 1.18, d6: 1.06, d8: 1.12, d10: 1.12, d12: 1.08, d20: 1.12, d100: 1.12 };

const rotations = (x, y, z) => [[x, y, z], [z, x, y], [y, z, x]];
const cube = SIGNS.flatMap((x) => SIGNS.flatMap((y) => SIGNS.map((z) => [x, y, z])));

// Pentagonal trapezohedron: two poles and a zigzag belt whose height keeps each kite flat.
function createKites() {
  const pole = 1.05;
  const cosine = Math.cos(Math.PI / 5);
  const beltHeight = (pole * (1 - cosine)) / (1 + cosine);
  const belt = Array.from({ length: 10 }, (_, index) => {
    const angle = (index * Math.PI) / 5;
    return [Math.cos(angle), index % 2 ? beltHeight : -beltHeight, Math.sin(angle)];
  });
  return [[0, pole, 0], [0, -pole, 0], ...belt];
}

const CORNERS = {
  d4: () => [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
  d6: () => cube,
  d8: () => SIGNS.flatMap((sign) => rotations(sign, 0, 0)),
  d10: createKites,
  d12: () => [...cube, ...SIGNS.flatMap((a) => SIGNS.flatMap((b) => rotations(a / GOLDEN, 0, b * GOLDEN)))],
  d20: () => SIGNS.flatMap((a) => SIGNS.flatMap((b) => rotations(0, a, b * GOLDEN))),
  d100: createKites,
};

function createVertices(id) {
  const corners = CORNERS[id]().map((corner) => new Vector3(...corner));
  const scale = RADII[id] / Math.max(...corners.map((corner) => corner.length()));
  return corners.map((corner) => corner.multiplyScalar(scale));
}

// The plane through three corners is a face when every other corner is behind it.
function findFacePlanes(vertices) {
  const planes = [];
  const edge = new Vector3();
  for (const [i, first] of vertices.entries()) {
    for (const [j, second] of vertices.entries()) {
      for (let k = Math.max(i, j) + 1; k < vertices.length; k += 1) {
        const normal = second.clone().sub(first).cross(edge.copy(vertices[k]).sub(first));
        if (normal.length() < EPSILON) continue;
        const distance = normal.normalize().dot(first);
        const isFace = distance > EPSILON && vertices.every((vertex) => normal.dot(vertex) < distance + EPSILON);
        if (isFace && !planes.some((plane) => plane.normal.dot(normal) > 1 - EPSILON)) planes.push({ normal, distance });
      }
    }
  }
  return planes;
}

const angleAround = ({ center, up, right }, point) => {
  const arm = point.clone().sub(center);
  return Math.atan2(arm.dot(up), arm.dot(right));
};

// Lying on the felt, a die shows its upper face best with a corner towards the player, so numbers stand
// away from a corner. On the kites they stand towards the pole, the corner farthest along the axis.
function findUpPoint(id, corners, center) {
  if (id === 'd6') return corners[0].clone().add(corners[1]).multiplyScalar(0.5);
  if (id === 'd10' || id === 'd100') return corners.reduce((top, corner) => (Math.abs(corner.y) > Math.abs(top.y) ? corner : top));
  return center.clone().multiplyScalar(2).sub(corners[0]);
}

function createFace(id, vertices, { normal, distance }) {
  const center = normal.clone().multiplyScalar(distance);
  const indexes = [...vertices.keys()].filter((index) => normal.dot(vertices[index]) > distance - EPSILON);
  const anyFrame = createFrame(normal, center, vertices[indexes[0]]);
  const corners = indexes.sort((a, b) => angleAround(anyFrame, vertices[a]) - angleAround(anyFrame, vertices[b]));
  return { corners, normal, ...createFrame(normal, center, findUpPoint(id, corners.map((index) => vertices[index]), center)) };
}

function createFrame(normal, center, upPoint) {
  const up = upPoint.clone().sub(center).normalize();
  return { center, up, right: up.clone().cross(normal) };
}

const isOpposite = (face, other) => face.normal.dot(other.normal) < EPSILON - 1;

// Opposite faces share the lowest and highest number left, as in real dice; swapping sides spreads the high ones.
function assignValues(faces, values) {
  const pending = [...faces];
  const remaining = [...values];
  for (let isSwapped = false; pending.length; isSwapped = !isSwapped) {
    const face = pending.shift();
    const oppositeIndex = pending.findIndex((other) => isOpposite(face, other));
    const pair = [remaining.shift(), remaining.pop()];
    if (isSwapped) pair.reverse();
    face.value = pair[0];
    pending.splice(oppositeIndex, 1)[0].value = pair[1];
  }
}

// A D4 has no face on top: the result is the corner that points up, so each face stands for the corner across.
function assignCornerValues(faces, vertices, values) {
  faces.forEach((face, index) => { face.value = values[index]; });
  const valueAcross = (corner) => faces.find(({ normal }) => normal.dot(vertices[corner]) < 0).value;
  for (const face of faces) face.cornerValues = face.corners.map(valueAcross);
}

function createSolid(id) {
  const vertices = createVertices(id);
  const faces = findFacePlanes(vertices).map((plane) => createFace(id, vertices, plane));
  if (id === 'd4') assignCornerValues(faces, vertices, listValues(id));
  else assignValues(faces, listValues(id));
  return { vertices, faces, radius: RADII[id], restHeight: faces[0].center.length(), resultSide: id === 'd4' ? DOWN : UP };
}

const solids = new Map();

export function getSolid(id) {
  if (!solids.has(id)) solids.set(id, createSolid(id));
  return solids.get(id);
}

function findResultFace({ faces, resultSide }, orientation) {
  const side = resultSide.clone().applyQuaternion(orientation.clone().invert());
  return faces.reduce((best, face) => (face.normal.dot(side) > best.normal.dot(side) ? face : best));
}

const toQuaternion = ({ x, y, z, w }) => new Quaternion(x, y, z, w);

export function readValue(id, orientation) {
  const solid = getSolid(id);
  const turn = toQuaternion(orientation);
  const face = findResultFace(solid, turn);
  return { value: face.value, tilt: face.normal.clone().applyQuaternion(turn).angleTo(solid.resultSide) };
}

// The same die laid perfectly flat on the face it was already closest to.
export function layFlat(id, orientation) {
  const solid = getSolid(id);
  const turn = toQuaternion(orientation);
  const normal = findResultFace(solid, turn).normal.clone().applyQuaternion(turn);
  return new Quaternion().setFromUnitVectors(normal, solid.resultSide).multiply(turn);
}

export function turnToShow(id, value) {
  const { faces, resultSide } = getSolid(id);
  return new Quaternion().setFromUnitVectors(faces.find((face) => face.value === value).normal, resultSide);
}

const angleFromAway = ({ x, z }) => Math.atan2(-x, -z);
const wrapAngle = (angle, period) => angle - period * Math.round(angle / period);

// Which way each die should face so that a player reads it straight, and how often that repeats in a full turn.
function findReadingDirection(id, solid, orientation) {
  const face = findResultFace(solid, orientation);
  if (id === 'd4') {
    const inView = solid.faces.find((other) => other !== face);
    return { direction: inView.normal.clone().negate(), period: (2 * Math.PI) / 3 };
  }
  return { direction: face.up, period: id === 'd6' ? Math.PI / 2 : 2 * Math.PI };
}

// Angle to turn the die where it lies, around the vertical, for its number to read the right way up.
export function uprightTurn(id, orientation) {
  const turn = toQuaternion(orientation);
  const { direction, period } = findReadingDirection(id, getSolid(id), turn);
  return wrapAngle(-angleFromAway(direction.clone().applyQuaternion(turn)), period);
}
