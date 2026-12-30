import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createSpeaker } from '../../www/shared/speaker.js';
import { createFakeContext } from './fake-audio-context.js';

describe('speaker', () => {
  let context, contextCount, speaker, allowSound;
  const playTone = () => speaker.play((now) => speaker.createTone(440, now, 0.1).play());
  const open = (changes) => {
    context = createFakeContext(changes);
    contextCount = 0;
    speaker = createSpeaker(() => { contextCount += 1; return context; });
  };
  // As browsers do: silent, and the clock stopped, until the first tap lets the sound out.
  const openBlocked = () => {
    const isAllowed = new Promise((resolve) => { allowSound = () => { context.state = 'running'; resolve(); return isAllowed; }; });
    open({ state: 'suspended', resume: () => isAllowed });
  };

  beforeEach(() => {
    mock.timers.enable({ apis: ['Date'] });
    open();
  });
  afterEach(() => mock.timers.reset());

  it('plays through a single context', () => {
    playTone();
    playTone();
    assert.deepEqual([contextCount, context.tones.map(({ pitch }) => pitch)], [1, [440, 440]]);
  });

  it('opens no context while muted, and silences what is already playing', () => {
    speaker.setMuted(true);
    playTone();
    assert.equal(contextCount, 0);
    speaker.setMuted(false);
    playTone();
    speaker.setMuted(true);
    assert.equal(context.outputs[0].gain.value, 0);
  });

  it('plays a sound that had to wait only a moment', async () => {
    openBlocked();
    playTone();
    assert.equal(context.tones.length, 0);
    mock.timers.tick(50);
    await allowSound();
    assert.equal(context.tones.length, 1);
  });

  it('forgets the sounds nobody could hear in time, instead of playing them all at once', async () => {
    openBlocked();
    playTone();
    playTone();
    mock.timers.tick(2000);
    await allowSound();
    assert.equal(context.tones.length, 0);
    playTone();
    assert.equal(context.tones.length, 1);
  });

  it('never stops the game where there is no audio', async () => {
    speaker = createSpeaker(() => { throw new Error('No audio'); });
    assert.doesNotThrow(() => { playTone(); speaker.setMuted(true); });
    open({ state: 'suspended', resume: () => Promise.reject(new Error('Closed')) });
    assert.doesNotThrow(playTone);
    await Promise.resolve();
  });
});
