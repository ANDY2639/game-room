// Tells what happened in a turn, one thing after another: the pieces on the board first, and the sign after.
import { ORIGIN } from './board-shape.js';
import { DEBUFFS } from './effects.js';
import {
  drawExplosion, drawFoundEffect, drawJailHighlight, drawLandingStars, drawTrail, drawTrampoline, getEffectColor,
} from './event-art.js';
import { getCenter, placePawns, traceJailBounces, traceLeap, traceReturn, traceSwap, traceWalk } from './geometry.js';
import {
  EXPLOSION_MS, FLIGHT_MS, FOUND_MS, findSignTime, HOP_MS, JAIL_BOUNCE_MS, LAST_LOOK_MS, LEAP_MS, LEAP_REST_MS, NEWS_MS, RETURN_MS, SCENE_REST_MS,
  STAR_MS, STILL_MS, SWAP_MS, WIN_MS,
} from './match-timing.js';
import { groupScenes } from './scenes.js';
import { showEvent } from './shown-players.js';

const JAIL_BOUNCES = [0, 1, 2];
const POP = 'parques-pop';
// How much bigger a pawn looks in the air.
const BOUNCE_GROWTH = 1.7;
const LEAP_GROWTH = 2.7;
const FLIGHT_GROWTH = 1.7;
const SWAP_GROWTH = 1.5;
const FOUND_SOUNDS = {
  shield: 'help', booster: 'help', 'extra-roll': 'help', 'golden-dice': 'goldenDice', swap: 'help', rocket: 'help',
  mine: 'explosion', sleep: 'trap', freeze: 'freeze', 'bad-dice': 'badDice', exit: 'trap', jail: 'jailBars',
};
const BUZZES = { explosion: 120, trap: [60, 50, 60], star: [40, 40, 40, 40, 90], win: [80, 60, 80, 60, 240] };

// The pawns of an event that stay bright while the rest of the match is dark.
function listPawns({ player, pawn, captured = [], rival }) {
  const others = rival ? [rival] : captured;
  return [{ player, pawn }, ...others.map((other) => ({ player: other.player, pawn: other.pawn }))];
}

function listBrightPawns(events) {
  const unique = new Map(events.flatMap(listPawns).map((pawn) => [`${pawn.player} ${pawn.pawn}`, pawn]));
  return [...unique.values()];
}

// onShow receives the players as they are after each event, and the event.
export function createTurnPlayback({ table, pace, sound, vibrate, isStill, onShow }) {
  const { board } = table;
  let players;

  async function walk({ player, pawn, steps, cause }) {
    if (!steps.length) return;
    const jumps = traceWalk(board, players[player].color, table.getPlace({ player, pawn }), steps);
    if (cause) table.addPiece(drawTrail(jumps, getEffectColor(cause)));
    table.jumpPawn({ player, pawn }, jumps, { duration: steps.length * HOP_MS });
    if (isStill()) {
      sound.play('hop', 0);
      await pace.wait(STILL_MS);
      return;
    }
    for (const index of steps.keys()) {
      await pace.wait(HOP_MS);
      sound.play('hop', index);
    }
  }

  // Everyone knows what a 21 is: its sign goes with the leap, out of its way.
  async function leap({ player, pawn, steps }, sign) {
    const start = table.getPlace({ player, pawn });
    const end = getCenter(board, players[player].color, steps[0]);
    const jump = traceLeap(start, end);
    table.addPiece(drawTrampoline(start), POP);
    table.showSign(sign, jump);
    sound.play('leap');
    table.jumpPawn({ player, pawn }, [jump], { growth: LEAP_GROWTH, duration: LEAP_MS });
    await pace.wait(LEAP_MS);
    table.addPiece(drawLandingStars(end), POP);
    await pace.waitOrSkip(LEAP_REST_MS);
  }

  async function fly({ player, pawn, steps }) {
    const jump = traceLeap(table.getPlace({ player, pawn }), getCenter(board, players[player].color, steps[0]));
    table.addPiece(drawTrail([jump], getEffectColor('rocket')));
    table.boardRocket({ player, pawn });
    sound.play('rocket');
    table.jumpPawn({ player, pawn }, [jump], { growth: FLIGHT_GROWTH, duration: FLIGHT_MS, isPointed: true });
    await pace.wait(FLIGHT_MS);
    table.leaveRocket({ player, pawn });
    table.addPiece(drawLandingStars(jump.end), POP);
  }

  async function goBackToExit({ player, pawn, steps }) {
    const jump = traceReturn(table.getPlace({ player, pawn }), getCenter(board, players[player].color, steps[0]));
    table.addPiece(drawTrail([jump], getEffectColor('exit')));
    sound.play('return');
    table.jumpPawn({ player, pawn }, [jump], { duration: RETURN_MS });
    await pace.wait(RETURN_MS);
  }

  async function swapPlaces({ player, pawn, rival }) {
    const swapped = [{ player, pawn }, rival];
    const jumps = traceSwap(...swapped.map(table.getPlace));
    table.addPiece(jumps.map((jump) => drawTrail([jump], getEffectColor('swap'))).join(''));
    sound.play('swap');
    swapped.forEach((mover, index) => table.jumpPawn(mover, [jumps[index]], { growth: SWAP_GROWTH, duration: SWAP_MS }));
    await pace.wait(SWAP_MS);
  }

  async function bounceToJail(event, victims) {
    const places = placePawns(showEvent(players, event));
    for (const color of new Set(victims.map(({ player }) => players[player].color))) table.addPiece(drawJailHighlight(board, color));
    for (const victim of victims) {
      const jumps = traceJailBounces(table.getPlace(victim), places[victim.player][victim.pawn]);
      table.addPiece(drawTrail(jumps));
      table.jumpPawn(victim, jumps, { growth: BOUNCE_GROWTH, duration: JAIL_BOUNCES.length * JAIL_BOUNCE_MS });
    }
    for (const index of JAIL_BOUNCES) {
      await pace.wait(JAIL_BOUNCE_MS);
      sound.play('jailBounce', index);
    }
  }

  async function explode(event, victims) {
    table.addPiece(drawExplosion(table.getPlace(victims[0])), POP);
    sound.play('explosion');
    vibrate(BUZZES.explosion);
    await pace.wait(EXPLOSION_MS);
    await bounceToJail(event, victims);
  }

  async function find({ player, pawn, effect: { type } }) {
    const place = table.getPlace({ player, pawn });
    if (type === 'mine') table.addPiece(drawExplosion(place), POP);
    table.addPiece(drawFoundEffect(place, type), POP);
    sound.play(FOUND_SOUNDS[type]);
    if (DEBUFFS.includes(type)) vibrate(BUZZES.trap);
    await pace.wait(FOUND_MS);
  }

  async function useShield(event) {
    table.addPiece(drawFoundEffect(table.getPlace(event), 'shield'), POP);
    sound.play('shield');
    await pace.wait(FOUND_MS);
  }

  async function goToJail(event) {
    table.cagePawn(event);
    await bounceToJail(event, [event]);
  }

  async function leaveJail({ player, pawns }) {
    for (const pawn of pawns) {
      table.jumpPawn({ player, pawn }, traceWalk(board, players[player].color, table.getPlace({ player, pawn }), [0]), { duration: 2 * HOP_MS });
    }
    sound.play('hop', 0);
    await pace.wait(2 * HOP_MS);
  }

  async function celebrate(soundName, buzz, time) {
    table.addPiece(drawLandingStars(ORIGIN), POP);
    sound.play(soundName);
    vibrate(buzz);
    await pace.wait(time);
    table.closeScene();
  }

  const MOVERS = { rocket: fly, exit: goBackToExit };

  // Some news only change the card: they need the time to read it, after it has changed.
  const TELLERS = {
    'jail-exit': leaveJail,
    move: (event, sign) => (event.isLeap ? leap(event, sign) : (MOVERS[event.cause] ?? walk)(event)),
    swap: swapPlaces,
    'turn-skipped': () => pace.wait(LAST_LOOK_MS),
    'next-turn': () => pace.wait(LAST_LOOK_MS),
    capture: (event) => explode(event, event.captured),
    soplo: (event) => explode(event, [event]),
    found: find,
    'shield-used': useShield,
    jailed: goToJail,
    star: () => celebrate('star', BUZZES.star, STAR_MS),
    win: () => celebrate('victory', BUZZES.win, WIN_MS),
  };

  async function tell(event, sign) {
    await TELLERS[event.type]?.(event, sign);
    players = showEvent(players, event);
    onShow(players, event);
    if (event.type === 'next-turn') sound.play('turnChange');
    if (event.type in NEWS_MS) await pace.wait(NEWS_MS[event.type]);
  }

  async function tellAll(events, sign) {
    for (const event of events) await tell(event, sign);
  }

  async function readSign(sign, time) {
    await pace.wait(SCENE_REST_MS);
    table.showSign(sign);
    if (sign.kind === 'soplo') sound.play('soplo');
    await pace.waitOrSkip(time);
  }

  async function playScene({ events, sign }, signTime) {
    table.openScene(sign.kind, listBrightPawns(events));
    await tellAll(events, sign);
    if (sign.kind !== 'leap') await readSign(sign, signTime);
    table.closeScene();
  }

  return {
    async play(events, playersBefore) {
      players = playersBefore;
      let signCount = 0;
      for (const scene of groupScenes(events, players)) {
        if (scene.sign) {
          await playScene(scene, findSignTime(signCount));
          signCount += 1;
        } else {
          await tellAll(scene.events);
        }
        table.settle(players);
      }
    },
  };
}
