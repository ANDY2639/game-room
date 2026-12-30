import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createGame } from '../../www/games/turns/src/game.js';

const COUNTDOWN_MS = 2900;
const spotOf = (id) => ({ x: id / 20, y: 0.5 });

describe('turns game', () => {
  let game, view, seen, saved, played, isStill;

  const start = ({ isMuted = false, random = Math.random } = {}) => {
    seen = [];
    played = [];
    const note = (name) => (value) => played.push([name, value]);
    game = createGame({
      storage: { load: () => ({ isMuted }), save: (settings) => { saved = settings; } },
      sounds: Object.fromEntries(['setMuted', 'playTouch', 'playCount', 'playJump', 'playNumber', 'playResult'].map((name) => [name, note(name)])),
      views: [{ update: (state) => { view = state; seen.push(state); } }],
      isStill: () => isStill,
      random,
    });
  };
  const place = (...ids) => ids.forEach((id) => game.placeFinger({ id, spot: spotOf(id) }));
  const wait = (time) => mock.timers.tick(time);
  const finish = () => { for (let step = 0; step < 1000 && !['chosen', 'ordered'].includes(view.phase); step += 1) wait(100); };
  const placedIds = () => view.fingers.map(({ id }) => id);
  const heard = (name) => played.filter(([sound]) => sound === name).length;

  beforeEach(() => {
    mock.timers.enable({ apis: ['setTimeout'] });
    isStill = false;
    start();
  });
  afterEach(() => mock.timers.reset());

  it('opens empty, choosing who starts', () => {
    assert.deepEqual([view.phase, view.mode, view.fingers], ['waiting', 'first', []]);
  });

  it('waits while there is only one finger', () => {
    place(1);
    wait(10_000);
    assert.deepEqual([view.phase, placedIds()], ['waiting', [1]]);
  });

  it('counts 3, 2, 1 with two fingers and then chooses', () => {
    place(1, 2);
    const counts = [view.count];
    for (const time of [500, 800, 800]) { wait(time); counts.push(view.count); }
    assert.deepEqual([view.phase, counts], ['counting', [3, 3, 2, 1]]);
    wait(799);
    assert.equal(view.phase, 'counting');
    wait(1);
    assert.equal(view.phase, 'choosing');
    assert.equal(heard('playCount'), 3);
  });

  for (const [name, change] of Object.entries({ arrives: () => place(3), leaves: () => game.liftFinger(4) })) {
    it(`starts the countdown again when a finger ${name}`, () => {
      place(1, 2, 4);
      wait(COUNTDOWN_MS - 100);
      change();
      assert.deepEqual([view.phase, view.count], ['counting', 3]);
      wait(COUNTDOWN_MS - 1);
      assert.equal(view.phase, 'counting');
      wait(1);
      assert.equal(view.phase, 'choosing');
    });
  }

  it('stops counting when a single finger is left', () => {
    place(1, 2);
    game.liftFinger(1);
    wait(10_000);
    assert.deepEqual([view.phase, placedIds()], ['waiting', [2]]);
  });

  it('follows a finger that slides, without starting the countdown again', () => {
    place(1, 2);
    wait(1300);
    game.moveFinger({ id: 2, spot: { x: 0.9, y: 0.9 } });
    assert.deepEqual([view.fingers[1].spot, view.count], [{ x: 0.9, y: 0.9 }, 2]);
  });

  it('is not disturbed by an eleventh finger', () => {
    place(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);
    wait(1300);
    place(11);
    game.liftFinger(11);
    assert.deepEqual([view.fingers.length, view.count, heard('playTouch')], [10, 2, 10]);
  });

  it('lights one finger after another and chooses the last one lit', () => {
    place(1, 2, 3);
    finish();
    const lit = seen.filter(({ phase, litId }) => phase === 'choosing' && litId !== null).map(({ litId }) => litId);
    assert.deepEqual([view.phase, view.litId, lit.length], ['chosen', lit.at(-1), 16]);
    assert.deepEqual([heard('playJump'), heard('playResult')], [16, 1]);
  });

  it('changes nothing once it is choosing, whoever lifts, moves or arrives', () => {
    place(1, 2, 3);
    wait(COUNTDOWN_MS);
    const { fingers } = view;
    game.liftFinger(1);
    game.moveFinger({ id: 2, spot: { x: 0, y: 0 } });
    place(4);
    assert.deepEqual([view.phase, view.fingers], ['choosing', fingers]);
    finish();
    game.liftFinger(2);
    game.liftFinger(3);
    assert.deepEqual([view.phase, view.fingers], ['chosen', fingers]);
  });

  it('gives every finger a number, from one to the last', () => {
    game.chooseMode('order');
    place(1, 2, 3, 4);
    finish();
    assert.equal(view.phase, 'ordered');
    assert.deepEqual([...view.order].sort(), [1, 2, 3, 4]);
    assert.deepEqual(played.filter(([name]) => name === 'playNumber').map(([, number]) => number), [1, 2, 3, 4]);
  });

  it('only lights fingers that still have no number', () => {
    game.chooseMode('order');
    place(1, 2, 3, 4);
    finish();
    assert.ok(seen.every(({ litId, order }) => !order.includes(litId)));
  });

  it('makes every order just as likely', () => {
    isStill = true;
    const orders = {};
    // Every combination of the three draws that number three fingers: 3 x 2 x 1.
    for (const first of [0, 0.4, 0.7]) {
      for (const second of [0, 0.5]) {
        const draws = [first, second, 0];
        start({ random: () => draws.shift() });
        game.chooseMode('order');
        place(1, 2, 3);
        finish();
        orders[view.order.join()] = true;
      }
    }
    assert.equal(Object.keys(orders).length, 6);
  });

  it('goes straight to the result when the player prefers less motion', () => {
    isStill = true;
    place(1, 2, 3);
    finish();
    assert.equal(heard('playJump'), 1);
  });

  it('starts over with a new touch, but only after a short rest', () => {
    place(1, 2);
    finish();
    place(3);
    assert.equal(view.phase, 'chosen');
    wait(1200);
    place(4);
    assert.deepEqual([view.phase, placedIds(), view.litId], ['waiting', [4], null]);
  });

  it('starts over at once from the button', () => {
    place(1, 2);
    finish();
    game.startOver();
    assert.deepEqual([view.phase, view.fingers], ['waiting', []]);
    place(3);
    assert.deepEqual(placedIds(), [3]);
  });

  it('ignores a finger left over from the round before', () => {
    place(1, 2);
    finish();
    game.startOver();
    place(3, 4);
    wait(1300);
    game.liftFinger(1);
    assert.deepEqual([view.count, placedIds()], [2, [3, 4]]);
  });

  it('starts clean when the mode changes midway', () => {
    place(1, 2);
    wait(COUNTDOWN_MS + 200);
    game.chooseMode('order');
    assert.deepEqual([view.phase, view.mode, view.fingers, view.litId], ['waiting', 'order', [], null]);
    wait(20_000);
    assert.equal(view.phase, 'waiting');
  });

  it('forgets the fingers when the page is left halfway, and keeps a result', () => {
    for (const time of [0, 1000, COUNTDOWN_MS + 200]) {
      place(1, 2);
      wait(time);
      game.leave();
      wait(20_000);
      assert.deepEqual([view.phase, view.fingers], ['waiting', []]);
    }
    place(1, 2);
    finish();
    game.leave();
    assert.equal(view.phase, 'chosen');
  });

  describe('with a mouse', () => {
    it('places a finger with each click and takes it away with a click on it', () => {
      game.click({ spot: spotOf(1) });
      game.click({ spot: spotOf(9) });
      assert.equal(view.phase, 'counting');
      const [{ id }] = view.fingers;
      game.click({ spot: spotOf(1), touchedId: id });
      assert.deepEqual([view.phase, view.fingers.length, view.fingers[0].spot], ['waiting', 1, spotOf(9)]);
    });

    it('starts over with a click on a finger that already has its number', () => {
      game.chooseMode('order');
      game.click({ spot: spotOf(1) });
      game.click({ spot: spotOf(9) });
      finish();
      wait(1200);
      game.click({ spot: spotOf(1), touchedId: view.fingers[0].id });
      assert.deepEqual([view.phase, view.fingers.length], ['waiting', 1]);
    });
  });

  it('remembers the mute', () => {
    start({ isMuted: true });
    assert.deepEqual([view.isMuted, played], [true, [['setMuted', true]]]);
    game.toggleMute();
    assert.deepEqual([view.isMuted, saved.isMuted, played.at(-1)], [false, false, ['setMuted', false]]);
  });
});
