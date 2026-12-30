// Timers that are all forgotten together, so that nothing from a round reaches the next one.
export function createTimers() {
  let timers = [];

  return {
    after(delay, action) {
      timers.push(setTimeout(action, delay));
    },
    clear() {
      timers.forEach(clearTimeout);
      timers = [];
    },
  };
}
