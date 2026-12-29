import { element } from '../../../shared/dom.js';
import { faceLabel, getKind, pickValue } from './kinds.js';

const wait = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); });

function createTile(document, { kind, value }) {
  const { color, ink } = getKind(kind);
  return element(document, 'span', { className: 'grid size-18 place-items-center font-display text-4xl font-normal data-highlighted:outline-6 data-highlighted:outline-mango roomy:size-24 roomy:text-5xl', style: `background:${color};color:${ink}`, text: faceLabel(value), 'data-die': '' });
}

// Stands in for the 3D tray on a device that cannot draw it. Same methods, plain tiles.
export function createFlatStage(container, { random, rollTime = 500 }) {
  const document = container.ownerDocument;
  const tiles = element(document, 'div', { className: 'flex flex-wrap items-center justify-center gap-3' });
  container.removeAttribute('role'); // No longer a picture: it has text to read.
  container.replaceChildren(element(document, 'div', { className: 'grid size-full content-center justify-items-center gap-4 p-6 text-center' }, [
    tiles,
    element(document, 'p', { text: 'Este equipo no puede mostrar los dados en 3D, pero puedes lanzarlos igual.' }),
  ]));

  const showDice = (dice) => tiles.replaceChildren(...dice.map((die) => createTile(document, die)));

  return {
    showDice,
    highlight(indexes) {
      for (const index of indexes) tiles.children[index].setAttribute('data-highlighted', '');
    },
    async throwDice(kinds) {
      const dice = kinds.map((kind) => ({ kind, value: pickValue(kind, random) }));
      tiles.replaceChildren();
      await wait(rollTime);
      showDice(dice);
      return dice;
    },
  };
}
