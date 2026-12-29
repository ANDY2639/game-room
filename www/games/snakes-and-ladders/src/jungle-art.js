const leafSvg = (x, y, size, turn, color) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M0 0C-70-60-70-190 0-290 70-190 70-60 0 0Z" fill="${color}"/><path d="M0 0C70-60 70-190 0-290Z" fill="#fff" fill-opacity=".035"/><path d="M0 0V-270" stroke="var(--shade)" stroke-opacity=".5" stroke-width="4"/></g>`;

const clumpSvg = (x, y, turn, color) => [-60, -25, 10, 45, 80]
  .map((spread, index) => leafSvg(x, y, 1 + (index % 2) * 0.35, turn + spread, color)).join('');

// The leaves in the four corners behind the game.
export const jungleSvg = () => [
  clumpSvg(-20, 830, 20, 'var(--far)'),
  clumpSvg(1220, 820, -40, 'var(--far)'),
  clumpSvg(-30, -30, 130, 'var(--near)'),
  clumpSvg(1230, -20, 220, 'var(--near)'),
].join('');
