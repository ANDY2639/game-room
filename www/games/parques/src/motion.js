// Whether the device asks for less movement.
export const isMotionReduced = (window) => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
