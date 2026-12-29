// After a pause, such as another tab, things go on from where they were instead of jumping ahead.
const LONGEST_FRAME = 1 / 15;

// Runs animations and draws only while there is something to draw: a still tray costs no battery.
export function createAnimator({ render, requestFrame }) {
  let animations = [];
  let isScheduled = false;
  let lastTime = null;

  const schedule = () => {
    if (isScheduled) return;
    isScheduled = true;
    requestFrame(runFrame);
  };

  const runFrame = (time) => {
    isScheduled = false;
    const seconds = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, LONGEST_FRAME);
    const current = animations;
    animations = [];
    const unfinished = current.filter((animation) => animation(seconds));
    animations = [...unfinished, ...animations];
    render();
    lastTime = animations.length ? time : null;
    if (animations.length) schedule();
  };

  return {
    requestRender: schedule,
    // The animation gets the seconds since the last frame, and returns whether it goes on.
    animate(animation) {
      animations.push(animation);
      schedule();
    },
  };
}
