// Resolves after a while. Once the signal is aborted it never does: whatever was waiting ends there,
// so nothing from an abandoned match reaches the next one.
export const wait = (ms, signal) => new Promise((resolve) => {
  setTimeout(() => {
    if (!signal.aborted) resolve();
  }, ms);
});
