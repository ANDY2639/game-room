// Which of the nine places of a face hold a pip.
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

export function dieSvg(face, color) {
  const pips = PIPS[face].map((place) => `<circle cx="${25 + place % 3 * 25}" cy="${23 + Math.floor(place / 3) * 25}" r="9" fill="#fff"/>`).join('');
  return `<rect x="4" y="6" width="92" height="92" rx="20" fill="${color}"/><rect x="4" y="6" width="92" height="92" rx="20" fill="#000" fill-opacity=".35"/>
    <rect x="4" y="2" width="92" height="90" rx="20" fill="${color}" stroke="#fff" stroke-width="3"/>${pips}`;
}
