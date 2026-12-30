import { element } from '../shared/dom.js';
import { bindCarousel } from './carousel.js';

const SVG = 'http://www.w3.org/2000/svg';
const ARROWS = {
  back: { label: 'Ver los juegos anteriores', path: 'M20 6 10 16l10 10', side: 'left-0' },
  next: { label: 'Ver los juegos siguientes', path: 'M12 6l10 10-10 10', side: 'right-0' },
};

const CARD = 'grow-0 shrink-0 basis-card snap-start bg-tile';
const PRESSABLE = 'shadow-tile active:translate-y-1 active:shadow-tile-pressed focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-cream';
// Dimmed and flat, so it does not look like something to tap.
const INACTIVE = 'cursor-default select-none text-soft';

// Only the dev server marks its pages this way.
const showsTrials = (document) => document.documentElement.hasAttribute('data-shows-trials');

function createCard(document, { title, players, path, cover, isReady, isOnTrial }) {
  const canOpen = isReady || (isOnTrial && showsTrials(document));
  const children = [
    element(document, 'img', { className: `aspect-336/206 w-full object-cover ${canOpen ? '' : 'opacity-40'}`, src: cover, alt: '', draggable: 'false' }),
    element(document, 'span', { className: 'flex min-h-13 items-center justify-between gap-2.5 px-4 py-1.5' }, [
      element(document, 'span', { className: 'font-display text-2xl leading-[1.1] font-normal', text: title, 'data-title': '' }),
      element(document, 'span', { className: `whitespace-nowrap ${canOpen ? 'text-soft' : 'bg-mango px-2.5 py-0.5 text-ink'}`, text: canOpen ? players : 'Pronto', 'data-players': '' }),
    ]),
  ];
  return canOpen
    ? element(document, 'a', { className: `${CARD} ${PRESSABLE}`, href: path }, children)
    : element(document, 'div', { className: `${CARD} ${INACTIVE}`, 'data-upcoming': '' }, children);
}

function createArrow(document, side) {
  const icon = document.createElementNS(SVG, 'svg');
  const path = document.createElementNS(SVG, 'path');
  icon.setAttribute('class', 'size-8 fill-none stroke-current stroke-[5]');
  icon.setAttribute('viewBox', '0 0 32 32');
  icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', ARROWS[side].path);
  icon.append(path);
  return element(document, 'button', { className: `absolute top-1/2 z-1 -mt-15.5 grid h-18 w-15 cursor-pointer place-items-center bg-mango text-ink shadow-arrow focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-cream ${ARROWS[side].side}`, type: 'button', 'aria-label': ARROWS[side].label }, [icon]);
}

function createRow(document, { id, title, games }) {
  const titleId = `category-${id}`;
  const track = element(document, 'div', { className: 'flex snap-x snap-proximity scrollbar-none scroll-pl-(--gutter) gap-(--gap) overflow-x-auto px-(--gutter) pb-2' }, games.map((game) => createCard(document, game)));
  const back = createArrow(document, 'back');
  const next = createArrow(document, 'next');
  const section = element(document, 'section', { className: 'grid min-w-0 gap-2.5', 'aria-labelledby': titleId }, [
    element(document, 'h2', { className: 'px-(--gutter) font-display text-[1.6875rem] leading-[1.15] font-normal', id: titleId, text: title }),
    element(document, 'div', { className: 'relative min-w-0' }, [back, track, next]),
  ]);
  return { section, carousel: { track, back, next } };
}

export function renderCategories(root, categories) {
  const rows = categories.map((category) => createRow(root.ownerDocument, category));
  root.replaceChildren(...rows.map(({ section }) => section));
  // Bound after the rows join the page, because the arrows depend on their real widths.
  for (const { carousel } of rows) bindCarousel(carousel);
}
