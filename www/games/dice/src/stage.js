import { AmbientLight, DirectionalLight, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, Vector3, WebGLRenderer } from 'three';
import { createAnimator } from './animator.js';
import { arrangeDice } from './arrangement.js';
import { createDieMesh } from './die-model.js';
import { createGlow, createSplashes } from './effects.js';
import { createQuality } from './quality.js';
import { getSolid, readValue, turnToShow } from './solids.js';
import { STEP_TIME, createThrow } from './throw.js';
import { createView } from './view.js';

const LIGHT_DIRECTION = new Vector3(-0.35, 1, -0.3);
const SHADOW_SIZE = 1024;
const SPLASH_STRENGTH = 7;
const STILL_THROW_TIME = 300;
const GOLDEN_ANGLE = 2.4; // Spreads any number of new dice evenly around the centre.

function createRenderer(container) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.domElement.className = 'absolute inset-0 size-full';
  container.replaceChildren(renderer.domElement);
  return renderer;
}

function createLight() {
  const light = new DirectionalLight('#fff4e0', 2.1);
  light.castShadow = true;
  light.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  light.shadow.bias = -0.002;
  light.shadow.radius = 2;
  return light;
}

// The felt itself is painted by the page: here it only catches the shadows.
function createFelt() {
  const felt = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ color: '#2a0410', opacity: 0.55 }));
  felt.rotation.x = -Math.PI / 2;
  felt.receiveShadow = true;
  return felt;
}

function fitShadows(light, { left, right, near, far }) {
  const reach = Math.hypot(right - left, near - far) / 2 + 1;
  light.target.position.set(0, 0, (near + far) / 2);
  light.position.copy(LIGHT_DIRECTION).setLength(reach + 6).add(light.target.position);
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 2 * reach + 12 });
  light.shadow.camera.updateProjectionMatrix();
}

// Draws the tray and throws the dice on it. Fails where there is no WebGL.
export function createStage(container, { random, sounds, isStill }) {
  const renderer = createRenderer(container);
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const light = createLight();
  scene.add(createFelt(), new AmbientLight('#ffffff', 1.5), light, light.target);

  const quality = createQuality(globalThis.devicePixelRatio);
  const animator = createAnimator({ render: () => renderer.render(scene, camera), requestFrame: (callback) => requestAnimationFrame(callback) });
  const splashes = createSplashes(scene, animator);
  const glow = createGlow(scene, animator, { isStill });

  let items = []; // One per die: { kind, value, mesh, pose }.
  let floor;
  let isRolling = false;
  let litIndexes = [];

  const measureAspect = () => (container.clientWidth || 1) / (container.clientHeight || 1);

  const placeMeshes = (poses) => poses.forEach(({ position, orientation }, index) => {
    items[index].mesh.position.copy(position);
    items[index].mesh.quaternion.copy(orientation);
  });

  const lookAt = (diceCount) => {
    const view = createView(diceCount, measureAspect());
    ({ floor } = view);
    camera.fov = view.camera.fieldOfView;
    camera.aspect = measureAspect();
    camera.position.set(...view.camera.position);
    camera.lookAt(...view.camera.target);
    camera.updateProjectionMatrix();
    fitShadows(light, floor);
  };

  const lightDoubles = () => glow.lightUp(litIndexes.map((index) => ({ ...items[index].pose.position, radius: getSolid(items[index].kind).radius })));

  const settle = (poses) => {
    items.forEach((item, index) => { item.pose = poses[index]; });
    placeMeshes(poses);
    animator.requestRender();
  };

  const arrange = () => {
    lookAt(items.length);
    settle(arrangeDice(items.map(({ kind }) => kind), items.map(({ pose }) => pose), floor));
  };

  const createItem = ({ kind, value }, index) => {
    const mesh = createDieMesh(kind);
    scene.add(mesh);
    const reach = 1.2 * Math.sqrt(index);
    const position = new Vector3(Math.cos(index * GOLDEN_ANGLE) * reach, 0, Math.sin(index * GOLDEN_ANGLE) * reach);
    return { kind, value, mesh, pose: { position, orientation: turnToShow(kind, value) } };
  };

  const resize = () => {
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    if (!items.length || isRolling) return;
    arrange();
    if (litIndexes.length) lightDoubles();
  };

  const land = (poses) => {
    isRolling = false;
    sounds.setRollingSpeed(0);
    for (const [index, item] of items.entries()) item.value = readValue(item.kind, poses[index].orientation).value;
    settle(poses);
    // The tray may have changed size while the dice rolled.
    if (quality.lower() || camera.aspect !== measureAspect()) resize();
    return items.map(({ kind, value }) => ({ kind, value }));
  };

  const react = (impacts) => {
    for (const impact of impacts) {
      sounds.playImpact(impact);
      if (impact.surface === 'felt' && impact.strength > SPLASH_STRENGTH) splashes.splash(impact.position, impact.strength);
    }
  };

  const measureSpeed = (before, after, seconds) => {
    const distance = after.reduce((total, { position }, index) => total + position.distanceTo(before[index].position), 0);
    return distance / after.length / seconds;
  };

  const playThrow = (roll) => new Promise((resolve) => {
    let pending = 0;
    animator.animate((seconds) => {
      const before = roll.poses;
      quality.measure(seconds);
      for (pending += seconds; pending >= STEP_TIME && !roll.isOver; pending -= STEP_TIME) roll.advance();
      react(roll.takeImpacts());
      if (seconds > 0) sounds.setRollingSpeed(measureSpeed(before, roll.poses, seconds));
      placeMeshes(roll.poses);
      if (roll.isOver) resolve();
      return !roll.isOver;
    });
  });

  // For who prefers no motion: the same throw, seen only once it is over.
  const skipThrow = async (roll) => {
    while (!roll.isOver) roll.advance();
    sounds.playImpact(roll.takeImpacts().find(({ surface }) => surface === 'felt'));
    await new Promise((resolve) => { setTimeout(resolve, STILL_THROW_TIME); });
  };

  new ResizeObserver(resize).observe(container);
  renderer.domElement.addEventListener('webglcontextrestored', animator.requestRender);
  resize();

  return {
    // Dice that stay keep their place; only the new ones look for room.
    showDice(dice) {
      const leftovers = [...items];
      const take = ({ kind, value }) => {
        const index = leftovers.findIndex((item) => item.kind === kind && item.value === value);
        return index < 0 ? undefined : leftovers.splice(index, 1)[0];
      };
      litIndexes = [];
      glow.clear();
      items = dice.map((die, index) => take(die) ?? createItem(die, index));
      for (const { mesh } of leftovers) scene.remove(mesh);
      arrange();
    },
    highlight(indexes) {
      litIndexes = indexes;
      lightDoubles();
    },
    async throwDice(kinds) {
      isRolling = true;
      litIndexes = [];
      glow.clear();
      lookAt(kinds.length);
      const roll = createThrow({ kinds, floor, random });
      await (isStill() ? skipThrow(roll) : playThrow(roll));
      return land(roll.poses);
    },
  };
}
