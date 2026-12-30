// Line icons of the screens that are drawn by code. The ones that never change are in the page.
const SPEAKER = 'M4 9h4l5-4v14l-5-4H4z';
const SHAPES = {
  back: '<path d="M13 4l-8 8 8 8M5 12h15" stroke-width="3.5"/>',
  sound: `<path d="${SPEAKER}M17 9c1.4 1.8 1.4 4.2 0 6M20 6.5c2.7 3.3 2.7 7.7 0 11" stroke-width="2.4"/>`,
  muted: `<path d="${SPEAKER}M17 9.5l5 5M22 9.5l-5 5" stroke-width="2.4"/>`,
  person: '<circle cx="12" cy="7.5" r="4"/><path d="M4 21C4 15.5 7.5 13.5 12 13.5S20 15.5 20 21"/>',
  machine: '<path d="M4 8h16v12H4zM12 8V3M1.5 12v4M22.5 12v4M9 12v2.5M15 12v2.5M9 17.5h6"/>',
  remove: '<path d="M6 6l12 12M18 6L6 18" stroke-width="3.5"/>',
  check: '<path d="M4 13l5 5L20 6" stroke-width="4.5"/>',
};

export const drawIcon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true">${SHAPES[name]}</svg>`;
