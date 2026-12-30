// Vibrates only while the player wants it, and where the device can.
export function createVibrator(navigator, { isOn }) {
  const canVibrate = 'vibrate' in navigator;
  return {
    canVibrate,
    vibrate(pattern) {
      if (canVibrate && isOn()) navigator.vibrate(pattern);
    },
  };
}
