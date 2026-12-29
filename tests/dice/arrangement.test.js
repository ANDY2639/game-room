import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { arrangeDice } from '../../www/games/dice/src/arrangement.js';
import { KINDS, listValues } from '../../www/games/dice/src/kinds.js';
import { getSolid, readValue, turnToShow } from '../../www/games/dice/src/solids.js';
import { createView } from '../../www/games/dice/src/view.js';

const ASPECT = 886 / 351;

function createCamera({ camera: { fieldOfView, position, target } }) {
  const camera = new PerspectiveCamera(fieldOfView, ASPECT, 0.1, 500);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  return camera;
}

describe('arranged dice', () => {
  it('are seen whole, even when they stop in a corner', () => {
    for (const { id } of KINDS) {
      const view = createView(1, ASPECT);
      const camera = createCamera(view);
      const { left, right, near, far } = view.floor;
      for (const [x, z] of [[left, near], [right, near], [left, far], [right, far]]) {
        const [{ position, orientation }] = arrangeDice([id], [{ position: new Vector3(x, 0, z), orientation: turnToShow(id, listValues(id)[0]) }], view.floor);
        for (const vertex of getSolid(id).vertices) {
          const seen = vertex.clone().applyQuaternion(orientation).add(position).project(camera);
          assert.ok(Math.abs(seen.x) <= 1 && Math.abs(seen.y) <= 1, `${id}: ${seen.x}, ${seen.y}`);
        }
      }
    }
  });

  // A D4 is read by its top corner, not by a face.
  for (const { id } of KINDS.filter((kind) => kind.id !== 'd4')) {
    it(`show the result of a ${id} on the face that looks most at the player`, () => {
      const view = createView(1, ASPECT);
      const toPlayer = new Vector3(...view.camera.position).normalize();
      for (const value of listValues(id)) {
        const [{ orientation }] = arrangeDice([id], [{ position: new Vector3(), orientation: turnToShow(id, value) }], view.floor);
        const facing = (face) => face.normal.clone().applyQuaternion(orientation).dot(toPlayer);
        const closest = getSolid(id).faces.reduce((best, face) => (facing(face) > facing(best) ? face : best));
        assert.equal(closest.value, readValue(id, orientation).value);
      }
    });
  }
});
