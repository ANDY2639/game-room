// How long a sound may wait for the browser to allow it: later, it no longer matches what is on the screen.
const LONGEST_WAIT_MS = 300;

export function createSpeaker(createContext) {
  let context = null;
  let output;
  let isMuted = false;

  // Browsers only allow sound after a tap, so this waits for the first one that is played.
  const open = () => {
    if (context) return;
    const created = createContext();
    output = created.createGain();
    output.connect(created.destination);
    context = created;
  };

  const playWhenAllowed = async (playSounds) => {
    const askedAt = Date.now();
    await context.resume();
    if (Date.now() - askedAt <= LONGEST_WAIT_MS) playSounds(context.currentTime);
  };

  return {
    setMuted(value) {
      isMuted = value;
      if (output) output.gain.value = isMuted ? 0 : 1;
    },
    // Without audio the game goes on in silence.
    play(playSounds) {
      if (isMuted) return;
      try {
        open();
        if (context.state === 'suspended') playWhenAllowed(playSounds).catch(() => {});
        else playSounds(context.currentTime);
      } catch {}
    },
    createTone(pitch, at, length) {
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.frequency.value = pitch;
      tone.connect(volume).connect(output);
      return { tone, volume: volume.gain, play: () => { tone.start(at); tone.stop(at + length); } };
    },
  };
}
