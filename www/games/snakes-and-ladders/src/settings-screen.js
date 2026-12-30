import { effectIcon } from './effect-art.js';
import { CHOICES } from './settings.js';
import { EFFECT_NAMES, isGood } from './traps.js';

const SWITCHES = { soundBox: 'sound', vibrationBox: 'vibration', effectsBox: 'effects', six: 'sixAgain' };

const choiceHtml = ([value, label]) => `<button type="button" data-value="${value}">${label}</button>`;
const effectHtml = (type) => `<button type="button" class="effect" data-type="${type}">${effectIcon(type)}<span>${EFFECT_NAMES[type]}</span></button>`;

const toggleItem = (items, item) => (items.includes(item) ? items.filter((other) => other !== item) : [...items, item]);

// Changes the settings it is given, from the options and from the difficulty of the setup. onChange receives the name of the one that changed.
export function createSettingsScreen(document, { settings, canVibrate, onChange }) {
  const byId = (id) => document.getElementById(id);
  const types = Object.keys(EFFECT_NAMES);
  const effectGroups = [byId('buffs'), byId('debuffs')];

  for (const [name, options] of Object.entries(CHOICES)) byId(name).innerHTML = options.map(choiceHtml).join('');
  byId('buffs').innerHTML = types.filter(isGood).map(effectHtml).join('');
  byId('debuffs').innerHTML = types.filter((type) => !isGood(type)).map(effectHtml).join('');
  byId('vibrationBox').disabled = !canVibrate;
  byId('noVibration').hidden = canVibrate;

  function render() {
    for (const [id, name] of Object.entries(SWITCHES)) byId(id).checked = settings[name];
    if (!canVibrate) byId('vibrationBox').checked = false;
    for (const name of Object.keys(CHOICES)) {
      for (const button of byId(name).children) button.setAttribute('aria-pressed', String(button.dataset.value === String(settings[name])));
    }
    for (const button of effectGroups.flatMap((group) => [...group.children])) {
      button.setAttribute('aria-pressed', String(!settings.disabled.includes(button.dataset.type)));
    }
    document.documentElement.classList.toggle('still', !settings.effects);
  }

  function change(name, value) {
    settings[name] = value;
    render();
    onChange(name);
  }

  for (const [id, name] of Object.entries(SWITCHES)) {
    byId(id).addEventListener('change', ({ target }) => change(name, target.checked));
  }
  for (const [name, options] of Object.entries(CHOICES)) {
    byId(name).addEventListener('click', ({ target }) => {
      const choice = options.find(([value]) => String(value) === target.dataset.value);
      if (choice) change(name, choice[0]);
    });
  }
  for (const group of effectGroups) {
    group.addEventListener('click', ({ target }) => {
      const type = target.closest('[data-type]')?.dataset.type;
      if (type) change('disabled', toggleItem(settings.disabled, type));
    });
  }
  render();
}
