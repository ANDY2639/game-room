import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createSounds } from '../../www/games/dice/src/sounds.js';

const createParameter = (peaks) => {
  const parameter = { value: 0 };
  for (const name of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime']) parameter[name] = (value) => { peaks?.push(value); parameter.value = value; };
  return parameter;
};

function createFakeContext() {
  const started = [];
  const peaks = [];
  const createNode = (kind, extra = {}) => ({ kind, connect: (next) => next, start: () => started.push(kind), stop() {}, frequency: createParameter(), Q: createParameter(), gain: createParameter(peaks), playbackRate: createParameter(), ...extra });
  return {
    started, peaks, currentTime: 0, sampleRate: 100, destination: {}, state: 'suspended',
    resume() { this.state = 'running'; return Promise.resolve(); },
    createGain: () => createNode('gain'),
    createOscillator: () => createNode('oscillator'),
    createBiquadFilter: () => createNode('filter'),
    createBufferSource: () => createNode('noise'),
    createBuffer: (_channels, length) => ({ getChannelData: () => new Float32Array(length) }),
  };
}

const knock = (strength) => ({ surface: 'die', strength });

describe('dice sounds', () => {
  let context, contextCount, sounds;

  beforeEach(() => {
    context = createFakeContext();
    contextCount = 0;
    sounds = createSounds({ createContext: () => { contextCount += 1; return context; }, random: () => 0.5 });
  });

  it('wait for the first tap', () => {
    sounds.playImpact(knock(10));
    sounds.playDouble();
    assert.equal(contextCount, 0);
    sounds.unlock();
    sounds.unlock();
    assert.deepEqual([contextCount, context.state], [1, 'running']);
  });

  it('knock louder the harder the hit, and not at all when it is faint', () => {
    sounds.unlock();
    context.started.length = 0;
    sounds.playImpact(knock(0.2));
    assert.equal(context.started.length, 0);
    const loudness = (strength) => {
      context.currentTime += 1;
      context.peaks.length = 0;
      sounds.playImpact(knock(strength));
      return Math.max(...context.peaks);
    };
    assert.ok(loudness(12) > loudness(3));
  });

  it('do not pile up when many dice hit at once', () => {
    sounds.unlock();
    sounds.playImpact(knock(10));
    const { length } = context.started;
    sounds.playImpact(knock(10));
    assert.equal(context.started.length, length);
    context.currentTime += 0.2;
    sounds.playImpact(knock(10));
    assert.ok(context.started.length > length);
  });

  it('stay quiet when muted', () => {
    sounds.unlock();
    context.started.length = 0;
    sounds.setMuted(true);
    sounds.playImpact(knock(10));
    sounds.playDouble();
    assert.equal(context.started.length, 0);
    sounds.setMuted(false);
    sounds.playDouble();
    assert.ok(context.started.length > 0);
  });

  it('never stop the game where there is no audio', () => {
    const silent = createSounds({ createContext: () => { throw new Error('No audio'); }, random: Math.random });
    silent.unlock();
    silent.playImpact(knock(10));
    silent.setRollingSpeed(3);
    silent.playDouble();
  });
});
