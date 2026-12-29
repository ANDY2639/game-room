import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Vector3 } from 'three';
import { MAX_DICE } from '../../www/games/dice/src/dice-set.js';
import { createView } from '../../www/games/dice/src/view.js';
import { createCamera } from './camera.js';

const ASPECTS = { tablet: 886 / 351, phone: 318 / 400, 'upright tablet': 0.8, 'very wide': 4 };

const project = (view, aspect, point) => new Vector3(...point).project(createCamera(view, aspect));

// Width on the screen of a die of radius 1 in the middle of the tray, as a share of the shorter side.
function measureDie(count, aspect) {
  const view = createView(count, aspect);
  const [left, right] = [-1, 1].map((x) => project(view, aspect, [x, view.camera.target[1], 0]).x);
  return ((right - left) / 2) * Math.max(aspect, 1);
}

describe('view of the tray', () => {
  for (const [name, aspect] of Object.entries(ASPECTS)) {
    it(`keeps the whole floor on screen, on a ${name}`, () => {
      for (const count of [1, 2, 5, MAX_DICE]) {
        const view = createView(count, aspect);
        const { left, right, near, far } = view.floor;
        for (const corner of [[left, 0, near], [right, 0, near], [left, 0, far], [right, 0, far]]) {
          const { x, y } = project(view, aspect, corner);
          assert.ok(Math.abs(x) <= 1.001 && Math.abs(y) <= 1.001, `${count} dice: ${x}, ${y}`);
        }
      }
    });
  }

  it('leaves plenty of felt around the dice, which stay big enough to read', () => {
    for (const [name, aspect] of Object.entries(ASPECTS)) {
      const share = measureDie(1, aspect);
      assert.ok(share > 0.36 && share < 0.42, `one die takes ${share} of a ${name}`);
    }
    const share = measureDie(MAX_DICE, ASPECTS.tablet);
    assert.ok(share > 0.22 && share < 0.27, `each of ${MAX_DICE} dice takes ${share}`);
  });

  it('shows bigger dice when there are few', () => {
    const height = (count) => createView(count, ASPECTS.tablet).floor.near - createView(count, ASPECTS.tablet).floor.far;
    assert.ok(height(1) < height(6) && height(6) < height(MAX_DICE));
  });
});
