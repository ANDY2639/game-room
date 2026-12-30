// The waits of a match. Once stopped, nothing that was waiting ever goes on.
export function createPace() {
  const timers = new Set();
  let isStopped = false;
  let endWait = null;

  const start = (time, resolve) => {
    if (isStopped) return;
    const timer = setTimeout(() => {
      timers.delete(timer);
      resolve();
    }, time);
    timers.add(timer);
  };

  return {
    wait: (time) => new Promise((resolve) => { start(time, resolve); }),
    // A wait that skip() cuts short.
    waitOrSkip: (time) => new Promise((resolve) => {
      endWait = resolve;
      start(time, resolve);
    }),
    skip() {
      if (!isStopped) endWait?.();
    },
    stop() {
      isStopped = true;
      timers.forEach(clearTimeout);
      timers.clear();
    },
  };
}
