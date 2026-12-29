export function resolveTheme(choice, { hostTheme, systemDark }) {
  if (choice !== 'system') return choice;
  return hostTheme || (systemDark ? 'dark' : 'light');
}

// Keeps the page in the chosen theme, also when the device or the page around the game changes its own.
export function followTheme(window, { readChoice }) {
  const root = window.document.documentElement;
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const applyTheme = () => {
    const theme = resolveTheme(readChoice(), { hostTheme: root.dataset.theme, systemDark: darkQuery.matches });
    root.classList.toggle('light', theme === 'light');
  };
  darkQuery.addEventListener('change', applyTheme);
  new window.MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  return applyTheme;
}
