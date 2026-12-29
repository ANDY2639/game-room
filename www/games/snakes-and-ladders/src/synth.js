// Instruments made with Web Audio, so the game needs no sound files.
const VOWELS = { u: [330, 800], i: [310, 2300], a: [760, 1250] };

function createEnvelope(context, at, seconds, volume) {
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0.001, at);
  envelope.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.04, seconds / 4));
  envelope.gain.setValueAtTime(volume, at + seconds * 0.6);
  envelope.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  envelope.connect(context.destination);
  return envelope;
}

export function playTone(context, { from, to = from, seconds = 0.09, delay = 0, volume = 0.16, type = 'triangle' }) {
  const at = context.currentTime + delay;
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + seconds);
  oscillator.connect(createEnvelope(context, at, seconds, volume));
  oscillator.start(at);
  oscillator.stop(at + seconds);
}

// Noise whose strength follows shape, from 0 at the start to 1 at the end.
function createNoise(context, seconds, shape = () => 1) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  buffer.getChannelData(0).forEach((_, index, samples) => {
    samples[index] = (Math.random() * 2 - 1) * shape(index / samples.length);
  });
  const noise = context.createBufferSource();
  noise.buffer = buffer;
  return noise;
}

// The final "ps": a short breath of high noise.
function playPuff(context, at) {
  const seconds = 0.16;
  const hiss = context.createBiquadFilter();
  hiss.type = 'highpass';
  hiss.frequency.value = 4500;
  const noise = createNoise(context, seconds);
  noise.connect(hiss).connect(createEnvelope(context, at, seconds, 0.22));
  noise.start(at);
}

// Imitates a voice: a wave rich in harmonics goes through the two formants of each vowel.
export function playVoice(context, { seconds, pitch, vowels, puff }, delay = 0) {
  const at = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const output = createEnvelope(context, at, seconds, 0.9);
  const spread = (param, values) => values.forEach((value, index) => {
    const when = at + seconds * index / (values.length - 1);
    if (index === 0) param.setValueAtTime(value, when);
    else param.exponentialRampToValueAtTime(value, when);
  });
  oscillator.type = 'sawtooth';
  spread(oscillator.frequency, pitch);
  for (const [index, sharpness] of [3, 7].entries()) {
    const formant = context.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.value = sharpness;
    spread(formant.frequency, vowels.map((vowel) => VOWELS[vowel][index]));
    oscillator.connect(formant).connect(output);
  }
  oscillator.start(at);
  oscillator.stop(at + seconds);
  if (puff) playPuff(context, at + seconds + 0.03);
}

export function playExplosion(context) {
  const seconds = 0.7;
  const at = context.currentTime;
  const rumble = context.createBiquadFilter();
  rumble.type = 'lowpass';
  rumble.frequency.setValueAtTime(1800, at);
  rumble.frequency.exponentialRampToValueAtTime(90, at + seconds);
  const noise = createNoise(context, seconds, (progress) => (1 - progress) ** 2);
  noise.connect(rumble).connect(createEnvelope(context, at, seconds, 0.8));
  noise.start(at);
  playTone(context, { from: 160, to: 38, seconds: 0.5, volume: 0.4, type: 'sine' });
}
