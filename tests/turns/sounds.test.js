import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createSounds } from '../../www/games/turns/src/sounds.js';
import { createFakeContext } from '../shared/fake-audio-context.js';

describe('turns sounds', () => {
  let context, sounds;
  const listen = (play) => {
    context.tones.length = 0;
    play();
    return context.tones.map(({ pitch }) => Math.round(pitch));
  };
  const isRising = (pitches) => pitches.every((pitch, index) => index === 0 || pitch > pitches[index - 1]);

  beforeEach(() => {
    context = createFakeContext();
    sounds = createSounds({ createContext: () => context });
  });

  it('rise with every finger that arrives', () => {
    const pitches = [0, 1, 2, 3].flatMap((index) => listen(() => sounds.playTouch(index)));
    assert.equal(pitches[0], 330);
    assert.ok(isRising(pitches));
  });

  it('rise with every jump of the light', () => {
    const pitches = [0, 1, 2, 3].flatMap((index) => listen(() => sounds.playJump(index)));
    assert.equal(pitches[0], 520);
    assert.ok(isRising(pitches));
  });

  it('tick the countdown always the same', () => {
    assert.deepEqual([listen(sounds.playCount), listen(sounds.playCount)], [[440], [440]]);
  });

  it('give each turn number two notes, higher than the number before', () => {
    const [first, second] = [1, 2].map((place) => listen(() => sounds.playNumber(place)));
    assert.deepEqual([first.length, second.length], [2, 2]);
    assert.ok(isRising(first) && second[0] > first[0]);
  });

  it('celebrate the result with four notes, one after another', () => {
    assert.deepEqual(listen(sounds.playResult), [523, 659, 784, 1047]);
    assert.ok(isRising(context.tones.map(({ at }) => at)));
  });

  it('stay quiet when muted', () => {
    sounds.setMuted(true);
    assert.deepEqual(listen(sounds.playResult), []);
  });
});
