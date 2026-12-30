// Every sound is made of a few plain tones: there is nothing to load, and it is light for a slow tablet.
import { createSpeaker } from '../../../shared/speaker.js';

const SILENCE = 0.0001;
const ATTACK = 0.012;
const FIRST_HOP = 392;
// A scale without sour notes, however long the move is.
const HOP_STEPS = [0, 2, 4, 7, 9];
const SEMITONES = 12;
const FANFARE = [523, 659, 784, 1047];

const raise = (pitch, semitones) => pitch * 2 ** (semitones / SEMITONES);
// The same tone at several pitches, one after another.
const createMelody = (pitches, gap, tone) => pitches.map((pitch, index) => ({ pitches: [pitch], delay: index * gap, ...tone }));

function createHop(index) {
  const octave = Math.floor(index / HOP_STEPS.length);
  const pitch = raise(FIRST_HOP, octave * SEMITONES + HOP_STEPS[index % HOP_STEPS.length]);
  return [{ pitches: [pitch, pitch * 1.12], length: 0.09, loudness: 0.16 }];
}

// Knocks that come closer to silence as the dice stop.
const DICE_ROLL = [[0, 340], [0.07, 270], [0.12, 390], [0.2, 300], [0.27, 420], [0.37, 280], [0.5, 330]].flatMap(([delay, pitch], index) => {
  const loudness = 0.26 - index * 0.03;
  return [
    { pitches: [pitch, pitch / 2], delay, length: 0.07, loudness, attack: 0.002 },
    { pitches: [pitch * 5], delay, length: 0.025, loudness: loudness / 3, attack: 0.002 },
  ];
});

// The trampoline sinks, and then throws the pawn.
const LEAP = [
  { pitches: [190, 95], length: 0.16, loudness: 0.3, shape: 'sine' },
  { pitches: [180, 1150], delay: 0.12, length: 0.8, loudness: 0.2, shape: 'sine' },
  { pitches: [360, 2300], delay: 0.12, length: 0.8, loudness: 0.04 },
];

// The engine starts, the rocket climbs, and bells as it lands.
const ROCKET = [
  { pitches: [55, 110], length: 1.2, loudness: 0.1, shape: 'sawtooth' },
  { pitches: [150, 420, 1700], length: 1.2, loudness: 0.2, shape: 'sine' },
  ...createMelody([1319, 1568, 2093], 0.08, { length: 0.3, loudness: 0.12, shape: 'sine' }).map((bell) => ({ ...bell, delay: bell.delay + 1.28 })),
];

// A whistle that falls all the way back, and a soft landing.
const RETURN = [
  { pitches: [740, 560, 175], length: 1.1, loudness: 0.2, shape: 'sine' },
  { pitches: [150, 70], delay: 1.12, length: 0.25, loudness: 0.3 },
];

const SWAP = [
  { pitches: [330, 990], length: 0.7, loudness: 0.16, shape: 'sine' },
  { pitches: [990, 330], length: 0.7, loudness: 0.16, shape: 'sine' },
  { pitches: [660, 1320], delay: 0.72, length: 0.2, loudness: 0.14 },
];

// Tones that do not match each other sound like a rumble.
const EXPLOSION = [
  { pitches: [160, 38], length: 0.6, loudness: 0.42, shape: 'sine', attack: 0.004 },
  ...[233, 171, 127, 89].map((pitch) => ({ pitches: [pitch, pitch / 4], length: 0.5, loudness: 0.07, shape: 'sawtooth', attack: 0.004 })),
];

const createJailBounce = (index) => [{ pitches: [420 - index * 80, 170 - index * 30], length: 0.16, loudness: 0.26 }];

// "Wiu": a voice that goes up and comes down, and bells to finish.
const STAR = [
  { pitches: [320, 1250, 720], length: 0.6, loudness: 0.26 },
  ...createMelody([1047, 1319, 1568], 0.09, { length: 0.35, loudness: 0.12, shape: 'sine' }).map((bell) => ({ ...bell, delay: bell.delay + 0.55 })),
];

const DOUBLE = createMelody([784, 1175, 784, 1175], 0.09, { length: 0.14, loudness: 0.17 });
const HELP = createMelody(FANFARE, 0.1, { length: 0.16, loudness: 0.17 });
const TRAP = createMelody([330, 247, 196], 0.14, { length: 0.18, loudness: 0.07, shape: 'square' });

const GOLDEN_DICE = createMelody([1047, 1319, 1568, 2093, 2637], 0.07, { length: 0.4, loudness: 0.1, shape: 'sine' });
// A die that falls badly.
const BAD_DICE = createMelody([233, 220, 147], 0.16, { length: 0.22, loudness: 0.09, shape: 'sawtooth' });
// Thin ice that closes around the pawn.
const FREEZE = createMelody([2794, 2349, 2489, 1976, 1865], 0.08, { length: 0.35, loudness: 0.08, shape: 'sine', attack: 0.003 });

// Iron: high tones out of tune that ring, two light knocks and the door.
const createRing = (delay, length, loudness) => [311, 829, 1373, 2089].map((pitch, index) => ({
  pitches: [pitch], delay, length: length / (index + 1), loudness: loudness / (index + 1), attack: 0.003,
}));
const JAIL_BARS = [...createRing(0, 0.15, 0.12), ...createRing(0.12, 0.15, 0.12), ...createRing(0.26, 0.8, 0.28)];

// A horn that opens slowly: the higher tones arrive after the low one.
const createHornNote = ({ from, to, delay, length }) => [[1, 0.16, 0.2], [2, 0.1, 0.5], [3, 0.06, 0.6]].map(([harmonic, loudness, opening]) => ({
  pitches: [from * harmonic, to * harmonic], delay, length, loudness, attack: length * opening,
}));
const SOPLO = [
  { from: 330, to: 305, delay: 0, length: 0.3 },
  { from: 300, to: 275, delay: 0.34, length: 0.3 },
  { from: 270, to: 180, delay: 0.68, length: 0.8 },
].flatMap(createHornNote);

const SHIELD = createMelody([880, 1320, 1760], 0.05, { length: 0.45, loudness: 0.13, shape: 'sine' });
const TURN_CHANGE = createMelody([587, 880], 0.11, { length: 0.14, loudness: 0.12 });
const VICTORY = [
  ...createMelody(FANFARE, 0.14, { length: 0.26, loudness: 0.2 }),
  ...FANFARE.map((pitch) => ({ pitches: [pitch], delay: 0.6, length: 0.8, loudness: 0.12 })),
];

export function createSounds({ createContext }) {
  const speaker = createSpeaker(createContext);

  const playTone = (at, { pitches, length, loudness, shape = 'triangle', attack = ATTACK }) => {
    const { tone, volume, play } = speaker.createTone(pitches[0], at, length);
    tone.type = shape;
    tone.frequency.setValueAtTime(pitches[0], at);
    pitches.slice(1).forEach((pitch, index) => tone.frequency.exponentialRampToValueAtTime(pitch, at + (length * (index + 1)) / (pitches.length - 1)));
    volume.setValueAtTime(SILENCE, at);
    volume.exponentialRampToValueAtTime(loudness, at + attack);
    volume.exponentialRampToValueAtTime(SILENCE, at + length);
    play();
  };
  const playTones = (tones) => speaker.play((now) => tones.forEach((tone) => playTone(now + (tone.delay ?? 0), tone)));

  return {
    setMuted: speaker.setMuted,
    playDiceRoll: () => playTones(DICE_ROLL),
    // For each square of a move, counted from 0.
    playHop: (index) => playTones(createHop(index)),
    playLeap: () => playTones(LEAP),
    playRocket: () => playTones(ROCKET),
    playReturn: () => playTones(RETURN),
    playSwap: () => playTones(SWAP),
    playExplosion: () => playTones(EXPLOSION),
    // For each of the three bounces, counted from 0.
    playJailBounce: (index) => playTones(createJailBounce(index)),
    playStar: () => playTones(STAR),
    playDouble: () => playTones(DOUBLE),
    playHelp: () => playTones(HELP),
    playTrap: () => playTones(TRAP),
    playGoldenDice: () => playTones(GOLDEN_DICE),
    playBadDice: () => playTones(BAD_DICE),
    playFreeze: () => playTones(FREEZE),
    playJailBars: () => playTones(JAIL_BARS),
    playSoplo: () => playTones(SOPLO),
    playShield: () => playTones(SHIELD),
    playTurnChange: () => playTones(TURN_CHANGE),
    playVictory: () => playTones(VICTORY),
  };
}
