import { PerspectiveCamera } from 'three';
import { getSolid } from '../../www/games/dice/src/solids.js';

export function createCamera({ camera: { fieldOfView, position, target } }, aspect) {
  const camera = new PerspectiveCamera(fieldOfView, aspect, 0.1, 500);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  return camera;
}

// Room left between a die and each edge of the screen, as a share of the screen height. Negative when it crosses.
export function measureGaps(camera, kind, { position, orientation }) {
  const gaps = { left: Infinity, right: Infinity, near: Infinity, far: Infinity };
  for (const vertex of getSolid(kind).vertices) {
    const { x, y } = vertex.clone().applyQuaternion(orientation).add(position).project(camera);
    gaps.left = Math.min(gaps.left, ((1 + x) / 2) * camera.aspect);
    gaps.right = Math.min(gaps.right, ((1 - x) / 2) * camera.aspect);
    gaps.near = Math.min(gaps.near, (1 + y) / 2);
    gaps.far = Math.min(gaps.far, (1 - y) / 2);
  }
  return gaps;
}
