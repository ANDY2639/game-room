import { element } from '../../../shared/dom.js';
import { announceSides, describeSides, exclaimSides } from './wording.js';

const FLYING = 'Girando…';

function describeStatus({ coinCount, sides, isFlying, hasResult }) {
  if (isFlying) return FLYING;
  if (hasResult) return announceSides(sides);
  return coinCount === 1 ? 'Toca la moneda' : 'Toca las monedas';
}

export function createScreen(document, { onFlip, onMute, onStartOver, onChooseCoinCount }) {
  const find = (name) => document.querySelector(`[data-${name}]`);
  const [tray, flipButton, muteButton, status, burst, burstText] = ['tray', 'flip', 'mute', 'status', 'burst', 'burst-text'].map(find);
  const [noThrows, latestThrows, sideTemplate] = ['no-throws', 'latest', 'side-template'].map(find);
  const countButtons = [...document.querySelectorAll('[data-coin-count]')];
  const totalLabels = [...document.querySelectorAll('[data-total]')];
  let shownLatest;

  tray.addEventListener('click', onFlip);
  flipButton.addEventListener('click', onFlip);
  muteButton.addEventListener('click', onMute);
  find('start-over').addEventListener('click', onStartOver);
  for (const button of countButtons) button.addEventListener('click', () => onChooseCoinCount(Number(button.dataset.coinCount)));

  const drawSide = (side) => {
    const drawing = sideTemplate.content.firstElementChild.cloneNode(true);
    drawing.querySelector('use').setAttribute('href', `#${side}`);
    return drawing;
  };

  const createThrow = (sides) => {
    const item = element(document, 'li', { className: 'group flex h-full items-center gap-0.5 data-several:bg-panel data-several:px-1' }, [
      element(document, 'span', { className: 'sr-only', text: describeSides(sides) }),
      ...sides.map(drawSide),
    ]);
    item.toggleAttribute('data-several', sides.length > 1);
    return item;
  };

  const updateLatest = (latest) => {
    if (latest === shownLatest) return;
    shownLatest = latest;
    noThrows.hidden = latest.length > 0;
    latestThrows.replaceChildren(...latest.map(createThrow));
  };

  const updateBurst = ({ sides, hasResult }) => {
    burst.toggleAttribute('data-shown', hasResult);
    if (!hasResult) return;
    burstText.textContent = exclaimSides(sides);
    burstText.toggleAttribute('data-long', new Set(sides).size > 1);
  };

  return {
    update(state) {
      const { coinCount, isMuted, isFlying, hasResult, totals, latest } = state;
      status.textContent = describeStatus(state);
      status.toggleAttribute('data-result', hasResult);
      updateBurst(state);
      tray.setAttribute('aria-label', coinCount === 1 ? 'Lanzar la moneda' : 'Lanzar las monedas');
      flipButton.textContent = isFlying ? FLYING : 'Lanzar';
      // Not "disabled": that would take the keyboard focus away on every flip.
      flipButton.setAttribute('aria-disabled', String(isFlying));
      for (const button of countButtons) {
        button.setAttribute('aria-pressed', String(Number(button.dataset.coinCount) === coinCount));
        button.disabled = isFlying;
      }
      for (const label of totalLabels) label.textContent = String(totals[label.dataset.total]);
      updateLatest(latest);
      muteButton.toggleAttribute('data-muted', isMuted);
      muteButton.setAttribute('aria-label', isMuted ? 'Activar el sonido' : 'Silenciar');
    },
  };
}
