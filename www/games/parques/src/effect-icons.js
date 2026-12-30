// The drawings of the buffs and debuffs, in a box of 48. Their outline takes the colour of the text, so they work in both looks.
import { CHERRY, CREAM, EMBER, GOLD, ICE, INK, MANGO, MINT, PURPLE, RED, ROSE, SKY, WHITE, WOOD } from './palette.js';

const OUTLINE = 'var(--color-content)';

const SHAPES = {
  shield: `<path d="M24 4l17 6v13c0 11-7 18-17 21C14 41 7 34 7 23V10z" fill="${SKY}" stroke="${OUTLINE}" stroke-width="3"/><path d="M24 11v25c-6-3-10-7-10-14v-7z" fill="${WHITE}" fill-opacity=".45"/>`,
  booster: `<path d="M6 8l16 16L6 40V29l5-5-5-5zM24 8l18 16-18 16V29l5-5-5-5z" fill="${MINT}" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"/>`,
  'extra-roll': `<path d="M7 27A17.5 17.5 0 1 1 13 37" fill="none" stroke="${OUTLINE}" stroke-width="5"/><path d="M3 32l11-3 1 13z" fill="${OUTLINE}"/><rect x="15" y="14" width="19" height="19" rx="4" fill="${CREAM}" stroke="${INK}" stroke-width="2"/><g fill="${INK}"><circle cx="20" cy="19" r="2.2"/><circle cx="24.5" cy="23.5" r="2.2"/><circle cx="29" cy="28" r="2.2"/></g>`,
  'golden-dice': `<rect x="7" y="12" width="29" height="29" rx="6" fill="${GOLD}" stroke="${OUTLINE}" stroke-width="3"/><g fill="${INK}"><circle cx="15" cy="20" r="2.6"/><circle cx="28" cy="20" r="2.6"/><circle cx="21.5" cy="26.5" r="2.6"/><circle cx="15" cy="33" r="2.6"/><circle cx="28" cy="33" r="2.6"/></g><path d="M38 1l2.4 6.6L47 10l-6.6 2.4L38 19l-2.4-6.6L29 10l6.6-2.4z" fill="${CREAM}" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>`,
  swap: `<path d="M4 17L16 5v7h26v10H16v7z" fill="${SKY}" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"/><path d="M44 32L32 20v7H6v10h26v7z" fill="${MANGO}" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"/>`,
  rocket: `<g transform="rotate(45 24 24)" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"><path d="M18 36l6 13 6-13z" fill="${EMBER}"/><path d="M15 22L6 33v6l10-4zM33 22l9 11v6l-10-4z" fill="${RED}"/><path d="M24-3c8 7 10 16 10 24l-3 15H17l-3-15c0-8 2-17 10-24z" fill="${CREAM}"/><circle cx="24" cy="17" r="5" fill="${SKY}"/></g>`,
  mine: `<path d="M24 4v40M4 24h40M10 10l28 28M38 10L10 38" stroke="${OUTLINE}" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="24" r="14" fill="${INK}" stroke="${OUTLINE}" stroke-width="3"/><circle cx="24" cy="24" r="5.5" fill="${CHERRY}"/>`,
  sleep: `<path d="M29 5A20 20 0 1 0 43 31 17 17 0 0 1 29 5z" fill="${PURPLE}" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"/><path d="M32 8h11L33 20h11" fill="none" stroke="${OUTLINE}" stroke-width="4" stroke-linejoin="round"/>`,
  freeze: `<rect x="5" y="5" width="38" height="38" rx="5" fill="${ICE}" stroke="${OUTLINE}" stroke-width="3"/><path d="M24 11v26M12.7 17.5l22.6 13M35.3 17.5l-22.6 13M20 13l4 4 4-4M20 35l4-4 4 4" fill="none" stroke="${WHITE}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  'bad-dice': `<rect x="9" y="9" width="30" height="30" rx="6" transform="rotate(-14 24 24)" fill="${ROSE}" stroke="${OUTLINE}" stroke-width="3"/><path d="M27 8l-5 8 6 5-5 6" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="17" cy="28" r="3" fill="${INK}"/><circle cx="32" cy="29" r="3" fill="${INK}"/>`,
  exit: `<path d="M5 44V31h20v13z" fill="${ROSE}" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"/><path d="M41 42V21A13.5 13.5 0 0 0 15 21" fill="none" stroke="${OUTLINE}" stroke-width="6"/><path d="M5 18h20L15 29z" fill="${OUTLINE}"/>`,
  jail: `<rect x="5" y="6" width="38" height="36" fill="${WOOD}" stroke="${OUTLINE}" stroke-width="3"/><rect x="11" y="12" width="26" height="24" fill="${INK}"/><path d="M16 11v26M24 11v26M32 11v26" stroke="${CREAM}" stroke-width="3.5"/>`,
};

export const drawEffectIcon = (type) => `<svg viewBox="0 0 48 48" aria-hidden="true">${SHAPES[type]}</svg>`;
