import { createSpeaker } from '../../../shared/speaker.js';

const SILENCE = 0.0001;
const ATTACK = 0.012;
const HIGHER = 7;
const FANFARE = [523, 659, 784, 1047];

const raise = (pitch, semitones) => pitch * 2 ** (semitones / 12);

export function createSounds({ createContext }) {
  const speaker = createSpeaker(createContext);

  const playNote = (at, { pitch, length, loudness, shape = 'triangle' }) => {
    const { tone, volume, play } = speaker.createTone(pitch, at, length);
    tone.type = shape;
    volume.setValueAtTime(SILENCE, at);
    volume.exponentialRampToValueAtTime(loudness, at + ATTACK);
    volume.exponentialRampToValueAtTime(SILENCE, at + length);
    play();
  };

  // One after another, a little apart.
  const playNotes = (notes, gap = 0) => speaker.play((now) => notes.forEach((note, index) => playNote(now + 0.01 + index * gap, note)));

  return {
    setMuted: speaker.setMuted,
    playTouch: (index) => playNotes([{ pitch: raise(330, index * 2), length: 0.25, loudness: 0.16 }]),
    playCount: () => playNotes([{ pitch: 440, length: 0.12, loudness: 0.12 }]),
    playJump: (index) => playNotes([{ pitch: 520 + index * 22, length: 0.09, loudness: 0.14, shape: 'square' }]),
    playNumber: (place) => playNotes([0, HIGHER].map((step) => ({ pitch: raise(440, place * 2 + step), length: 0.22, loudness: 0.17 })), 0.09),
    playResult: () => playNotes(FANFARE.map((pitch, index) => ({ pitch, length: index === FANFARE.length - 1 ? 0.6 : 0.2, loudness: 0.18 })), 0.12),
  };
}
