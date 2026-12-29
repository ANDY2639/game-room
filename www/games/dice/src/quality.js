const RATIOS = [1.5, 1, 0.75];
const SLOW_FRAME = 1 / 38;
const ENOUGH_FRAMES = 20;

// How many pixels to draw: as many as the screen shows, and fewer on a device that cannot keep up.
export function createQuality(devicePixelRatio) {
  let frameCount = 0;
  let totalSeconds = 0;
  let pixelRatio = Math.min(devicePixelRatio, RATIOS[0]);

  return {
    get pixelRatio() { return pixelRatio; },
    measure(seconds) {
      frameCount += 1;
      totalSeconds += seconds;
    },
    // Goes one step down when the frames measured so far were slow, and tells whether it did.
    lower() {
      const isSlow = frameCount >= ENOUGH_FRAMES && totalSeconds / frameCount > SLOW_FRAME;
      const next = RATIOS.find((ratio) => ratio < pixelRatio);
      frameCount = 0;
      totalSeconds = 0;
      if (!isSlow || !next) return false;
      pixelRatio = next;
      return true;
    },
  };
}
