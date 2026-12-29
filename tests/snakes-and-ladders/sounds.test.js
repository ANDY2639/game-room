import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createGame, JUMPS, playTurn } from '../../www/games/snakes-and-ladders/src/rules.js';
import { createSounds, CUES, hopPitch } from '../../www/games/snakes-and-ladders/src/sounds.js';

describe('sounds', () => {
  it('have a voice and a word for each kind of jump', () => {
    assert.equal(CUES.ladder.word, '¡Wiuuu!');
    assert.equal(CUES.snake.word, '¡Ups!');
    const { jump } = playTurn({ ...createGame([{}, {}]), players: [{ pos: 1 }, { pos: 0 }] }, 3);
    assert.ok(JUMPS[4] && CUES[jump.kind]);
  });

  it('rise with the ladder and fall with the snake', () => {
    const rises = ([from, to]) => to > from;
    assert.ok(rises(CUES.ladder.slide));
    assert.ok(!rises(CUES.snake.slide));
  });

  it('get higher with every cell walked', () => {
    const pitches = [0, 1, 2, 3, 4, 5].map(hopPitch);
    assert.deepEqual(pitches, [...pitches].sort((a, b) => a - b));
    assert.equal(new Set(pitches).size, 6);
  });

  it('end the snake with a teasing that goes down', () => {
    const starts = CUES.snake.taunt.map((v) => v.pitch[0]);
    assert.ok(starts.length >= 3);
    assert.deepEqual(starts, [...starts].sort((a, b) => b - a));
    assert.equal(CUES.ladder.taunt.length, 0);
  });

  describe('while playing', () => {
    let isOn, contextCount, pitches, sounds;

    beforeEach(() => {
      isOn = true;
      contextCount = 0;
      pitches = [];
      const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
      const context = {
        currentTime: 0,
        resume() {},
        createGain: () => ({ gain: param, connect() {} }),
        createOscillator: () => ({ frequency: { ...param, setValueAtTime: (pitch) => pitches.push(pitch) }, connect() {}, start() {}, stop() {} }),
      };
      sounds = createSounds({ createContext: () => { contextCount += 1; return context; }, isOn: () => isOn });
    });

    it('stay quiet when the sound is off', () => {
      isOn = false;
      sounds.playVictory();
      assert.deepEqual([contextCount, pitches], [0, []]);
      isOn = true;
      sounds.playVictory();
      assert.deepEqual(pitches, [523, 659, 784, 1047]);
    });

    it('open the audio only once', () => {
      sounds.playHop(0);
      sounds.playHop(1);
      assert.deepEqual([contextCount, pitches], [1, [392, 440]]);
    });

    it('do not stop the game where there is no audio', () => {
      const silent = createSounds({ createContext: () => { throw new Error('no audio'); }, isOn: () => true });
      assert.doesNotThrow(() => silent.playJump('ladder', 1200));
    });
  });
});
