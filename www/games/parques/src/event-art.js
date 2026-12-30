// What an event draws: the pieces on the board, as SVG in board units, and the signs, as HTML.
// Nothing here moves: whoever shows a piece animates it. The signs are for the players; screen readers get a sentence instead.
import { getJailCenter, getMeasures, getPointOnCircle, ORIGIN } from './board-shape.js';
import { drawEffectIcon } from './effect-icons.js';
import { BUFFS } from './effects.js';
import { describeJumps, getPointOnJump } from './geometry.js';
import { drawAt, escapeText, formatPoint } from './markup.js';
import { BLUE, CORAL, CREAM, FLAME, GOLD, INK, MANGO, MANGO_SHADE, MINT, NIGHT_GREEN, RED, ROSE, SMOKE, STEEL, WHITE } from './palette.js';

// Pieces on the board

function describeBurst(tipCount, outerRadius, innerRadius) {
  const points = Array.from({ length: tipCount * 2 }, (_, index) => (
    formatPoint(getPointOnCircle(ORIGIN, index % 2 ? innerRadius : outerRadius, (index * 180) / tipCount))));
  return `M${points.join('L')}z`;
}

const SMOKE_CLOUD = [[-46, 8, 24], [44, 14, 26], [-20, -42, 22], [28, -38, 20]]
  .map(([x, y, radius]) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${SMOKE}" fill-opacity=".85"/>`).join('');
const EXPLOSION = `${SMOKE_CLOUD}<path d="${describeBurst(11, 84, 46)}" fill="${FLAME}" stroke="${INK}" stroke-width="4"/>`
  + `<path d="${describeBurst(9, 54, 30)}" fill="${GOLD}"/><circle r="17" fill="${WHITE}"/>`;

export const drawExplosion = (center, scale = 0.75) => drawAt(center, `<g transform="scale(${scale})">${EXPLOSION}</g>`);

export const getEffectColor = (type) => (BUFFS.includes(type) ? MINT : ROSE);

// The dotted way of some jumps: cream to jail, mango for the leap, the colour of the effect for a help or a trap.
export function drawTrail(jumps, color = CREAM) {
  const path = describeJumps(jumps);
  return `<path d="${path}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`
    + `<path d="${path}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 14"/>`;
}

// A help or a trap that has just been found. It keeps its cream outline in the light look too.
export function drawFoundEffect(center, type) {
  return drawAt(center, `<circle r="34" fill="${NIGHT_GREEN}" stroke="${getEffectColor(type)}" stroke-width="6"/>`
    + `<svg x="-22" y="-22" width="44" height="44" style="--color-content: ${CREAM}">${drawEffectIcon(type)}</svg>`);
}

// Around a pawn that flies in it: the pawn is its window.
const ROCKET = `<g data-rocket stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M-12 30L0 66 12 30z" fill="${FLAME}"/><path d="M-6 30L0 48 6 30z" fill="${GOLD}" stroke="none"/>`
  + `<path d="M-17 6L-34 28v10l19-8zM17 6L34 28v10l-19-8z" fill="${RED}"/><path d="M0-50C18-34 23-14 21 6L15 32H-15L-21 6C-23-14-18-34 0-50z" fill="${CREAM}"/><path d="M0-50C10-41 15-32 18-22H-18C-15-32-10-41 0-50z" fill="${RED}"/></g>`;

export const drawRocket = () => ROCKET;

const TRAMPOLINE = `<path d="M-36 2-42 20M36 2 42 20M-14 8-16 24M14 8 16 24" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
  + `<ellipse rx="46" ry="15" fill="${RED}" stroke="${INK}" stroke-width="3"/><ellipse rx="34" ry="9" fill="${BLUE}" stroke="${WHITE}" stroke-width="3"/>`;

export const drawTrampoline = (center) => drawAt(center, TRAMPOLINE);

const STAR = 'M0-15 4-5 15-5 7 3 10 14 0 7-10 14-7 3-15-5-4-5z';
const LANDING_STARS = Array.from({ length: 8 }, (_, index) => drawAt(
  getPointOnCircle(ORIGIN, 50, index * 45 + 22),
  `<path d="${STAR}" fill="${index % 2 ? MANGO : CORAL}" stroke="${INK}" stroke-width="2"/>`,
)).join('');
const LANDING = `<circle r="27" fill="none" stroke="${INK}" stroke-width="11"/><circle r="27" fill="none" stroke="${MANGO}" stroke-width="6"/>${LANDING_STARS}`;

// Where the leap of 21 comes down.
export const drawLandingStars = (center) => drawAt(center, LANDING);

export function drawJailHighlight(board, color) {
  return drawAt(getJailCenter(board, color), `<circle r="${getMeasures(board).jailRadius + 3}" fill="none" stroke="${MANGO}" stroke-width="8"/>`);
}

const CAGE = 'M-30 34V-22A30 22 0 0 1 30 -22V34zM-10 -42V34M10 -42V34';

// Around a pawn that a special trap takes to jail.
export function drawCage(center) {
  return drawAt(center, `<path d="${CAGE}" fill="none" stroke="${INK}" stroke-width="11"/><path d="${CAGE}" fill="none" stroke="${STEEL}" stroke-width="5"/>`);
}

// Signs

const HORN = `<svg viewBox="0 0 180 120"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M14 54l56-10v32L14 66z" fill="${MANGO}"/>`
  + `<path d="M66 40l34-26v92L66 80z" fill="${MANGO}"/><ellipse cx="100" cy="60" rx="13" ry="46" fill="${MANGO_SHADE}"/><path d="M4 52h12v16H4z" fill="${CREAM}"/></g>`
  + `<path d="M124 40q12 20 0 40M140 28q20 32 0 64M156 16q28 44 0 88" fill="none" stroke="${CREAM}" stroke-width="7" stroke-linecap="round"/></svg>`;
const BLAST = `<svg viewBox="-72 -72 144 144">${drawExplosion(ORIGIN)}</svg>`;

// In landscape the two halves are together, back to back. In portrait the board shows between them.
const PORTRAIT = 'tall:inset-0 tall:h-full tall:w-full tall:translate-none tall:grid-rows-[32.6%_1fr_20.4%]';
const CENTERED = 'top-1/2 left-1/2 -translate-1/2';
const LEAP_BOX = `${CENTERED} h-65.5 w-72.5 tall:m-0`;
const PLACES = {
  sign: `${CENTERED} h-73 w-[35.625rem]`,
  hazardSign: `${CENTERED} h-76 w-[35.625rem]`,
  band: `${CENTERED} h-76 w-full`,
  tallBand: `${CENTERED} h-89.5 w-full`,
  bottom: `${LEAP_BOX} mt-35.5`,
  top: `${LEAP_BOX} -mt-35.5`,
  left: `${LEAP_BOX} -ml-44`,
  right: `${LEAP_BOX} ml-44`,
};

const GOLD_EDGE = 'border-gold tall:border-x-0 tall:border-t-7 tall:border-b-0';
const BOX_EDGE = `${GOLD_EDGE} border-x-7 border-b-7`;
const BAND_EDGE = `${GOLD_EDGE} border-b-7`;
// The rays start where the two halves meet.
const RAYS = 'bg-[repeating-conic-gradient(from_-4deg_at_50%_var(--rays-start),var(--color-sign-ray)_0_9deg,transparent_9deg_22.5deg)] [--rays-start:0%] tall:[--rays-start:50%]';
const HAZARD_STRIPES = '<div class="h-4 flex-none bg-[repeating-linear-gradient(-45deg,var(--color-ink)_0_16px,var(--color-mango)_16px_32px)] tall:order-first"></div>';

const BUFF_LOOK = { place: 'sign', ground: 'bg-sign-buff', edge: BOX_EDGE, iconSize: 'w-25' };
const DEBUFF_LOOK = { place: 'hazardSign', ground: 'bg-sign-debuff', isHazard: true, iconSize: 'w-22' };
const LARGE_EFFECT = 'text-[2rem] tall:text-2xl';
const SPECIAL_DEBUFF_LOOK = { place: 'tallBand', isHazard: true, iconSize: 'w-32', titleSize: 'text-[5rem] tall:text-[3.25rem]', effectSize: LARGE_EFFECT };
const LOOKS = {
  shield: BUFF_LOOK,
  booster: BUFF_LOOK,
  'extra-roll': BUFF_LOOK,
  'shield-used': BUFF_LOOK,
  'golden-dice': BUFF_LOOK,
  swap: BUFF_LOOK,
  rocket: { place: 'tallBand', ground: 'bg-sign-buff', edge: BAND_EDGE, iconSize: 'w-32', titleSize: 'text-[5rem] tall:text-[2.75rem]', effectSize: LARGE_EFFECT },
  mine: DEBUFF_LOOK,
  sleep: DEBUFF_LOOK,
  freeze: DEBUFF_LOOK,
  'bad-dice': DEBUFF_LOOK,
  exit: { ...SPECIAL_DEBUFF_LOOK, ground: 'bg-sign-exit' },
  jail: { ...SPECIAL_DEBUFF_LOOK, ground: 'bg-sign-jail' },
  capture: { place: 'sign', ground: 'bg-sign-capture', edge: BOX_EDGE, iconSize: 'w-27' },
  soplo: { place: 'band', ground: 'bg-sign-soplo', edge: BAND_EDGE },
  leap: { place: 'bottom', ground: 'bg-sign-leap', edge: BOX_EDGE },
};
const TITLE_SIZES = [[12, 'text-[3.25rem]'], [15, 'text-[3.25rem] tall:text-[2.75rem]'], [Infinity, 'text-[2.5rem] tall:text-[2.25rem]']];
// The line that says what it does, in the signs that share their width with two drawings.
const EFFECT_SIZES = [[20, LARGE_EFFECT], [Infinity, 'text-2xl tall:text-xl']];
const TITLE = 'leading-none whitespace-nowrap text-gold';

// Several long names need more lines, and smaller ones: each size holds up to that many characters.
const REASON_SIZES = [[30, 'text-2xl leading-[1.15]'], [60, 'text-lg leading-[1.15]'], [Infinity, 'text-sm leading-none']];
const SOPLO_REASON_SIZES = [[40, 'text-[1.75rem] tall:text-[1.375rem]'], [60, 'text-[1.375rem] tall:text-lg'], [Infinity, 'text-lg leading-tight tall:text-sm']];
// "a" never ends a line: it stays with the name after it.
const writeReason = (reason) => escapeText(reason).replaceAll(' a ', ' a\u{a0}');
const chooseSize = (text, sizes) => sizes.find(([longest]) => text.length <= longest)[1];

function drawKindIcon(kind) {
  if (kind === 'capture') return BLAST;
  return drawEffectIcon(kind === 'shield-used' ? 'shield' : kind);
}

function drawLeapWords({ title }) {
  return `<p class="${TITLE} text-center text-[5.625rem]">${title}</p>`;
}

function drawSoploWords({ title, reason, effect, noise }) {
  return '<div class="flex items-center justify-evenly tall:flex-wrap tall:justify-center tall:gap-x-3 tall:gap-y-1">'
    + `<div class="grid flex-none justify-items-center gap-0.5"><span class="w-39 tall:w-24">${HORN}</span><p class="text-[1.3125rem] tall:text-[0.96875rem]">${noise}</p></div>`
    + `<p class="${TITLE} text-[7.25rem] tall:text-[4.625rem]">${title}</p>`
    + `<div class="grid w-71.5 gap-1 leading-[1.15] tall:w-full tall:px-3 tall:text-center"><p class="${chooseSize(reason, SOPLO_REASON_SIZES)}">${writeReason(reason)}</p><p class="text-[1.75rem] text-gold tall:text-[1.375rem]">${effect}</p></div></div>`;
}

// What happened, why, and what it does.
function drawEffectWords({ kind, title, reason, effect }) {
  const { iconSize, effectSize = chooseSize(effect, EFFECT_SIZES), titleSize = chooseSize(title, TITLE_SIZES) } = LOOKS[kind];
  const icon = drawKindIcon(kind);
  return `<div class="flex items-center justify-evenly gap-2 px-2"><span class="${iconSize} flex-none tall:w-20">${icon}</span>`
    + `<div class="grid min-w-0 justify-items-center gap-0.75 text-center text-balance"><p class="${TITLE} ${titleSize}">${title}</p>`
    + `<p class="${chooseSize(reason, REASON_SIZES)}">${writeReason(reason)}</p><p class="${effectSize} leading-[1.15]">${effect}</p></div>`
    + `<span class="${iconSize} flex-none tall:hidden">${icon}</span></div>`;
}

function drawSignWords(sign) {
  if (sign.kind === 'leap') return drawLeapWords(sign);
  return sign.kind === 'soplo' ? drawSoploWords(sign) : drawEffectWords(sign);
}

// Around the star, in board units: where the sign of the leap can go, and half its size on the tablet.
const LEAP_SIGN_CENTERS = { bottom: { x: 0, y: 185 }, top: { x: 0, y: -185 }, left: { x: -230, y: 0 }, right: { x: 230, y: 0 } };
const LEAP_SIGN_REACH = { x: 189, y: 170 };
const JUMP_SAMPLES = Array.from({ length: 21 }, (_, index) => index / 20);

// The place that hides the least of the leap, and above all not its two ends.
function findLeapPlace(jump) {
  const isHidden = (ratio, center) => {
    const { x, y } = getPointOnJump(jump, ratio);
    return Math.abs(x - center.x) < LEAP_SIGN_REACH.x && Math.abs(y - center.y) < LEAP_SIGN_REACH.y;
  };
  const measureHidden = (center) => JUMP_SAMPLES.filter((ratio) => isHidden(ratio, center)).length
    + [0, 1].filter((ratio) => isHidden(ratio, center)).length * JUMP_SAMPLES.length;
  return Object.keys(LEAP_SIGN_CENTERS).reduce((best, place) => (
    measureHidden(LEAP_SIGN_CENTERS[place]) < measureHidden(LEAP_SIGN_CENTERS[best]) ? place : best));
}

// A sign from wording.js, written twice so that it reads from both long sides of the table. It fills the nearest
// positioned box, which has to be the whole screen, with the board in the middle. The sign of the leap needs the
// jump, to stay out of its way.
export function drawSign(sign, jump) {
  const { ground, edge = '', isHazard = false, ...look } = LOOKS[sign.kind];
  const place = jump ? findLeapPlace(jump) : look.place;
  const half = `<div class="grid min-h-0 flex-1 items-center">${drawSignWords(sign)}</div>${isHazard ? HAZARD_STRIPES : ''}`;
  const halfLook = `flex min-h-0 flex-col ${ground} ${isHazard ? '' : RAYS} ${edge}`;
  return `<div class="pointer-events-none absolute grid grid-rows-2 font-display font-normal text-cream [--color-content:var(--color-cream)] ${PLACES[place]} ${PORTRAIT}" data-sign="${sign.kind}" data-place="${place}" aria-hidden="true">`
    + `<div class="rotate-180 ${halfLook}">${half}</div><div class="${halfLook} tall:row-start-3">${half}</div></div>`;
}

const SHADES = {
  soplo: 'bg-shade-soplo',
  jail: 'bg-jail-bars',
};
const USUAL_SHADE = 'bg-tile-edge/62';

// What darkens the match under the pieces and the sign. The trap that leads to jail closes its bars over it.
export const drawShade = (kind) => `<div class="pointer-events-none absolute inset-0 ${SHADES[kind] ?? USUAL_SHADE}" aria-hidden="true"></div>`;
