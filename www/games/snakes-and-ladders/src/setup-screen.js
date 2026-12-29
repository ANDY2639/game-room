import { confirmTap } from './confirm-tap.js';
import { pawnIcon } from './pawn-art.js';
import { clearNames, pickColor, playersFromSeats, removeSeat, seatsAfterGame } from './roster.js';
import { COLORS, COLOR_NAMES, MAX_PLAYERS, MIN_PLAYERS } from './rules.js';

const PLAYER_COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, index) => MIN_PLAYERS + index);

function swatchHtml(owner, color, index) {
  const taken = owner >= 0 && owner !== index ? `, lo tiene el jugador ${owner + 1}` : '';
  return `<button type="button" data-seat="${index}" data-color="${color}" style="background:${COLORS[color]}" aria-pressed="${owner === index}" aria-label="${COLOR_NAMES[color]}${taken}">${owner >= 0 ? owner + 1 : ''}</button>`;
}

function paletteHtml(seats, index) {
  const swatches = COLORS.map((_, color) => swatchHtml(seats.findIndex((seat) => seat.color === color), color, index)).join('');
  return `<div class="palette" role="group" aria-label="Colores para el jugador ${index + 1}">${swatches}</div>`;
}

// The name is left empty: players write it, so it must go in as a value.
function seatHtml({ color, cpu }, index, { isPaletteOpen, isRemovable }) {
  const number = index + 1;
  const removeButton = `<button type="button" class="leave" data-remove="${index}" aria-label="Borrar al jugador ${number}">✕</button>`;
  return `<div class="seat"><button type="button" class="swatch" id="color${index}" data-open="${index}" aria-expanded="${isPaletteOpen}" aria-label="Color del jugador ${number}: ${COLOR_NAMES[color].toLowerCase()}">${pawnIcon({ seat: index, color })}</button>
    <input id="name${index}" data-index="${index}" maxlength="14" autocomplete="off" placeholder="Jugador ${number}" aria-label="Nombre del jugador ${number}">
    <select id="kind${index}" data-index="${index}" aria-label="Quién maneja la ficha ${number}"><option value="">Persona</option><option value="cpu"${cpu ? ' selected' : ''}>Máquina</option></select>${isRemovable ? removeButton : ''}</div>`;
}

// Who plays: how many, their names, their colours and who is played by the machine.
export function createSetupScreen(document, { table, onChange, onStart }) {
  const byId = (id) => document.getElementById(id);
  const [form, countGroup, seatList, startButton] = ['setup', 'count', 'seats', 'start'].map(byId);
  let { seats, count } = table;
  let openPalette = null;

  countGroup.innerHTML = PLAYER_COUNTS.map((option) => `<button type="button" data-count="${option}">${option}</button>`).join('');

  function render() {
    const taken = seats.slice(0, count);
    startButton.textContent = `Empezar con ${count} jugadores`;
    for (const button of countGroup.children) button.setAttribute('aria-pressed', String(Number(button.dataset.count) === count));
    seatList.innerHTML = taken.map((seat, index) => {
      const isPaletteOpen = openPalette === index;
      return seatHtml(seat, index, { isPaletteOpen, isRemovable: count > MIN_PLAYERS }) + (isPaletteOpen ? paletteHtml(taken, index) : '');
    }).join('');
    for (const [index, { name }] of taken.entries()) byId(`name${index}`).value = name;
  }

  function change(changes) {
    ({ seats, count, openPalette } = { seats, count, openPalette, ...changes });
    render();
    onChange();
  }

  function togglePalette(index) {
    openPalette = openPalette === index ? null : index;
    render();
    byId(`color${index}`).focus();
  }

  function chooseColor(index, color) {
    change({ seats: pickColor(seats, index, color), openPalette: null });
    byId(`color${index}`).focus();
  }

  function removePlayer(index) {
    change({ seats: removeSeat(seats, index), count: count - 1, openPalette: null });
    countGroup.querySelector('[aria-pressed=true]').focus();
  }

  countGroup.addEventListener('click', ({ target }) => {
    if (target.dataset.count) change({ count: Number(target.dataset.count) });
  });
  seatList.addEventListener('click', ({ target }) => {
    const opener = target.closest('[data-open]');
    const { seat, color, remove } = target.dataset;
    if (opener) togglePalette(Number(opener.dataset.open));
    else if (color) chooseColor(Number(seat), Number(color));
    else if (remove) removePlayer(Number(remove));
  });
  // Not drawn again: that would take the focus away from whoever is writing.
  seatList.addEventListener('input', ({ target }) => {
    const index = Number(target.dataset.index);
    const changes = target.tagName === 'SELECT' ? { cpu: target.value === 'cpu' } : { name: target.value };
    seats = seats.with(index, { ...seats[index], ...changes });
    onChange();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    openPalette = null;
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
