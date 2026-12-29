const CONFIRM_MS = 3500;

// Asks for a second tap before an action that cannot be undone.
export function confirmTap(button, { question, isNeeded, onConfirm }) {
  const label = button.textContent;
  let timer = null;
  const reset = () => {
    clearTimeout(timer);
    timer = null;
    button.textContent = label;
  };
  button.addEventListener('click', () => {
    if (isNeeded() && !timer) {
      button.textContent = question;
      timer = setTimeout(reset, CONFIRM_MS);
      return;
    }
    reset();
    onConfirm();
  });
}
