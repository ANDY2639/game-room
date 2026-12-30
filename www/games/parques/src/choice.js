import { element } from '../../../shared/dom.js';

// Fills a group with a button for each value, where one is chosen. options pairs each value with its label.
export function createChoice(group, { options, onChoose }) {
  const buttons = options.map(([value, label]) => {
    const button = element(group.ownerDocument, 'button', { className: 'parques-choice', text: String(label), type: 'button' });
    button.addEventListener('click', () => onChoose(value));
    return button;
  });
  group.append(...buttons);

  return {
    select(chosen) {
      for (const [index, [value]] of options.entries()) buttons[index].setAttribute('aria-pressed', String(value === chosen));
    },
  };
}
