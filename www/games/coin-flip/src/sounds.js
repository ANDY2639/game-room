import { countSides } from './coins.js';
import { FLIGHT_MS, STAGGER_MS } from './timing.js';

// A coin rings with several tones at once, each one fainter and shorter than the one before.
const RING_RATIOS = [1, 1.58, 2.41, 3.3];
const FLICK = { volume: 0.16, pitch: 1900 };
const SPIN = { volume: 0.018, pitch: 2900, count: 10, gap: 0.115 };
const LANDING = { volume: 0.24, pitch: 1500 };
const BOUNCES = [
  { delay: 0.24, volume: 0.12, pitch: 1650 },
  { delay: 0.38, volume: 0.07, pitch: 1750 },
  { delay: 0.46, volume: 0.04, pitch: 1800 },
];
const MELODIES = { heads: [523, 784], tails: [440, 587] };
const SILENCE = 0.0001;

function findMelody(sides) {
  const { heads, tails } = countSides(sides);
  return heads >= tails ? MELODIES.heads : MELODIES.tails;
}

export function createSounds({ createContext, isStill }) {
  let context = null;
  let output;
  let isMuted = false;

  // Browsers only allow sound after a tap, so this waits for the first flip.
  const wakeUp = () => {
    if (!context) {
      const created = createContext();
      output = created.createGain();
      output.connect(created.destination);
      context = created;
    }
    context.resume();
  };

  const createTone = (pitch, at, length) => {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = pitch;
    tone.connect(volume).connect(output);
    return { tone, volume: volume.gain, play: () => { tone.start(at); tone.stop(at + length); } };
  };

  const playRing = (at, { volume: loudest, pitch }) => {
    RING_RATIOS.forEach((ratio, index) => {
      const length = 0.7 / (index + 1);
      const { volume, play } = createTone(pitch * ratio, at, length);
      volume.setValueAtTime(loudest / (index + 1.5), at);
      volume.exponentialRampToValueAtTime(SILENCE, at + length);
      play();
    });
  };

  const playNote = (at, pitch) => {
    const { tone, volume, play } = createTone(pitch, at, 0.3);
    tone.type = 'triangle';
    volume.setValueAtTime(SILENCE, at);
    volume.exponentialRampToValueAtTime(0.16, at + 0.02);
    volume.exponentialRampToValueAtTime(SILENCE, at + 0.28);
    play();
  };

  const playTakeOff = (at) => {
    playRing(at, FLICK);
    for (let turn = 1; turn <= SPIN.count; turn += 1) playRing(at + turn * SPIN.gap, SPIN);
  };

  // The rings of several coins overlap: each one is softer, so that together they are as loud as one.
  const playLanding = (at, softness, bounces) => {
    for (const { delay, volume, pitch } of [{ delay: 0, ...LANDING }, ...bounces]) playRing(at + delay, { volume: volume * softness, pitch });
  };

  const playFlight = (sides) => {
    const isShort = isStill();
    const start = context.currentTime + 0.02;
    const firstLanding = start + (isShort ? 0.1 : FLIGHT_MS / 1000);
    const lastLanding = firstLanding + ((sides.length - 1) * STAGGER_MS) / 1000;
    const melodyStart = lastLanding + (isShort ? 0.15 : 0.55);
    if (!isShort) playTakeOff(start);
    sides.forEach((_, index) => playLanding(firstLanding + (index * STAGGER_MS) / 1000, 1 / Math.sqrt(sides.length), isShort ? [] : BOUNCES));
    findMelody(sides).forEach((pitch, index) => playNote(melodyStart + index * 0.13, pitch));
  };

  return {
    setMuted(value) {
      isMuted = value;
      if (output) output.gain.value = isMuted ? 0 : 1;
    },
    playFlip(sides) {
      if (isMuted) return;
      try {
        wakeUp();
        playFlight(sides);
      } catch {
        // Without audio the game goes on in silence.
      }
    },
  };
}
