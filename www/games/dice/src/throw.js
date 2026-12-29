import { Body, ContactMaterial, ConvexPolyhedron, Material, Plane, Sphere, Vec3, World } from 'cannon-es';
import { Quaternion, Vector3 } from 'three';
import { arrangeDice, keepInside, measureCrowding } from './arrangement.js';
import { getSolid, readValue } from './solids.js';

export const STEP_TIME = 1 / 120;

// All in steps, so that rounding never adds one. Whatever still moves at the limit is laid on the face it is closest to.
const secondsToSteps = (seconds) => Math.round(seconds / STEP_TIME);
const ROLL_LIMIT = secondsToSteps(2.5);
const GLIDE_LENGTH = secondsToSteps(0.35);
const CALM_START = secondsToSteps(1);
const CALM_END = secondsToSteps(2);
export const LONGEST_THROW = (ROLL_LIMIT + GLIDE_LENGTH) * STEP_TIME;

const GRAVITY = -45;
const DIE_GROUP = 1;
const FELT_GROUP = 2;
const WALL_GROUP = 4;
const LEFT_WALL_GROUP = 8;
const KNOCK_GROUP = 16;

// Dice knock into each other and the walls as balls: it costs a budget tablet far less than comparing
// every edge of two D20, and a ball never leans on or stacks over another one.
const KNOCK_SIZE = 0.95;

const ENTRY_SPEED = 5;
const CENTERING = 16;
const SPREADING = 40;
const ROLLING_DRAG = { early: 0.6, late: 0.995 };
const STILL_SPEED = 0.35;
const STILL_STEPS = 6;
const FLAT_ENOUGH = 0.05;

const randomBetween = (random, lowest, highest) => lowest + random() * (highest - lowest);

// Shoemake's method: every orientation is equally likely, which is what makes the dice fair.
function pickOrientation(random) {
  const [split, first, second] = [random(), random() * 2 * Math.PI, random() * 2 * Math.PI];
  const [low, high] = [Math.sqrt(1 - split), Math.sqrt(split)];
  return [low * Math.sin(first), low * Math.cos(first), high * Math.sin(second), high * Math.cos(second)];
}

function createHull(kind) {
  const { vertices, faces } = getSolid(kind);
  return new ConvexPolyhedron({
    vertices: vertices.map(({ x, y, z }) => new Vec3(x, y, z)),
    faces: faces.map(({ corners }) => corners),
    normals: faces.map(({ normal: { x, y, z } }) => new Vec3(x, y, z)),
  });
}

function createDie(kind, material) {
  const hull = createHull(kind);
  hull.collisionFilterGroup = DIE_GROUP;
  hull.collisionFilterMask = FELT_GROUP;
  const ball = new Sphere(getSolid(kind).radius * KNOCK_SIZE);
  ball.collisionFilterGroup = KNOCK_GROUP;
  ball.collisionFilterMask = KNOCK_GROUP | WALL_GROUP;
  const body = new Body({ mass: 1, material, angularDamping: 0.2, linearDamping: 0.05 });
  body.addShape(hull);
  body.addShape(ball);
  return body;
}

// As from a hand: together, a little above the felt, each with its own speed and spin.
function launch(body, index, { floor, lanes, random }) {
  const width = floor.right - floor.left;
  const depth = floor.near - floor.far;
  const row = Math.floor(index / lanes);
  const lane = ((index % lanes) + 0.5) / lanes - 0.5;
  body.position.set(floor.left - 2.4 - row * 2.2, randomBetween(random, 1.6, 2.6), lane * depth * 0.55 + randomBetween(random, -0.3, 0.3));
  keepInside(body.position, body.boundingRadius, [floor.walls.far]);
  body.quaternion.set(...pickOrientation(random));
  const speed = width * randomBetween(random, 0.95, 1.25) + row * 2;
  body.velocity.set(speed, randomBetween(random, -2, 3), -lane * depth * 0.3 + randomBetween(random, -2, 2));
  body.angularVelocity.set(randomBetween(random, -9, 9), randomBetween(random, -9, 9), -randomBetween(random, 6, 18));
}

// In cannon-es a plane faces its own z axis.
function createPlane(material, group, { normal, constant }) {
  const plane = new Plane();
  plane.collisionFilterGroup = group;
  const facing = new Vec3(normal.x, normal.y, normal.z);
  const body = new Body({ mass: 0, material, shape: plane, position: facing.scale(-constant) });
  body.quaternion.setFromVectors(new Vec3(0, 0, 1), facing);
  return body;
}

function createTray(material, { left, ...otherWalls }) {
  const felt = createPlane(material, FELT_GROUP, { normal: new Vec3(0, 1, 0), constant: 0 });
  const walls = Object.values(otherWalls).map((wall) => createPlane(material, WALL_GROUP, wall));
  return { felt, walls: [...walls, createPlane(material, LEFT_WALL_GROUP, left)] };
}

function createWorld(dice, { felt, walls }, dieMaterial, trayMaterial) {
  const world = new World({ gravity: new Vec3(0, GRAVITY, 0) });
  world.solver.iterations = 8;
  world.addContactMaterial(new ContactMaterial(dieMaterial, trayMaterial, { friction: 0.32, restitution: 0.42 }));
  world.addContactMaterial(new ContactMaterial(dieMaterial, dieMaterial, { friction: 0.1, restitution: 0.55 }));
  for (const body of [felt, ...walls, ...dice]) world.addBody(body);
  return world;
}

const readPose = ({ position, quaternion }) => ({
  position: new Vector3().copy(position),
  orientation: new Quaternion().copy(quaternion),
});

const smooth = (progress) => progress * progress * (3 - 2 * progress);

export const blendPoses = (from, to, progress) => ({
  position: from.position.clone().lerp(to.position, progress),
  orientation: from.orientation.clone().slerp(to.orientation, progress),
});

export function createThrow({ kinds, floor, random }) {
  const dieMaterial = new Material('die');
  const trayMaterial = new Material('tray');
  const tray = createTray(trayMaterial, floor.walls);
  const dice = kinds.map((kind) => createDie(kind, dieMaterial));
  const world = createWorld(dice, tray, dieMaterial, trayMaterial);
  const radii = kinds.map((kind) => getSolid(kind).radius);
  const lanes = Math.max(1, Math.min(kinds.length, Math.floor((floor.near - floor.far) / 2.6)));
  const stillSteps = kinds.map(() => 0);

  let impacts = [];
  let stepCount = 0;
  let glide = null;
  let poses;

  dice.forEach((body, index) => {
    launch(body, index, { floor, lanes, random });
    body.addEventListener('collide', ({ body: other, contact }) => {
      const strength = Math.abs(contact.getImpactVelocityAlongNormal());
      const isKnock = dice.includes(other);
      // Both dice hear about the same knock: only one of them tells.
      if (isKnock && dice.indexOf(other) < index) return;
      const surface = isKnock ? 'die' : other === tray.felt ? 'felt' : 'wall';
      impacts.push({ surface, strength, position: new Vector3().copy(body.position) });
    });
  });
  poses = dice.map(readPose);

  const isLow = (body, index) => body.position.y < radii[index] * 1.15;

  // The left wall lets the dice in and never out. On the way in, no knock turns a die back.
  const bringIn = (body) => {
    const [, ball] = body.shapes;
    if (ball.collisionFilterMask & LEFT_WALL_GROUP) return;
    if (floor.walls.left.distanceToPoint(body.position) > ball.radius) ball.collisionFilterMask |= LEFT_WALL_GROUP;
    else body.velocity.x = Math.max(body.velocity.x, ENTRY_SPEED);
  };

  // Once most of the energy is gone the dice are left alone, or they would never lie still.
  const calm = () => Math.min(Math.max((stepCount - CALM_START) / (CALM_END - CALM_START), 0), 1);

  const steer = (body, index) => {
    const force = { x: -body.position.x * CENTERING, z: -body.position.z * CENTERING };
    dice.forEach((other, otherIndex) => {
      if (other === body) return;
      const { direction, overlap } = measureCrowding(body.position, radii[index], other.position, radii[otherIndex]);
      if (overlap <= 0) return;
      force.x += direction.x * overlap * SPREADING;
      force.z += direction.z * overlap * SPREADING;
    });
    body.force.x += force.x * (1 - calm());
    body.force.z += force.z * (1 - calm());
  };

  const settle = (body, index) => {
    const drag = ROLLING_DRAG.early + (ROLLING_DRAG.late - ROLLING_DRAG.early) * calm();
    body.angularDamping = isLow(body, index) ? drag : 0.2;
    body.linearDamping = isLow(body, index) ? drag : 0.05;
    const isSlow = body.velocity.length() < STILL_SPEED && body.angularVelocity.length() < STILL_SPEED * 2;
    stillSteps[index] = isSlow ? stillSteps[index] + 1 : 0;
    if (stillSteps[index] < STILL_STEPS || isFlat(body, index)) return;
    // Cocked: a tap in a random direction, and chance decides again.
    body.velocity.set(randomBetween(random, -2, 2), 6, randomBetween(random, -2, 2));
    body.angularVelocity.set(randomBetween(random, -8, 8), randomBetween(random, -8, 8), randomBetween(random, -8, 8));
    stillSteps[index] = 0;
  };

  const isFlat = (body, index) => readValue(kinds[index], body.quaternion).tilt < FLAT_ENOUGH && isLow(body, index);

  const roll = () => {
    dice.forEach((body, index) => {
      bringIn(body);
      if (isLow(body, index)) steer(body, index);
    });
    world.step(STEP_TIME);
    dice.forEach(settle);
    poses = dice.map(readPose);
    const areStill = stillSteps.every((steps) => steps >= STILL_STEPS);
    if (areStill || stepCount >= ROLL_LIMIT) glide = { from: poses, to: arrangeDice(kinds, poses, floor), start: stepCount };
  };

  const glideIntoPlace = () => {
    const progress = (stepCount - glide.start) / GLIDE_LENGTH;
    poses = glide.from.map((from, index) => blendPoses(from, glide.to[index], smooth(progress)));
  };

  return {
    get poses() { return poses; },
    get isOver() { return glide !== null && stepCount >= glide.start + GLIDE_LENGTH; },
    advance() {
      if (this.isOver) return;
      stepCount += 1;
      if (glide) glideIntoPlace();
      else roll();
    },
    takeImpacts() {
      const taken = impacts;
      impacts = [];
      return taken;
    },
  };
}
