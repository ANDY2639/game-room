import { centerOf, snakeSpine, SPINE_PARTS } from './geometry.js';
import { rungCount } from './motion.js';

const SNAKE_COLORS = ['#e8503a', '#1c8a6b', '#a13bb0', '#2b6fc4', '#c7354f', '#4f8a1f', '#d9661f', '#3f4bb8', '#a8641a', '#147a8f'];

const linePath = (points) => `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
const degreesBetween = (from, to) => Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;

function ladderSvg(from, to) {
  const foot = centerOf(from);
  const top = centerOf(to);
  const length = Math.hypot(top.x - foot.x, top.y - foot.y);
  const angle = degreesBetween(foot, top);
  const rungs = rungCount(foot, top);
  const rails = `M-14 -20H${length + 14}M-14 20H${length + 14}`;
  const steps = Array.from({ length: rungs }, (_, index) => `M${(index + 0.5) * length / rungs} -20V20`).join('');
  const place = (dx, dy) => `transform="translate(${foot.x + dx} ${foot.y + dy}) rotate(${angle})"`;
  return `<g fill="none" stroke-linecap="round"><path ${place(7, 9)} d="${rails}${steps}" stroke="#5b3a10" stroke-opacity=".3" stroke-width="11"/>
    <g ${place(0, 0)}><path d="${steps}" stroke="#8a4b1c" stroke-width="9"/><path d="${rails}" stroke="#6d3712" stroke-width="13"/><path d="${rails}" stroke="#c57a35" stroke-width="6"/></g></g>`;
}

// The direction that points out of the body, at one part of the spine.
function normalAt(spine, index) {
  const before = spine[Math.max(0, index - 1)];
  const after = spine[Math.min(SPINE_PARTS, index + 1)];
  const distance = Math.hypot(after.x - before.x, after.y - before.y);
  return { x: -(after.y - before.y) / distance, y: (after.x - before.x) / distance };
}

const widthAt = (index) => 15 * Math.min(1, (SPINE_PARTS - index) / 26) + 2;

function snakeOutline(spine) {
  const side = (sign) => spine.map((point, index) => {
    const normal = normalAt(spine, index);
    return { x: point.x + sign * normal.x * widthAt(index), y: point.y + sign * normal.y * widthAt(index) };
  });
  return `${linePath([...side(1), ...side(-1).reverse()])}Z`;
}

function snakeScales(spine) {
  return spine.map(({ x, y }, index) => {
    if (index < 6 || index > 50 || index % 4) return '';
    const normal = normalAt(spine, index);
    const dx = normal.x * widthAt(index) * 0.62;
    const dy = normal.y * widthAt(index) * 0.62;
    return `M${x + dx} ${y + dy}L${x + dy} ${y - dx}L${x - dx} ${y - dy}L${x - dy} ${y + dx}Z`;
  }).join('');
}

function snakeSvg(from, to, color) {
  const spine = snakeSpine(from, to);
  const outline = snakeOutline(spine);
  const [head] = spine;
  return `<path d="${outline}" transform="translate(7 9)" fill="#5b3a10" fill-opacity=".3"/>
    <path d="${outline}" fill="${color}" stroke="#21160c" stroke-width="3" stroke-linejoin="round"/><path d="${snakeScales(spine)}" fill="#fff0c9"/>
    <g transform="translate(${head.x} ${head.y}) rotate(${degreesBetween(spine[3], head)})">
      <path d="M22 0H40L48-6M40 0 48 6" stroke="#d11f3a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M-20-14C-6-26 26-20 29 0 26 20-6 26-20 14Z" fill="${color}" stroke="#21160c" stroke-width="3"/>
      <circle cx="7" cy="-11" r="7.5" fill="#fff"/><circle cx="7" cy="11" r="7.5" fill="#fff"/><circle cx="9" cy="-11" r="3.8" fill="#21160c"/><circle cx="9" cy="11" r="3.8" fill="#21160c"/></g>`;
}

export function jumpsSvg(jumps) {
  const all = Object.entries(jumps).map(([from, to]) => [Number(from), to]);
  const ladders = all.filter(([from, to]) => to > from).map(([from, to]) => ladderSvg(from, to));
  const snakes = all.filter(([from, to]) => to < from)
    .map(([from, to], index) => snakeSvg(from, to, SNAKE_COLORS[index % SNAKE_COLORS.length]));
  return [...ladders, ...snakes].map((svg, index) => `<g class="jump" style="animation-delay:${index * 35}ms">${svg}</g>`).join('');
}
