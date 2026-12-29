import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createSounds } from '../../www/games/coin-flip/src/sounds.js';

// Keeps every tone with its pitch, its loudest moment and when it starts.
function createFakeContext() {
  const tones = [];
  const outputs = [];
  return {
    tones,
    outputs,
    currentTime: 0,
    destination: {},
    resume: () => Promise.resolve(),
    createGain() {
      const node = { gain: { value: 1, peak: 0, setValueAtTime(value) { this.peak = Math.max(this.peak, value); }, exponentialRampToValueAtTime(value) { this.peak = Math.max(this.peak, value); } }, connect(next) { if (next === this.destination) outputs.push(node); return next; }, destination: this.destination };
      return node;
    },
    createOscillator() {
      const tone = { type: 'sine', frequency: { value: 0 }, connect(gain) { tone.gain = gain.gain; return gain; }, start(at) { tones.push({ at, pitch: tone.frequency.value, type: tone.type, peak: tone.gain.peak }); }, stop() {} };
      return tone;
    },
  };
}

describe('coin sounds', () => {
  let context, contextCount, isStill, sounds;
  const near = (expected) => (value) => Math.abs(value - expected) < 1e-9;
  const ringsAt = (pitch) => context.tones.filter((tone) => tone.type === 'sine' && tone.pitch === pitch);
  const melody = () => context.tones.filter(({ type }) => type === 'triangle').map(({ pitch }) => pitch);

  beforeEach(() => {
    context = createFakeContext();
    contextCount = 0;
    isStill = false;
    sounds = createSounds({ createContext: () => { contextCount += 1; return context; }, isStill: () => isStill });
  });

  it('ring as approved: the flick, the landing 1.35 seconds later and three bounces', () => {
    sounds.playFlip(['heads']);
    const [flick] = ringsAt(1900);
    const [landing] = ringsAt(1500);
    assert.ok(near(1.35)(landing.at - flick.at));
    assert.ok(near(0.16 / 1.5)(flick.peak) && near(0.24 / 1.5)(landing.peak));
    assert.deepEqual([1650, 1750, 1800].map((pitch) => ringsAt(pitch).length), [1, 1, 1]);
    assert.equal(ringsAt(2900).length, 10);
  });

  it('end with the notes of the side that came up', () => {
    sounds.playFlip(['heads']);
    assert.deepEqual(melody(), [523, 784]);
    context.tones.length = 0;
    sounds.playFlip(['tails']);
    assert.deepEqual(melody(), [440, 587]);
  });

  it('land once per coin, slightly apart, with a single flick and the notes of the side with more coins', () => {
    sounds.playFlip(['tails', 'heads', 'tails']);
    const landings = ringsAt(1500);
    assert.equal(landings.length, 3);
    assert.ok(landings[0].at < landings[1].at && landings[1].at < landings[2].at);
    assert.equal(ringsAt(1900).length, 1);
    assert.deepEqual(melody(), [440, 587]);
  });

  it('are never louder with several coins', () => {
    const loudness = (sides) => {
      context.tones.length = 0;
      sounds.playFlip(sides);
      // How much of each landing is still ringing when the last one is heard.
      const landings = ringsAt(1500);
      const last = landings.at(-1).at;
      return landings.reduce((sum, { at, peak }) => sum + peak * (0.0001 / peak) ** ((last - at) / 0.7), 0);
    };
    const alone = loudness(['heads']);
    assert.ok(loudness(['heads', 'heads']) <= alone);
    assert.ok(loudness(['heads', 'heads', 'heads']) <= alone);
  });

  it('are short when the player prefers less motion', () => {
    isStill = true;
    sounds.playFlip(['heads']);
    assert.equal(ringsAt(1900).length + ringsAt(2900).length + ringsAt(1650).length, 0);
    assert.ok(ringsAt(1500)[0].at < 0.2);
    assert.deepEqual(melody(), [523, 784]);
  });

  it('stay quiet when muted, even halfway through a flip', () => {
    sounds.setMuted(true);
    sounds.playFlip(['heads']);
    assert.deepEqual([contextCount, context.tones.length], [0, 0]);
    sounds.setMuted(false);
    sounds.playFlip(['heads']);
    sounds.setMuted(true);
    assert.deepEqual(context.outputs.map(({ gain }) => gain.value), [0]);
    sounds.setMuted(false);
    sounds.playFlip(['heads']);
    assert.deepEqual([contextCount, context.outputs[0].gain.value], [1, 1]);
  });

  it('never stop the game where there is no audio', () => {
    const silent = createSounds({ createContext: () => { throw new Error('No audio'); }, isStill: () => false });
    assert.doesNotThrow(() => { silent.playFlip(['heads']); silent.setMuted(true); });
  });
});
