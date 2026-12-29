import { centerOf, landingSpot, snakeSpine } from './geometry.js';
import { blast, climb, climbMs, climbPath, hop, leap, slide, visibleSteps } from './motion.js';
import { CUES } from './sounds.js';
import { isGood, movesPawn } from './traps.js';
import { vibrationFor } from './vibration.js';
import { wait } from './wait.js';
import { SAVED_MESSAGE, trapMessage } from './wording.js';

const DIE_TICKS = 6;
const SIGN_MS = 2500;
const SLIDE_MS = 1700;
const STILL_JUMP_MS = 500;
const GOOD_COLOR = '#0b8f4d';
const BAD_COLOR = '#8f1414';
const VIBRATIONS = { pop: [30, 30, 120], bounce: [40, 40, 90], blast: [260, 60, 120] };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
// How high a pawn can fly without leaving the board.
const headroom = (from, to) => Math.min(from.y, to.y) - 30;

// Shows on the board what happened in a turn. Every part stops for good once its signal is aborted.
export function createTurnAnimation({ stage, panel, sounds, vibrator, settings }) {
  async function showSign(good, message, signal) {
    stage.showSign(good, message);
    sounds.playSign(good);
    await wait(SIGN_MS, signal);
  }

  async function popBubble(index, spot, signal) {
    stage.setShielded(index, false);
    stage.showPoppedBubble(spot);
    sounds.playPop();
    vibrator.vibrate(VIBRATIONS.pop);
    await wait(700, signal);
  }

  // Buffs and debuffs move the pawn straight to its last cell, without stepping on those in between.
  async function bounce(index, { cell, to }, signal) {
    const from = centerOf(cell);
    const end = landingSpot(to);
    stage.showTrampoline(from);
    await stage.movePawn(index, { path: [landingSpot(cell)], ms: 260, pose: hop(26) }, signal);
    sounds.playLaunch();
    vibrator.vibrate(VIBRATIONS.bounce);
    await stage.movePawn(index, { path: [end], ms: 1000, pose: leap(clamp(headroom(from, centerOf(to)), 70, 210)) }, signal);
    stage.showStars(end);
  }

  async function blowAway(index, { cell, to }, signal) {
    const from = centerOf(cell);
    stage.showExplosion(from);
    sounds.playExplosion();
    vibrator.vibrate(VIBRATIONS.blast);
    await stage.movePawn(index, { path: [landingSpot(to)], ms: 950, pose: blast(clamp(headroom(from, centerOf(to)), 60, 150)) }, signal);
  }

  function planJump({ from, to, kind }) {
    const start = centerOf(from);
    const end = centerOf(to);
    if (!settings.effects) return { path: [end], ms: STILL_JUMP_MS };
    if (kind === 'snake') return { path: snakeSpine(from, to), ms: SLIDE_MS, pose: slide };
    return { path: climbPath(start, end), ms: climbMs(start, end), pose: climb, onStretch: sounds.playRung };
  }

  return {
    async rollDie(die, color, signal) {
      panel.spinDie();
      for (let tick = 0; tick < (settings.effects ? DIE_TICKS : 0); tick += 1) {
        panel.drawDie(1 + (die + tick) % 6, color);
        sounds.playDieTick(tick);
        await wait(90, signal);
      }
      panel.drawDie(die, color);
      await wait(200, signal);
    },

    async walk(index, steps, color, signal) {
      for (const [step, cell] of visibleSteps(steps, settings.effects).entries()) {
        await stage.movePawn(index, { path: [landingSpot(cell)], ms: 360, pose: hop(62) }, signal);
        sounds.playHop(step);
        stage.showLanding(cell, step + 1, color);
        await wait(70, signal);
      }
    },

    // Uncovers the buff or debuff, announces it and moves the pawn.
    async springTrap(index, { trap, blocked }, signal) {
      const good = isGood(trap.type);
      stage.showLanding(trap.cell, good ? '+' : '!', good ? GOOD_COLOR : BAD_COLOR);
      if (trap.type === 'bubble') stage.setShielded(index, true);
      await showSign(good, trapMessage(trap), signal);
      if (blocked) {
        await popBubble(index, centerOf(trap.cell), signal);
        await showSign(true, SAVED_MESSAGE, signal);
        return;
      }
      if (!movesPawn(trap.type)) return;
      await (good ? bounce : blowAway)(index, trap, signal);
      await wait(350, signal);
    },

    async takeJump(index, jump, color, signal) {
      const cue = CUES[jump.kind];
      const move = planJump(jump);
      await wait(150, signal);
      sounds.playJump(jump.kind, move.ms);
      stage.showShout(cue, centerOf(jump.from));
      await wait(cue.delayMs, signal);
      vibrator.vibrate(vibrationFor(jump.kind, move.ms));
      await stage.movePawn(index, move, signal);
      if (jump.kind === 'ladder') stage.showStars(move.path.at(-1));
      else stage.showLanding(jump.to, ':(', color);
      await wait(cue.restMs, signal);
    },
  };
}
