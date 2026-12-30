// What is written over the board: whose turn it is, what a jump shouts and the sign of a buff or debuff.
const ARROW_HEIGHTS = [0, 62, 124];

const arrowsSvg = (x) => ARROW_HEIGHTS.map((y) => `<path class="rise" style="animation-delay:${(124 - y) * 2}ms" d="M${x - 44} ${y + 18} ${x} ${y - 26} ${x + 44} ${y + 18}" fill="none" stroke="#ffd23f" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`).join('');

const warningSvg = (x) => `<g transform="translate(${x} 0)"><path d="M0-62 66 52H-66Z" fill="#ffc400" stroke="#ffc400" stroke-width="16" stroke-linejoin="round"/><path d="M0-34V14" stroke="#17120c" stroke-width="16" stroke-linecap="round"/><circle cy="37" r="9" fill="#17120c"/></g>`;

function goodSignSvg() {
  const rays = Array.from({ length: 12 }, (_, index) => `<path transform="rotate(${index * 30})" d="M0 0-60-620H60Z" fill="#fff" fill-opacity=".1"/>`).join('');
  return `<clipPath id="signClip"><rect x="-450" y="-170" width="900" height="340"/></clipPath><rect x="-450" y="-170" width="900" height="340" fill="#0b8f4d"/><g clip-path="url(#signClip)">${rays}</g>
    <rect x="-450" y="-170" width="900" height="340" fill="none" stroke="#ffd23f" stroke-width="12"/><g transform="translate(0 -48)">${arrowsSvg(-372)}${arrowsSvg(372)}</g>`;
}

const badSignSvg = () => `<defs><pattern id="hazard" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="56" height="56" fill="#ffc400"/><rect width="28" height="56" fill="#17120c"/></pattern></defs>
  <rect x="-450" y="-170" width="900" height="340" fill="url(#hazard)"/><rect x="-450" y="-138" width="900" height="276" fill="#8f1414"/><g class="alarm">${warningSvg(-358)}${warningSvg(358)}</g>`;

// A long effect is written smaller, so it does not touch the drawings at the sides.
const LONG_EFFECT_LENGTH = 26;
const effectSize = (effect) => (effect.length > LONG_EFFECT_LENGTH ? 46 : 50);

export const signSvg = (isGood, { title, cause, effect }) => `<g transform="translate(500 480)"><g stroke="none" class="sign ${isGood ? 'good' : 'bad'}">${isGood ? goodSignSvg() : badSignSvg()}
  <g fill="#fff" stroke="none"><text y="-46" font-size="92" fill="#ffd23f">${title}</text><text y="22" font-size="44">${cause}</text><text y="92" font-size="${effectSize(effect)}">${effect}</text></g></g></g>`;

// The name is left empty: players write it, so it must go in as text.
export const bannerSvg = (label, color) => `<g class="banner"><rect x="60" y="370" width="880" height="230" fill="${color}" stroke="#fff" stroke-width="10"/>
  <g fill="#fff" stroke="none"><text x="500" y="445" font-size="50">${label}</text><text id="bannerName" x="500" y="553" font-size="98"></text></g></g>`;

// The word jumps over the board without leaving its edges.
export function shoutSvg({ word, color }, { x, y }) {
  const place = `translate(${Math.min(800, Math.max(200, x))} ${Math.max(110, y - 45)})`;
  return `<g transform="${place}"><text class="shout" fill="${color}">${word}</text></g>`;
}
