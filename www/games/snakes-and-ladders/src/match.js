import { generateBoard, GUARDIAN } from './boards.js';
import { toggleLeaving } from './roster.js';
import { colorOf, createGame, hasStarted, playTurn, turnCall } from './rules.js';
import { generateTraps } from './traps.js';
import { wait } from './wait.js';
import { describeTurn } from './wording.js';

const PREVIEW_SECONDS = 5;
const RESHUFFLE_COLOR = '#b3261e';
const RESHUFFLE_VIBRATION = [60, 60, 60, 60, 160];

const isOver = (game) => game.winner !== null;
const hasTraps = ({ traps }) => Object.keys(traps).length > 0;

// What the new board must avoid: the pawns, the buffs and debuffs, and the old tail of the snake at 99.
const takenCells = ({ players, traps, jumps }) => [...players.map(({ pos }) => pos), ...Object.keys(traps).map(Number), jumps[GUARDIAN]];

// Runs a match turn by turn. onOpen: a match is about to be shown. onChange: there is something to save.
export function createMatch({ stage, panel, animation, sounds, vibrator, settings, random, onOpen, onChange, onFinish }) {
  let game = null;
  let isBusy = false;
  let secondsLeft = 0;
  // Aborted when the match is left or another one starts, which stops everything still going on in it.
  let running = new AbortController();

  const pause = (ms) => wait(ms, running.signal);
  const newSeed = () => random() * 2 ** 32;
  const newJumps = (level, occupied) => generateBoard(level, newSeed(), occupied);

  function render() {
    const over = isOver(game);
    const activeIndex = over ? game.winner : game.turn;
    const isMemorizing = secondsLeft > 0;
    stage.update({ ...game, activeIndex: over || isMemorizing ? null : activeIndex, areTrapsVisible: isMemorizing });
    panel.update({ players: game.players, activeIndex, isOver: over, isBusy, secondsLeft });
  }

  function open(nextGame) {
    running.abort();
    running = new AbortController();
    game = nextGame;
    isBusy = false;
    secondsLeft = 0;
    onOpen();
    stage.showMatch(game);
    panel.scrollToTop();
    render();
  }

  // The die stays locked until it is announced whose turn it is.
  async function announceTurn({ again = false, skipped = [] } = {}) {
    isBusy = true;
    for (const index of skipped) {
      const player = game.players[index];
      stage.showBanner({ label: 'Pierde el turno', name: player.name }, colorOf(player));
      sounds.playLostTurn();
      await pause(1200);
    }
    render();
    stage.showBanner(turnCall(game, again), colorOf(game.players[game.turn]));
    sounds.playTurnCallStart();
    await pause(130);
    sounds.playTurnCallEnd();
    await pause(1000);
    isBusy = false;
    render();
    await playComputerTurn();
  }

  // Before the first turn everyone sees where the buffs and debuffs are; afterwards they stay hidden.
  async function previewTraps() {
    isBusy = true;
    for (secondsLeft = PREVIEW_SECONDS; secondsLeft > 0; secondsLeft -= 1) {
      render();
      sounds.playCountdown(secondsLeft);
      await pause(1000);
    }
    await announceTurn();
  }

  async function reshuffleBoard() {
    stage.showBanner({ label: '¡Ojo!', name: '¡Todo cambia!' }, RESHUFFLE_COLOR);
    sounds.playReshuffle();
    vibrator.vibrate(RESHUFFLE_VIBRATION);
    stage.fadeJumps();
    await pause(450);
    stage.replaceJumps(game.jumps);
    await pause(1000);
  }

  async function finishTurn(result) {
    game = result.game;
    if (result.reshuffle) game = { ...game, jumps: newJumps(game.level, takenCells(game)) };
    stage.settlePawns(game.players);
    onChange();
    if (result.reshuffle) await reshuffleBoard();
    if (!isOver(game)) {
      await announceTurn(result);
      return;
    }
    onFinish(game);
    isBusy = false;
    render();
    sounds.playVictory();
  }

  async function takeTurn() {
    if (isBusy || !game || isOver(game)) return;
    isBusy = true;
    const { signal } = running;
    const index = game.turn;
    const player = game.players[index];
    const color = colorOf(player);
    const die = 1 + Math.floor(random() * 6);
    const result = playTurn(game, die);
    render();
    await animation.rollDie(die, color, signal);
    await animation.walk(index, result.steps, color, signal);
    panel.announce(describeTurn(player.name, die, result));
    if (result.trap) await animation.springTrap(index, result, signal);
    if (result.jump) await animation.takeJump(index, result.jump, color, signal);
    await finishTurn(result);
  }

  async function playComputerTurn() {
    if (isOver(game) || !game.players[game.turn].cpu) return;
    await pause(350);
    await takeTurn();
  }

  return {
    get game() {
      return game;
    },
    takeTurn,
    begin(players) {
      const { level, sixAgain, reshuffle, disabled } = settings;
      const jumps = newJumps(level);
      const traps = generateTraps(jumps, newSeed(), level, disabled);
      open(createGame(players, { sixAgain, level, reshuffleEvery: reshuffle, jumps, traps }));
      panel.announce(`Arrancan ${players.length} jugadores. ¡A jugar!`);
      onChange();
      return hasTraps(game) ? previewTraps() : announceTurn();
    },
    resume(savedGame) {
      open(savedGame);
      return !hasStarted(game) && hasTraps(game) ? previewTraps() : playComputerTurn();
    },
    leave() {
      running.abort();
      game = null;
    },
    toggleLeaving(index) {
      game = { ...game, players: toggleLeaving(game.players, index) };
      render();
      onChange();
    },
  };
}
