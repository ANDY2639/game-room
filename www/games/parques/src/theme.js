const LIGHT_CLASS = 'parques-light';

// Keeps the page in the chosen look: light, dark or, with system, the one of the device, also when it changes.
export function followTheme(window, { readLook }) {
  const darkDevice = window.matchMedia('(prefers-color-scheme: dark)');
  const applyTheme = () => {
    const look = readLook();
    const isLight = look === 'light' || (look === 'system' && !darkDevice.matches);
    window.document.documentElement.classList.toggle(LIGHT_CLASS, isLight);
  };
  darkDevice.addEventListener('change', applyTheme);
  return applyTheme;
}
