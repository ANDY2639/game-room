import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { MAX_DICE } from '../../www/games/dice/src/dice-set.js';
import { createView } from '../../www/games/dice/src/view.js';

const ASPECTS = { tablet: 886 / 351, phone: 318 / 400, 'upright tablet': 0.8, 'very wide': 4 };

function project({ camera: { fieldOfView, position, target } }, aspect, point) {
  const camera = new PerspectiveCamera(fieldOfView, aspect, 0.1, 500);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  return new Vector3(...point).project(camera);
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

  it('shows bigger dice when there are few', () => {
    const height = (count) => createView(count, ASPECTS.tablet).floor.near - createView(count, ASPECTS.tablet).floor.far;
    assert.ok(height(1) < height(6) && height(6) < height(MAX_DICE));
  });
});
