import { FLIGHT_MS, findResultTime, STAGGER_MS, TOTAL_MS } from './timing.js';

const REST_TILT = 24;
const TURN_COUNT = 5;
const LANDED = FLIGHT_MS / TOTAL_MS;
const RISING = 'cubic-bezier(.2,.6,.4,1)';
const FALLING = 'cubic-bezier(.6,0,.8,.4)';

const findRestAngle = (side) => REST_TILT + (side === 'tails' ? 180 : 0);
const wait = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); });

// How high a coin goes, and how much it grows on the way, depends on the room it has: see "coin-stage" in the styles.
const liftTo = (height, growth) => `translateY(calc(var(--coin) * var(--coin-rise) * ${-height})) scale(calc(1 + var(--coin-growth) * ${growth}))`;
const turnTo = (lean, angle) => `rotateZ(${lean}deg) rotateX(${angle}deg)`;

const createTurns = (from, to) => [
  { transform: turnTo(0, from), offset: 0 },
  { transform: turnTo(-10, (from + to) / 2), offset: LANDED / 2 },
  { transform: turnTo(0, to), offset: LANDED },
  { transform: turnTo(5, to + 16), offset: LANDED + 0.07 },
  { transform: turnTo(-3, to - 9), offset: LANDED + 0.15 },
  { transform: turnTo(1, to + 4), offset: LANDED + 0.22 },
  { transform: turnTo(0, to), offset: 1 },
];

const LIFT = [
  { transform: liftTo(0, 0), offset: 0, easing: RISING },
  { transform: liftTo(1, 1), offset: LANDED / 2, easing: FALLING },
  { transform: liftTo(0, 0), offset: LANDED, easing: RISING },
  { transform: liftTo(0.14, 0.14), offset: LANDED + 0.06, easing: FALLING },
  { transform: liftTo(0, 0), offset: LANDED + 0.12, easing: RISING },
  { transform: liftTo(0.04, 0.05), offset: LANDED + 0.155, easing: FALLING },
  { transform: liftTo(0, 0), offset: LANDED + 0.19 },
  { transform: liftTo(0, 0), offset: 1 },
];

const SHADOW = [
  { transform: 'scale(1)', opacity: 0.55, offset: 0 },
  { transform: 'scale(.55)', opacity: 0.25, offset: LANDED / 2 },
  { transform: 'scale(1)', opacity: 0.55, offset: LANDED },
  { transform: 'scale(1)', opacity: 0.55, offset: 1 },
];

const SPARKS = [
  { opacity: 0, transform: 'scale(.6)', offset: 0 },
  { opacity: 0, transform: 'scale(.6)', offset: LANDED },
  { opacity: 1, transform: 'scale(.95)', offset: LANDED + 0.06 },
  { opacity: 0, transform: 'scale(1.2)', offset: LANDED + 0.24 },
  { opacity: 0, transform: 'scale(1.2)', offset: 1 },
];

const SPEED = [
  { opacity: 0, offset: 0 },
  { opacity: 1, offset: LANDED / 2 },
  { opacity: 0, offset: LANDED },
  { opacity: 0, offset: 1 },
];

function createCoin(template) {
  const place = template.content.firstElementChild.cloneNode(true);
  const [coin, lift, shadow, sparks, speed] = ['coin', 'lift', 'shadow', 'sparks', 'speed'].map((name) => place.querySelector(`[data-${name}]`));
  let restAngle;

  const show = (side) => {
    restAngle = findRestAngle(side);
    coin.style.transform = `rotateX(${restAngle}deg)`;
  };

  return {
    place,
    show,
    fly(side, delay) {
      // Filled backwards: until its turn comes, a coin must not show the side it is going to land on.
      const timing = { duration: TOTAL_MS, delay, fill: 'backwards' };
      coin.animate(createTurns(restAngle, 360 * TURN_COUNT + findRestAngle(side)), timing);
      for (const [part, keyframes] of [[lift, LIFT], [shadow, SHADOW], [sparks, SPARKS], [speed, SPEED]]) part.animate(keyframes, timing);
      show(side);
    },
  };
}

export function createStage(container, { isStill }) {
  const template = container.ownerDocument.querySelector('[data-coin-template]');
  let coins = [];

  return {
    showCoins(sides) {
      coins = sides.map(() => createCoin(template));
      coins.forEach((coin, index) => coin.show(sides[index]));
      container.style.setProperty('--coin-count', sides.length);
      container.toggleAttribute('data-several', sides.length > 1);
      container.querySelector('[data-coins]').replaceChildren(...coins.map(({ place }) => place));
    },
    // Resolves when the result can be read, a moment before the last coin stops trembling.
    async flipCoins(sides) {
      const isShort = isStill();
      coins.forEach((coin, index) => (isShort ? coin.show(sides[index]) : coin.fly(sides[index], index * STAGGER_MS)));
      await wait(findResultTime(sides.length, isShort));
    },
  };
}
