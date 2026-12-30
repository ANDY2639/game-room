import { element } from '../../../shared/dom.js';
import { createChoice } from './choice.js';
import { drawEffectIcon } from './effect-icons.js';
import { BUFFS, DEBUFFS, SPECIAL_EFFECTS } from './effects.js';
import { drawIcon } from './icons.js';
import { EFFECT_NAMES } from './wording.js';

const SWITCH_NAMES = ['hasSoplo', 'hasEffects', 'hasSound', 'hasVibration'];
const LOOKS = [['system', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']];

const toggleItem = (items, item) => (items.includes(item) ? items.filter((other) => other !== item) : [...items, item]);

function createChip(document, type) {
  const mark = element(document, 'span', { className: 'parques-chip-mark', 'aria-hidden': 'true' });
  const icon = element(document, 'span', { className: 'parques-chip-icon' });
  mark.innerHTML = drawIcon('check');
  icon.innerHTML = drawEffectIcon(type);
  const tag = SPECIAL_EFFECTS.includes(type) ? [element(document, 'span', { className: 'parques-chip-tag', text: 'Especial' })] : [];
  return element(document, 'button', { className: 'parques-chip', type: 'button' }, [...tag, mark, icon, EFFECT_NAMES[type]]);
}

// The rules, the buffs and debuffs, the sound, the vibration and the look. onChange receives the settings that change.
export function createOptionsScreen(document, { canVibrate, onChange }) {
  const screen = document.querySelector('[data-screen=options]');
  const find = (name) => screen.querySelector(`[data-${name}]`);
  const switches = new Map(SWITCH_NAMES.map((name) => [name, screen.querySelector(`[data-switch=${name}]`)]));
  const chips = new Map([...BUFFS, ...DEBUFFS].map((type) => [type, createChip(document, type)]));
  let shown;

  for (const [name, button] of switches) button.addEventListener('click', () => onChange({ [name]: !shown[name] }));
  for (const [type, chip] of chips) {
    chip.addEventListener('click', () => onChange({ disabledEffects: toggleItem(shown.disabledEffects, type) }));
  }
  find('buffs').append(...BUFFS.map((type) => chips.get(type)));
  find('debuffs').append(...DEBUFFS.map((type) => chips.get(type)));
  const lookChoice = createChoice(find('look'), { options: LOOKS, onChoose: (look) => onChange({ look }) });
  switches.get('hasVibration').disabled = !canVibrate;
  find('no-vibration').hidden = canVibrate;

  return {
    render(settings) {
      shown = settings;
      const { hasEffects, disabledEffects, look } = settings;
      for (const [name, button] of switches) button.setAttribute('aria-checked', String(settings[name] && !button.disabled));
      for (const [type, chip] of chips) {
        chip.disabled = !hasEffects;
        chip.setAttribute('aria-pressed', String(hasEffects && !disabledEffects.includes(type)));
      }
      find('effects-on').hidden = !hasEffects;
      find('effects-off').hidden = hasEffects;
      lookChoice.select(look);
    },
  };
}
