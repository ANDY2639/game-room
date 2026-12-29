import { CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';

const SPLASH_COUNT = 8;
const SPLASH_LENGTH = 0.45;
const DROP_COUNT = 7;
const SPLASH_COLOR = '#ffd9a0';

const GLOWS = [{ color: '#ffc145', opacity: 0.4, size: 1.62, height: 0.02 }, { color: '#fff6e0', opacity: 0.5, size: 1.36, height: 0.03 }];
const GLOW_LENGTH = 2.4;

const createFlatMaterial = (color) => new MeshBasicMaterial({ color, transparent: true, depthWrite: false });

function createSplash(ringShape, dropShape) {
  const material = createFlatMaterial(SPLASH_COLOR);
  const ring = new Mesh(ringShape, material);
  ring.rotation.x = -Math.PI / 2;
  const drops = Array.from({ length: DROP_COUNT }, () => new Mesh(dropShape, material));
  const group = new Group().add(ring, ...drops);
  group.visible = false;

  const place = (progress, size) => {
    material.opacity = 0.75 * (1 - progress);
    ring.scale.setScalar(size * (0.5 + 1.5 * progress));
    drops.forEach((drop, index) => {
      const angle = (index * 2 * Math.PI) / DROP_COUNT;
      const reach = size * (0.7 + 1.7 * progress);
      drop.position.set(Math.cos(angle) * reach, 0.1 + size * 4 * progress * (1 - progress), Math.sin(angle) * reach);
      drop.scale.setScalar(size * (1 - progress * 0.6));
    });
  };
  return { group, place };
}

// A ring and some drops that jump from the felt where a die lands hard.
export function createSplashes(scene, animator) {
  const [ringShape, dropShape] = [new RingGeometry(0.85, 1, 32), new CircleGeometry(0.13, 10)];
  dropShape.rotateX(-Math.PI / 4);
  const splashes = Array.from({ length: SPLASH_COUNT }, () => createSplash(ringShape, dropShape));
  scene.add(...splashes.map(({ group }) => group));

  return {
    splash({ x, z }, strength) {
      const free = splashes.find(({ group }) => !group.visible);
      if (!free) return;
      const { group, place } = free;
      const size = 0.55 + Math.min(strength / 16, 1) * 0.55;
      let age = 0;
      group.position.set(x, 0.04, z);
      group.visible = true;
      animator.animate((seconds) => {
        age += seconds;
        group.visible = age < SPLASH_LENGTH;
        place(Math.min(age / SPLASH_LENGTH, 1), size);
        return group.visible;
      });
    },
  };
}

// Light on the felt under the dice that are alike. It swells and breathes slowly, never blinks.
export function createGlow(scene, animator, { isStill }) {
  const shape = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const materials = GLOWS.map(({ color }) => createFlatMaterial(color));
  let group = null;

  const place = (age) => {
    const swell = Math.min(age / 0.35, 1);
    const breath = age < GLOW_LENGTH ? 0.12 * Math.sin((age / GLOW_LENGTH) * 4 * Math.PI) : 0;
    materials.forEach((material, index) => { material.opacity = GLOWS[index].opacity * swell * (1 + breath); });
    group.children.forEach((disc) => disc.scale.setScalar(disc.userData.size * (0.6 + 0.4 * swell + breath / 2)));
  };

  const clear = () => {
    if (group) scene.remove(group);
    group = null;
  };

  return {
    clear,
    lightUp(places) {
      clear();
      const shown = new Group();
      for (const { x, z, radius } of places) {
        GLOWS.forEach(({ size, height }, index) => {
          const disc = new Mesh(shape, materials[index]);
          disc.position.set(x, height, z);
          disc.userData.size = radius * size;
          shown.add(disc);
        });
      }
      group = shown;
      scene.add(group);
      let age = isStill() ? GLOW_LENGTH : 0;
      animator.animate((seconds) => {
        if (group !== shown) return false;
        age += seconds;
        place(age);
        return age < GLOW_LENGTH;
      });
    },
  };
}
