import { findFacing, findFingerAt, findReach, locate, placeLabel } from './layout.js';
import { describePrompt } from './wording.js';

const COLOR_CLASSES = {
  mango: 'text-mango',
  red: 'text-finger-red',
  blue: 'text-finger-blue',
  green: 'text-finger-green',
  pink: 'text-finger-pink',
  purple: 'text-finger-purple',
  orange: 'text-finger-orange',
  lime: 'text-finger-lime',
  cream: 'text-cream',
  cyan: 'text-finger-cyan',
};
// Past this share of the width, a winner would be under the button on the right.
const RIGHT_SIDE = 0.55;

function findLook({ phase, litId, order }, id) {
  if (id === litId) return 'lit';
  if (order.includes(id)) return 'placed';
  return phase === 'choosing' ? 'dimmed' : 'idle';
}

// Everything that happens under the fingers.
export function createStage(area) {
  const find = (name) => area.querySelector(`[data-${name}]`);
  const [pad, prompt, hints, countdown, fingerLayer, template] = ['pad', 'prompt', 'hints', 'countdown', 'fingers', 'finger-template'].map(find);
  const [result, flood, label, againButton] = ['result', 'flood', 'label', 'again-corner'].map(find);
  const promptTexts = [...area.querySelectorAll('[data-prompt-text]')];
  const markers = new Map();
  let size;
  let state;

  // The sizes of the marker and the words come from the styles, that know the kind of screen.
  const measure = () => {
    const styles = area.ownerDocument.defaultView.getComputedStyle(area);
    const read = (name) => parseFloat(styles.getPropertyValue(name));
    size = { width: pad.clientWidth, height: pad.clientHeight, marker: read('--marker'), labelWidth: read('--label-width') };
  };

  const createMarker = ({ id, color }) => {
    const marker = template.content.firstElementChild.cloneNode(true);
    marker.classList.add(COLOR_CLASSES[color]);
    markers.set(id, marker);
    fingerLayer.append(marker);
    return marker;
  };

  const drawFinger = (finger) => {
    const marker = markers.get(finger.id) ?? createMarker(finger);
    const number = marker.querySelector('[data-number]');
    const point = locate(finger.spot, size);
    marker.style.transform = `translate(${point.x - size.marker / 2}px, ${point.y - size.marker / 2}px)`;
    marker.dataset.look = findLook(state, finger.id);
    number.textContent = state.order.includes(finger.id) ? state.order.indexOf(finger.id) + 1 : '';
    number.style.transform = `rotate(${findFacing(point, size)}deg)`;
  };

  const drawFingers = (fingers) => {
    for (const [id, marker] of markers) {
      if (fingers.some((finger) => finger.id === id)) continue;
      marker.remove();
      markers.delete(id);
    }
    fingers.forEach(drawFinger);
  };

  const drawWinner = ({ color, spot }) => {
    const point = locate(spot, size);
    const { x, y, turn } = placeLabel(point, size);
    flood.classList.remove(...Object.values(COLOR_CLASSES));
    flood.classList.add(COLOR_CLASSES[color]);
    flood.style.transform = `translate(${point.x}px, ${point.y}px)`;
    flood.style.setProperty('--reach', `${findReach(point, size)}px`);
    label.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg)`;
    againButton.dataset.againCorner = point.x > size.width * RIGHT_SIDE ? 'left' : 'right';
  };

  const drawPrompt = () => {
    prompt.hidden = state.phase !== 'waiting';
    hints.hidden = state.fingers.length > 0;
    for (const text of promptTexts) text.textContent = describePrompt(state);
  };

  const draw = () => {
    const isChosen = state.phase === 'chosen';
    drawPrompt();
    countdown.hidden = state.phase !== 'counting';
    countdown.textContent = state.count;
    drawFingers(isChosen ? [] : state.fingers);
    if (isChosen) drawWinner(state.fingers.find(({ id }) => id === state.litId));
    result.hidden = !isChosen;
  };

  measure();

  return {
    update(newState) {
      state = newState;
      draw();
    },
    // For when the pad changes size.
    fit() {
      measure();
      draw();
    },
    findFingerId: (spot) => findFingerAt(state.fingers, spot, size)?.id,
  };
}
