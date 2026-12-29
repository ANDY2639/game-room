// Short-lived drawings: each one plays its animation once and is then removed.
const SPARK_COUNT = 10;
const sparks = (draw) => Array.from({ length: SPARK_COUNT }, (_, index) => `<g transform="rotate(${index * 36})">${draw(index)}</g>`).join('');
const at = ({ x, y }, svg) => `<g transform="translate(${x} ${y})">${svg}</g>`;

export const glowSvg = (spot, color) => at(spot, `<rect class="glow" x="-50" y="-50" width="100" height="100" fill="${color}"/><ellipse class="wave" cy="32" rx="44" ry="18" fill="none" stroke="#fff" stroke-width="7"/>`);

export const popSvg = ({ x, y }, text, color) => at({ x, y: Math.max(105, y - 48) }, `<text class="pop" fill="${color}">${text}</text>`);

export const starsSvg = (spot) => at(spot, sparks((index) => `<path class="star" d="M0-15 4-5 15-5 7 3 10 14 0 7-10 14-7 3-15-5-4-5Z" fill="${index % 2 ? '#ffc145' : '#ff5d47'}" stroke="#21160c" stroke-width="2"/>`));

export const poppedBubbleSvg = (spot) => at(spot, `<circle class="pop-ring" r="48" fill="none" stroke="#0ea5e9" stroke-width="9"/>${sparks(() => '<circle class="star" r="9" fill="#38bdf8" stroke="#fff" stroke-width="3"/>')}`);

export const trampolineSvg = ({ x, y }) => at({ x, y: y + 34 }, `<g class="appear"><path d="M-36 2-42 20M36 2 42 20M-14 8-16 24M14 8 16 24" stroke="#21160c" stroke-width="6" stroke-linecap="round"/>
  <ellipse rx="46" ry="15" fill="#e02f3c" stroke="#21160c" stroke-width="3"/><ellipse class="mat" rx="34" ry="9" fill="#2563eb" stroke="#fff" stroke-width="3"/></g>`);

function burstPath(pointCount, outer, inner) {
  const corners = Array.from({ length: pointCount * 2 }, (_, index) => {
    const angle = index * Math.PI / pointCount;
    const radius = index % 2 ? inner : outer;
    return `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
  });
  return `M${corners.join('L')}Z`;
}

const SMOKE = [[-46, 8, 24], [44, 14, 26], [-20, -42, 22], [28, -38, 20]]
  .map(([x, y, radius]) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="#3f3a36" fill-opacity=".75"/>`).join('');

export const explosionSvg = (spot) => at(spot, `<g class="boom">${SMOKE}<path d="${burstPath(11, 84, 46)}" fill="#ff5d1f" stroke="#21160c" stroke-width="4"/><path d="${burstPath(9, 54, 30)}" fill="#ffd23f"/><circle r="17" fill="#fff"/></g>`);
