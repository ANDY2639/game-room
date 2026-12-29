import { element } from '../../../shared/dom.js';
import { canAddDie, canRemoveDie, countDice } from './dice-set.js';
import { KINDS } from './kinds.js';
import { announceResult, describeResult, describeThrow } from './result.js';

const ROLLING = 'Rodando…';
const STEP = 'h-12.5 cursor-pointer text-[1.75rem] font-extrabold focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-cream active:bg-ground disabled:cursor-default disabled:text-faint roomy:h-13 roomy:w-12 roomy:text-3xl tall:h-13 tall:w-12 tall:text-3xl';

function createStepper(document, { id, name }, { onAdd, onRemove }) {
  const count = element(document, 'span', { className: 'ml-0.5 text-[1.5625rem] text-soft group-data-chosen:text-mango roomy:absolute roomy:inset-x-12 roomy:bottom-0 roomy:m-0 roomy:text-center roomy:text-[1.75rem] roomy:leading-13 tall:absolute tall:inset-x-12 tall:bottom-0 tall:m-0 tall:text-center tall:text-[1.75rem] tall:leading-13', 'data-count': '' });
  const remove = element(document, 'button', { className: STEP, type: 'button', 'aria-label': `Quitar un ${name}`, text: '−' });
  const add = element(document, 'button', { className: STEP, type: 'button', 'aria-label': `Agregar un ${name}`, text: '+' });
  const stepper = element(document, 'div', { className: 'group relative grid grid-rows-[minmax(0,1fr)_auto] bg-tile data-chosen:bg-panel tall:flex-[0_0_136px]', role: 'group', 'aria-label': name, 'data-kind': id }, [
    element(document, 'div', { className: 'flex items-center justify-center gap-1 font-display text-[1.1875rem] leading-none font-normal roomy:gap-1.5 roomy:text-2xl tall:gap-1.5 tall:text-2xl' }, [
      element(document, 'img', { className: 'size-7.5 flex-none roomy:size-11 tall:size-11', src: `icons/${id}.svg`, alt: '', draggable: 'false' }),
      element(document, 'span', { text: name }),
      count,
    ]),
    element(document, 'div', { className: 'grid grid-cols-2 roomy:flex roomy:justify-between tall:flex tall:justify-between' }, [remove, add]),
  ]);
  remove.addEventListener('click', () => onRemove(id));
  add.addEventListener('click', () => onAdd(id));

  const update = ({ dice, isRolling }) => {
    const diceCount = countDice(dice, id);
    count.textContent = String(diceCount);
    stepper.toggleAttribute('data-chosen', diceCount > 0);
    remove.disabled = isRolling || !canRemoveDie(dice, id);
    add.disabled = isRolling || !canAddDie(dice);
  };
  return { stepper, update };
}

function createResult(document, { dice, isRolling, hasResult }) {
  if (!hasResult) return [element(document, 'span', { className: 'text-2xl text-soft roomy:text-3xl', text: isRolling ? ROLLING : 'Toca Lanzar' })];
  const { lead, total } = describeResult(dice);
  return [lead && `${lead} `, element(document, 'span', { className: 'text-[2.625rem] text-mango roomy:text-[3.125rem] tall:text-[2.5rem]', text: total })];
}

function createHistoryItem(document, dice) {
  const { label, total, isDouble } = describeThrow(dice);
  return element(document, 'li', { className: 'flex items-center justify-between gap-2.5 bg-ground px-3.5 py-2.25 first:bg-panel' }, [
    element(document, 'span', { className: 'text-[1.0625rem] text-soft', text: label }),
    element(document, 'b', { className: `font-display text-[1.75rem] leading-[1.1] font-normal ${isDouble ? 'text-mango' : ''}`, text: total, ...(isDouble && { 'data-double': '' }) }),
  ]);
}

function bindHistoryPanel(panel, openButton, closeButton) {
  const toggle = (isOpen) => {
    panel.hidden = !isOpen;
    openButton.setAttribute('aria-expanded', String(isOpen));
    (isOpen ? closeButton : openButton).focus();
  };
  openButton.addEventListener('click', () => toggle(panel.hidden));
  closeButton.addEventListener('click', () => toggle(false));
  panel.addEventListener('keydown', ({ key }) => key === 'Escape' && toggle(false));
}

export function createScreen(document, { onThrow, onAdd, onRemove, onMute, onClearHistory }) {
  const find = (name) => document.querySelector(`[data-${name}]`);
  const [tray, stage, throwButton, muteButton, result, announcement] = ['tray', 'stage', 'throw', 'mute', 'result', 'announcement'].map(find);
  const [emptyHistory, throws, clearButton] = ['empty-history', 'throws', 'clear-history'].map(find);
  const steppers = KINDS.map((kind) => createStepper(document, kind, { onAdd, onRemove }));
  let shownHistory;

  find('kinds').replaceChildren(...steppers.map(({ stepper }) => stepper));
  tray.addEventListener('click', onThrow);
  throwButton.addEventListener('click', onThrow);
  muteButton.addEventListener('click', onMute);
  clearButton.addEventListener('click', onClearHistory);
  bindHistoryPanel(find('history'), find('open-history'), find('close-history'));

  const updateHistory = (history) => {
    if (history === shownHistory) return;
    shownHistory = history;
    emptyHistory.hidden = history.length > 0;
    clearButton.disabled = history.length === 0;
    throws.replaceChildren(...history.map((dice) => createHistoryItem(document, dice)));
  };

  return {
    update(state) {
      const { dice, history, isMuted, isRolling, hasResult } = state;
      for (const { update } of steppers) update(state);
      result.replaceChildren(...createResult(document, state));
      announcement.textContent = hasResult ? announceResult(dice) : '';
      throwButton.textContent = isRolling ? ROLLING : 'Lanzar';
      // Not "disabled": that would take the keyboard focus away on every throw.
      throwButton.setAttribute('aria-disabled', String(isRolling));
      tray.toggleAttribute('data-rolling', isRolling);
      stage.setAttribute('aria-label', dice.length === 1 ? 'Bandeja con un dado' : `Bandeja con ${dice.length} dados`);
      muteButton.toggleAttribute('data-muted', isMuted);
      muteButton.setAttribute('aria-label', isMuted ? 'Activar el sonido' : 'Silenciar');
      updateHistory(history);
    },
  };
}
