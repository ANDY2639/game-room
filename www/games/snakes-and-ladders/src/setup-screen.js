import { createColorPicker } from './color-picker.js';
import { confirmTap } from './confirm-tap.js';
import { clearNames, pickColor, playersFromSeats, removeSeat, seatsAfterGame } from './roster.js';
import { MAX_PLAYERS, MIN_PLAYERS } from './rules.js';
import { seatHtml } from './seat-row.js';

const PLAYER_COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, index) => MIN_PLAYERS + index);

// Who plays: how many, their names, their colours and who is played by the machine.
export function createSetupScreen(document, { table, onChange, onStart }) {
  const byId = (id) => document.getElementById(id);
  const [form, countGroup, seatList] = ['setup', 'count', 'seats'].map(byId);
  let { seats, count } = table;

  countGroup.innerHTML = PLAYER_COUNTS.map((option) => `<button type="button" data-count="${option}">${option}</button>`).join('');

  function render() {
    const taken = seats.slice(0, count);
    for (const button of countGroup.children) button.setAttribute('aria-pressed', String(Number(button.dataset.count) === count));
    seatList.innerHTML = taken.map((seat, index) => seatHtml(seat, index, { isRemovable: count > MIN_PLAYERS })).join('');
    for (const [index, { name }] of taken.entries()) byId(`name${index}`).value = name;
  }

  function change(changes) {
    ({ seats, count } = { seats, count, ...changes });
    render();
    onChange();
  }

  const colorPicker = createColorPicker(document, {
    onChoose: (index, color) => change({ seats: pickColor(seats, index, color) }),
    onClose: (index) => byId(`color${index}`).focus(),
  });

  function switchKind(index) {
    const seat = seats[index];
    change({ seats: seats.with(index, { ...seat, cpu: !seat.cpu }) });
    byId(`kind${index}`).focus();
  }

  function removePlayer(index) {
    change({ seats: removeSeat(seats, index), count: count - 1 });
    countGroup.querySelector('[aria-pressed=true]').focus();
  }

  countGroup.addEventListener('click', ({ target }) => {
    if (target.dataset.count) change({ count: Number(target.dataset.count) });
  });
  seatList.addEventListener('click', ({ target }) => {
    const { open, kind, remove } = target.closest('button')?.dataset ?? {};
    if (open) colorPicker.open(seats.slice(0, count), Number(open));
    else if (kind) switchKind(Number(kind));
    else if (remove) removePlayer(Number(remove));
  });
  // Not drawn again: that would take the focus away from whoever is writing.
  seatList.addEventListener('input', ({ target }) => {
    const index = Number(target.dataset.index);
    seats = seats.with(index, { ...seats[index], name: target.value });
    onChange();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onStart(playersFromSeats(seats, count));
  });
  confirmTap(byId('resetNames'), {
    question: '¿Seguro? Toca otra vez',
    isNeeded: () => seats.some(({ name }) => name.trim()),
    onConfirm: () => change({ seats: clearNames(seats) }),
  });

  return {
    render,
    get table() {
      return { seats, count };
    },
    keepWhoStayed(players) {
      ({ seats, count } = seatsAfterGame(seats, players));
    },
  };
}
