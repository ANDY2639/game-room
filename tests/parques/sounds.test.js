import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createSounds } from '../../www/games/parques/src/sounds.js';
import { createFakeContext } from '../shared/fake-audio-context.js';

const LONGEST_SECONDS = 1.8;

// Keeps how each tone glides and when it stops, on top of what the shared one keeps.
function createGlidingContext() {
  const context = createFakeContext();
  const createPlainOscillator = context.createOscillator;
  const glides = [];
  context.createOscillator = () => {
    const tone = createPlainOscillator();
    const glide = { pitches: [], tone };
    const keep = (pitch) => glide.pitches.push(pitch);
    Object.assign(tone.frequency, { setValueAtTime: keep, exponentialRampToValueAtTime: keep });
    const { start } = tone;
    tone.start = (at) => { start(at); Object.assign(glide, { at }); glides.push(glide); };
    tone.stop = (at) => { glide.end = at; };
    return tone;
  };
  return { context, glides };
}

describe('parques sounds', () => {
  let glides, sounds;
  const listen = (play) => {
    glides.length = 0;
    play();
    return glides.map(({ pitches, at, end, tone }) => ({ first: pitches[0], highest: Math.max(...pitches), last: pitches.at(-1), at, end, peak: tone.gain.peak }));
  };
  const isRising = (values) => values.every((value, index) => index === 0 || value > values[index - 1]);
  const listNames = () => Object.keys(sounds).filter((name) => name.startsWith('play'));

  beforeEach(() => {
    const created = createGlidingContext();
    glides = created.glides;
    sounds = createSounds({ createContext: () => created.context });
  });

  it('are there for everything that happens', () => {
    assert.deepEqual(listNames().sort(), [
      'playBadDice', 'playDiceRoll', 'playDouble', 'playExplosion', 'playFreeze', 'playGoldenDice', 'playHelp', 'playHop', 'playJailBars',
      'playJailBounce', 'playLeap', 'playReturn', 'playRocket', 'playShield', 'playSoplo', 'playStar', 'playSwap', 'playTrap',
      'playTurnChange', 'playVictory',
    ]);
  });

  it('are short, and never loud enough to distort', () => {
    for (const name of listNames()) {
      const tones = listen(() => sounds[name](0));
      assert.ok(tones.length > 0, `${name} is silent`);
      assert.ok(Math.max(...tones.map(({ end }) => end)) <= LONGEST_SECONDS, `${name} is too long`);
      for (const { at } of tones) {
        const together = tones.filter((other) => other.at <= at && other.end > at).reduce((sum, { peak }) => sum + peak, 0);
        assert.ok(together <= 1, `${name} is too loud: ${together}`);
      }
    }
  });

  it('rise with every square of a move', () => {
    assert.ok(isRising(Array.from({ length: 12 }, (_, step) => listen(() => sounds.playHop(step))[0].first)));
  });

  it('get lower with every bounce to jail', () => {
    const pitches = [0, 1, 2].map((bounce) => listen(() => sounds.playJailBounce(bounce))[0].first);
    assert.ok(isRising(pitches.toReversed()));
  });

  it('go up in the leap', () => {
    const tones = listen(sounds.playLeap);
    assert.ok(tones.some(({ first, last }) => last > first * 3));
  });

  it('climb with the rocket, and fall on the way back to the exit', () => {
    assert.ok(listen(sounds.playRocket).some(({ first, last }) => last > first * 3));
    assert.ok(listen(sounds.playReturn).every(({ first, last }) => last < first));
  });

  it('cross in a swap: one up, one down', () => {
    const directions = listen(sounds.playSwap).map(({ first, last }) => Math.sign(last - first));
    assert.ok(directions.includes(1) && directions.includes(-1));
  });

  it('say "wiu" for the star: up, and then down', () => {
    const [voice] = listen(sounds.playStar);
    assert.ok(voice.highest > voice.first * 2 && voice.last < voice.highest);
  });

  it('mock with three falling "wah", the last one the longest', () => {
    const tones = listen(sounds.playSoplo);
    const starts = [...new Set(tones.map(({ at }) => at))];
    assert.equal(starts.length, 3);
    const wahs = starts.map((start) => tones.find(({ at }) => at === start));
    assert.ok(isRising(wahs.map(({ first }) => first).toReversed()));
    assert.ok(wahs.every(({ first, last }) => last < first));
    assert.ok(wahs[2].end - wahs[2].at > wahs[0].end - wahs[0].at);
  });

  it('go up for a help and down for a trap', () => {
    const listPitches = (play) => listen(play).map(({ first }) => first);
    assert.ok(isRising(listPitches(sounds.playHelp)));
    const trap = listPitches(sounds.playTrap);
    assert.ok(trap.at(-1) < trap[0]);
  });

  it('stay quiet when muted', () => {
    sounds.setMuted(true);
    assert.deepEqual(listNames().flatMap((name) => listen(() => sounds[name](0))), []);
  });
});
