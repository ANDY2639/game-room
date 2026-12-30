import { COLORS, COLOR_NAMES } from './rules.js';

function swatchHtml(owner, color, index) {
  const taken = owner >= 0 && owner !== index ? `, lo tiene el jugador ${owner + 1}` : '';
  return `<button type="button" data-color="${color}" style="background:${COLORS[color]}" aria-pressed="${owner === index}" aria-label="${COLOR_NAMES[color]}${taken}">${owner >= 0 ? owner + 1 : ''}</button>`;
}

// The colours, over the screen. A tap outside or Escape closes them without choosing.
export function createColorPicker(document, { onChoose, onClose }) {
  const [picker, title, swatches] = ['colorPicker', 'colorPickerTitle', 'swatches'].map((id) => document.getElementById(id));
  const pageBehind = document.querySelector('.wrap');
  let chosenSeat = null;

  function toggle(isOpen) {
    picker.hidden = !isOpen;
    pageBehind.inert = isOpen;
  }

  function close() {
    toggle(false);
    onClose(chosenSeat);
  }

  picker.addEventListener('click', ({ target }) => {
    const { color } = target.dataset;
    if (color) onChoose(chosenSeat, Number(color));
    if (color || target === picker) close();
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && !picker.hidden) close();
  });

  return {
    open(seats, index) {
      chosenSeat = index;
      title.textContent = `Color del jugador ${index + 1}`;
      swatches.innerHTML = COLORS.map((_, color) => swatchHtml(seats.findIndex((seat) => seat.color === color), color, index)).join('');
      toggle(true);
      swatches.querySelector('[aria-pressed=true]').focus();
    },
  };
}
