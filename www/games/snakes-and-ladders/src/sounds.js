import { playExplosion, playTone, playVoice } from './synth.js';

// "Buá, buá, buaaá": the teasing of whoever falls.
const wah = (from, to, seconds) => ({ seconds, pitch: [from, to], vowels: ['u', 'a', 'a', 'u'] });

// The word, voice and timing of each kind of jump.
export const CUES = {
  ladder: {
    word: '¡Wiuuu!', color: '#ffc145',
    voice: { seconds: 0.85, pitch: [280, 900, 640], vowels: ['u', 'i', 'u'] },
    slide: [400, 1500], slideAt: 0.1, delayMs: 100,
    finale: [784, 988, 1175, 1568], taunt: [], restMs: 450,
  },
  snake: {
    word: '¡Ups!', color: '#ff5d47',
    voice: { seconds: 0.24, pitch: [430, 250], vowels: ['u', 'u'], puff: true },
    slide: [900, 110], slideAt: 0.5, delayMs: 500,
    finale: [98, 65], taunt: [wah(330, 305, 0.3), wah(300, 275, 0.3), wah(270, 190, 0.8)], restMs: 1500,
  },
};

const HOP_SCALE = [392, 440, 494, 587, 659, 784];
export const hopPitch = (step) => HOP_SCALE[step];

const VICTORY_NOTES = [523, 659, 784, 1047];
const GOOD_SIGN = { notes: [523, 659, 784, 1047], type: 'triangle', volume: 0.18 };
const BAD_SIGN = { notes: [330, 220, 330, 220], type: 'square', volume: 0.07 };

function playJump(context, { voice, slide, slideAt, finale, taunt }, moveMs) {
  const seconds = moveMs / 1000;
  const end = slideAt + seconds;
  playVoice(context, voice);
  playTone(context, { from: slide[0], to: slide[1], seconds, delay: slideAt, volume: 0.1, type: 'sine' });
  finale.forEach((from, index) => playTone(context, { from, seconds: 0.22, delay: end + index * 0.09, volume: 0.22 }));
  let delay = end + 0.15;
  for (const note of taunt) {
    playVoice(context, note, delay);
    delay += note.seconds + 0.04;
  }
}

function playPop(context) {
  playTone(context, { from: 420, to: 1900, seconds: 0.09, volume: 0.3, type: 'sine' });
  [1568, 2093, 2637].forEach((from, index) => playTone(context, { from, seconds: 0.14, delay: 0.1 + index * 0.07, volume: 0.12 }));
}

export function createSounds({ createContext, isOn }) {
  let context;
  const play = (perform) => {
    if (!isOn()) return;
    try {
      context ??= createContext();
      context.resume();
      perform(context);
    } catch {
      // The game goes on without sound.
    }
  };
  const tone = (options) => play((audio) => playTone(audio, options));

  return {
    playDieTick: (tick) => tone({ from: 180 + tick * 25 }),
    playHop: (step) => tone({ from: hopPitch(step) }),
    playRung: (rung) => tone({ from: 330 + rung * 45 }),
    playJump: (kind, moveMs) => play((audio) => playJump(audio, CUES[kind], moveMs)),
    playSign(isGood) {
      const { notes, type, volume } = isGood ? GOOD_SIGN : BAD_SIGN;
      notes.forEach((from, index) => tone({ from, seconds: 0.16, delay: index * 0.13, type, volume }));
    },
    playLaunch: () => tone({ from: 180, to: 1150, seconds: 0.8, type: 'sine' }),
    playExplosion: () => play(playExplosion),
    playPop: () => play(playPop),
    playReshuffle: () => tone({ from: 200, to: 1100, seconds: 0.5 }),
    playCountdown: (secondsLeft) => tone({ from: secondsLeft === 1 ? 880 : 440 }),
    playLostTurn: () => tone({ from: 300, to: 160, seconds: 0.5 }),
    playTurnCallStart: () => tone({ from: 587, seconds: 0.12 }),
    playTurnCallEnd: () => tone({ from: 880, seconds: 0.2 }),
    playVictory: () => VICTORY_NOTES.forEach((from, index) => tone({ from, seconds: 0.3, delay: index * 0.14 })),
  };
}
