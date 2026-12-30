// Keeps every tone with its pitch, its loudest moment and when it starts.
export function createFakeContext(changes = {}) {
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
    ...changes,
  };
}
