const FAINTEST_HIT = 0.8;
const LOUDEST_HIT = 16;
const TIME_BETWEEN_HITS = 0.035;
const FASTEST_ROLL = 14;

// Dice against dice click high and dry; the felt is dull; the wood is in between.
const SURFACES = {
  die: { pitch: 1900, length: 0.05, thud: 0.35 },
  wall: { pitch: 750, length: 0.09, thud: 0.8 },
  felt: { pitch: 420, length: 0.11, thud: 1 },
};

function createNoise(context, random) {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = random() * 2 - 1;
  return buffer;
}

export function createSounds({ createContext, random }) {
  let context = null;
  let noise;
  let output;
  let rolling;
  let isMuted = false;
  let lastHitTime = -Infinity;

  const canPlay = () => context !== null && !isMuted;

  const fadeOut = (volume, length, start = context.currentTime) => {
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(output);
    return gain;
  };

  const playNoise = (type, frequency, volume, length) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 1.2;
    source.connect(filter).connect(fadeOut(volume, length));
    source.start(context.currentTime, random() * 0.8, length);
  };

  const playThud = (frequency, volume, length) => {
    const oscillator = context.createOscillator();
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(frequency / 2, context.currentTime + length);
    oscillator.connect(fadeOut(volume, length));
    oscillator.start();
    oscillator.stop(context.currentTime + length);
  };

  // A steady rumble that is always on, and silent until the dice roll.
  const startRolling = () => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    rolling = context.createGain();
    rolling.gain.value = 0;
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    source.connect(filter).connect(rolling).connect(output);
    source.start();
  };

  const start = () => {
    const created = createContext();
    noise = createNoise(created, random);
    output = created.createGain();
    output.gain.value = 0.7;
    output.connect(created.destination);
    context = created;
    startRolling();
  };

  return {
    // Browsers only allow sound after a tap, so this belongs in one. Without audio the game goes on in silence.
    unlock() {
      try {
        if (!context) start();
        if (context.state === 'suspended') context.resume();
      } catch {
        context = null;
      }
    },
    setMuted(value) {
      isMuted = value;
      if (context && isMuted) rolling.gain.setTargetAtTime(0, context.currentTime, 0.02);
    },
    playImpact({ surface, strength }) {
      if (!canPlay() || strength < FAINTEST_HIT || context.currentTime - lastHitTime < TIME_BETWEEN_HITS) return;
      lastHitTime = context.currentTime;
      const loudness = Math.min(strength / LOUDEST_HIT, 1);
      const { pitch, length, thud } = SURFACES[surface];
      const variation = 0.85 + random() * 0.3;
      playNoise('bandpass', pitch * variation, 0.15 + loudness * 0.75, length);
      playThud(pitch * 0.35 * variation, thud * loudness * 0.6 + 0.01, length);
    },
    setRollingSpeed(speed) {
      if (canPlay()) rolling.gain.setTargetAtTime(Math.min(speed / FASTEST_ROLL, 1) * 0.35, context.currentTime, 0.05);
    },
    // "Wiii": a voice that slides up with a little tremble, and three bells to finish.
    playDouble() {
      if (!canPlay()) return;
      const now = context.currentTime;
      const voice = context.createOscillator();
      voice.type = 'triangle';
      voice.frequency.setValueAtTime(420, now);
      voice.frequency.exponentialRampToValueAtTime(1350, now + 0.4);
      const tremble = context.createOscillator();
      const trembleDepth = context.createGain();
      tremble.frequency.value = 11;
      trembleDepth.gain.value = 28;
      tremble.connect(trembleDepth).connect(voice.frequency);
      voice.connect(fadeOut(0.4, 0.75));
      for (const oscillator of [voice, tremble]) {
        oscillator.start(now);
        oscillator.stop(now + 0.75);
      }
      [1047, 1319, 1568].forEach((frequency, index) => {
        const bell = context.createOscillator();
        const start = now + 0.4 + index * 0.09;
        bell.frequency.value = frequency;
        bell.connect(fadeOut(0.22, 0.4, start));
        bell.start(start);
        bell.stop(start + 0.4);
      });
    },
  };
}
