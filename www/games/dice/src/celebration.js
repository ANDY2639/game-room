import { element } from '../../../shared/dom.js';
import { KINDS } from './kinds.js';

const LENGTH = 2600;
const CONFETTI_COUNT = 32;
const COLORS = KINDS.filter(({ id }) => id !== 'd100').map(({ color }) => color);

function createPiece(document, index, random) {
  // Kept to the sides, away from the numbers.
  const side = random() * 32;
  const left = index % 2 ? side : 100 - side;
  const style = `left:${left}%;top:${random() * 80}%;background:${COLORS[index % COLORS.length]};rotate:${random() * 180}deg;animation-delay:${random() * 0.3}s`;
  return element(document, 'i', { className: 'absolute h-2.5 w-3.5 animate-confetti', style });
}

// The burst, the rays and the confetti: styles show them while the tray says it is cheering.
export function createCelebration(tray, { random }) {
  const confetti = tray.querySelector('[data-confetti]');
  let timer;

  const stop = () => {
    clearTimeout(timer);
    tray.removeAttribute('data-cheering');
    confetti.replaceChildren();
  };

  return {
    stop,
    start() {
      stop();
      confetti.replaceChildren(...Array.from({ length: CONFETTI_COUNT }, (_, index) => createPiece(tray.ownerDocument, index, random)));
      tray.setAttribute('data-cheering', '');
      timer = setTimeout(stop, LENGTH);
    },
  };
}
