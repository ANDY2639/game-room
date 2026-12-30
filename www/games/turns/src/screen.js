import { describeStatus } from './wording.js';

// Browsers only turn the first finger on the screen into a click, and here others may be resting on the pad.
function listenToTaps(button, handleTap) {
  button.addEventListener('click', () => handleTap());
  button.addEventListener('pointerup', ({ isPrimary }) => {
    if (!isPrimary) handleTap();
  });
}

// The buttons and the status line. What happens under the fingers belongs to the stage.
export function createScreen(document, { onChooseMode, onMute, onStartOver }) {
  const status = document.querySelector('[data-status]');
  const muteButton = document.querySelector('[data-mute]');
  const modeButtons = [...document.querySelectorAll('[data-mode]')];
  const againButtons = [...document.querySelectorAll('[data-again]')];

  listenToTaps(muteButton, onMute);
  for (const button of modeButtons) listenToTaps(button, () => onChooseMode(button.dataset.mode));
  for (const button of againButtons) listenToTaps(button, onStartOver);

  return {
    update(state) {
      status.textContent = describeStatus(state);
      for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
      for (const button of againButtons) button.hidden = button.dataset.again !== state.phase;
      muteButton.toggleAttribute('data-muted', state.isMuted);
      muteButton.setAttribute('aria-label', state.isMuted ? 'Activar el sonido' : 'Silenciar');
    },
  };
}
