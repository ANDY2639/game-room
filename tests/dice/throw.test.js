import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MAX_DICE } from '../../www/games/dice/src/dice-set.js';
import { KINDS, listValues } from '../../www/games/dice/src/kinds.js';
import { getSolid, readValue, uprightTurn } from '../../www/games/dice/src/solids.js';
import { LONGEST_THROW, STEP_TIME, createThrow } from '../../www/games/dice/src/throw.js';
import { createView } from '../../www/games/dice/src/view.js';
import { createCamera, measureGaps } from './camera.js';
import { createSeededRandom } from './seeded-random.js';

const TABLET = 906 / 371;
const PHONE = 338 / 432;
const MIXED = [...KINDS.map(({ id }) => id), 'd6', 'd6', 'd20'];

function play(kinds, seed, aspect = TABLET) {
  const { floor } = createView(kinds.length, aspect);
  const roll = createThrow({ kinds, floor, random: createSeededRandom(seed) });
  const start = roll.poses.map(({ position }) => ({ ...position }));
  const impacts = [];
  let steps = 0;
  while (!roll.isOver) {
    roll.advance();
    impacts.push(...roll.takeImpacts());
    steps += 1;
    assert.ok(steps * STEP_TIME <= LONGEST_THROW + 1e-6, `seed ${seed} never ends`);
  }
  return { floor, start, impacts, seconds: steps * STEP_TIME, poses: roll.poses };
}

const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function assertWellLaid(kinds, { floor, poses }, seed) {
  poses.forEach(({ position, orientation }, index) => {
    const kind = kinds[index];
    const { radius, restHeight } = getSolid(kind);
    const reading = readValue(kind, orientation);
    assert.ok(listValues(kind).includes(reading.value));
    assert.ok(reading.tilt < 1e-3, `seed ${seed}: ${kind} leans ${reading.tilt}`);
    assert.ok(Math.abs(position.y - restHeight) < 1e-3, `seed ${seed}: ${kind} is not on the felt`);
    assert.ok(position.x - radius >= floor.left && position.x + radius <= floor.right, `seed ${seed}: ${kind} is out sideways`);
    assert.ok(position.z - radius >= floor.far && position.z + radius <= floor.near, `seed ${seed}: ${kind} is out front or back`);
    for (let other = index + 1; other < poses.length; other += 1) {
      assert.ok(flatDistance(position, poses[other].position) >= radius + getSolid(kinds[other]).radius, `seed ${seed}: dice ${index} and ${other} overlap`);
    }
  });
}

describe('a throw', () => {
  const sets = [...KINDS.map(({ id }) => [id]), ['d6', 'd6'], MIXED, Array(MAX_DICE).fill('d20')];
  for (const kinds of sets) {
    it(`ends in time with ${kinds.join(', ')} flat, inside the tray and apart`, () => {
      for (const aspect of [TABLET, PHONE]) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const result = play(kinds, seed, aspect);
          assertWellLaid(kinds, result, seed);
          assert.ok(result.seconds >= 1, `seed ${seed} took ${result.seconds} s`);
        }
      }
    });
  }

  it('comes in from the left edge', () => {
    const { start, floor } = play(MIXED, 3);
    for (const { x, y } of start) assert.ok(x < floor.left && y > 0);
  });

  it('leaves the numbers of every die close to upright', () => {
    const { poses } = play(['d20', 'd8', 'd4', 'd10'], 5);
    poses.forEach(({ orientation }, index) => assert.ok(Math.abs(uprightTurn(['d20', 'd8', 'd4', 'd10'][index], orientation)) < 0.3));
  });

  it('tells where and how hard the dice hit the felt and each other', () => {
    const surfaces = new Set();
    for (let seed = 1; seed <= 5; seed += 1) {
      for (const { surface, strength, position } of play(MIXED, seed).impacts) {
        assert.ok(strength > 0 && Number.isFinite(position.x + position.z));
        surfaces.add(surface);
      }
    }
    assert.ok(surfaces.has('felt') && surfaces.has('die'));
  });

  it('never repeats itself with another start', () => {
    const [{ poses: [first] }, { poses: [second] }] = [play(['d6'], 1), play(['d6'], 2)];
    assert.notDeepEqual({ ...first.position }, { ...second.position });
  });

  it('never moves dice that lie still once it is over', () => {
    const { floor } = createView(1, TABLET);
    const roll = createThrow({ kinds: ['d6'], floor, random: createSeededRandom(4) });
    while (!roll.isOver) roll.advance();
    const last = { ...roll.poses[0].position };
    roll.advance();
    assert.deepEqual({ ...roll.poses[0].position }, last);
  });
});

describe('the invisible margin', () => {
  const ASPECTS = { tablet: TABLET, phone: PHONE, 'upright tablet': 0.8, 'very wide': 4 };
  const SETS = { 'one die': ['d6'], 'two dice': ['d6', 'd6'], 'mixed dice': MIXED, 'all the dice': Array(MAX_DICE).fill('d20') };
  const SMALLEST_GAP = 0.02; // Of the screen height: more than the shade painted along the frame.
  const ENTERED_GAP = 0.05; // Where the invisible walls stand: a die this far from the left has come in.

  // Follows every die from the moment it has come in, and calls back with its narrowest gap.
  function watchGaps(kinds, seed, aspect, handleGap) {
    const view = createView(kinds.length, aspect);
    const camera = createCamera(view, aspect);
    const roll = createThrow({ kinds, floor: view.floor, random: createSeededRandom(seed) });
    const hasEntered = kinds.map(() => false);
    while (!roll.isOver) {
      roll.advance();
      roll.poses.forEach((pose, index) => {
        const gaps = measureGaps(camera, kinds[index], pose);
        hasEntered[index] ||= gaps.left >= ENTERED_GAP;
        if (hasEntered[index]) handleGap(Math.min(...Object.values(gaps)), index);
      });
    }
  }

  for (const [setName, kinds] of Object.entries(SETS)) {
    for (const [screenName, aspect] of Object.entries(ASPECTS)) {
      it(`keeps ${setName} off every edge until they stop, on a ${screenName}`, () => {
        for (let seed = 1; seed <= 12; seed += 1) {
          watchGaps(kinds, seed, aspect, (gap, index) => {
            assert.ok(gap >= SMALLEST_GAP, `seed ${seed}: ${kinds[index]} ${index} is ${gap} from the edge`);
          });
        }
      });

      it(`has ${setName} inside well before the end, on a ${screenName}`, () => {
        for (let seed = 1; seed <= 12; seed += 1) {
          const view = createView(kinds.length, aspect);
          const camera = createCamera(view, aspect);
          const roll = createThrow({ kinds, floor: view.floor, random: createSeededRandom(seed) });
          for (let step = 0; step * STEP_TIME < 1.5 && !roll.isOver; step += 1) roll.advance();
          roll.poses.forEach((pose, index) => {
            const { left } = measureGaps(camera, kinds[index], pose);
            assert.ok(left >= SMALLEST_GAP, `seed ${seed}: ${kinds[index]} ${index} is ${left} from the left edge`);
          });
        }
      });
    }
  }
});

describe('fairness', () => {
  // Chi-squared at p = 0.001: an honest die fails once in a thousand sets of throws, and the seeds never change.
  const LIMITS = { 4: 16.27, 6: 20.52, 8: 24.32, 10: 27.88, 12: 31.26, 20: 43.82 };
  const THROWS = 60;

  for (const { id, sides } of KINDS) {
    it(`gives every face of a ${id} its share`, () => {
      const counts = new Map(listValues(id).map((value) => [value, 0]));
      const kinds = Array(MAX_DICE).fill(id);
      for (let seed = 1; seed <= THROWS; seed += 1) {
        for (const { orientation } of play(kinds, seed * 101).poses) {
          const { value } = readValue(id, orientation);
          counts.set(value, counts.get(value) + 1);
        }
      }
      const expected = (THROWS * MAX_DICE) / sides;
      const chiSquared = [...counts.values()].reduce((total, count) => total + (count - expected) ** 2 / expected, 0);
      assert.ok(chiSquared < LIMITS[sides], `${chiSquared}: ${[...counts.values()]}`);
    });
  }
});
