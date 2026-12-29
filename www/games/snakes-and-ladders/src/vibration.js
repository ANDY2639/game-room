// Milliseconds of vibration and pause, in turns. The last one is the blow of the arrival.
const VIBRATIONS = {
  ladder: { pulse: 35, pause: 265, end: 180 },
  snake: { pulse: 100, pause: 40, end: 350 },
};

export function vibrationFor(kind, moveMs) {
  const { pulse, pause, end } = VIBRATIONS[kind];
  const beatCount = Math.round(moveMs / (pulse + pause));
  return [...Array.from({ length: beatCount }, () => [pulse, pause]).flat(), end];
}

export function createVibrator(navigator, { isOn }) {
  const canVibrate = 'vibrate' in navigator;
  return {
    canVibrate,
    vibrate(pattern) {
      if (canVibrate && isOn()) navigator.vibrate(pattern);
    },
  };
}
