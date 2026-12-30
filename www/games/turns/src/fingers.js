export const FINGER_COLORS = ['mango', 'red', 'blue', 'green', 'pink', 'purple', 'orange', 'lime', 'cream', 'cyan'];

const findFreeColor = (fingers) => FINGER_COLORS.find((candidate) => fingers.every(({ color }) => color !== candidate));

// A finger's spot is a share of the pad, from 0 to 1 each way, so that it holds when the screen turns.
export function addFinger(fingers, { id, spot }) {
  if (fingers.length === FINGER_COLORS.length) return fingers;
  return [...fingers, { id, spot, color: findFreeColor(fingers) }];
}

export const moveFinger = (fingers, { id, spot }) => fingers.map((finger) => (finger.id === id ? { ...finger, spot } : finger));

export const liftFinger = (fingers, id) => fingers.filter((finger) => finger.id !== id);
