import { bindCarousel } from './carousel.js';

const SVG = 'http://www.w3.org/2000/svg';
const ARROWS = {
  back: { label: 'Ver los juegos anteriores', path: 'M20 6 10 16l10 10' },
  next: { label: 'Ver los juegos siguientes', path: 'M12 6l10 10-10 10' },
};

function element(document, tag, { className, text, ...attributes } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

function createCard(document, { title, players, path, cover }) {
  const children = [
    element(document, 'img', { className: 'card-cover', src: cover, alt: '', draggable: 'false' }),
    element(document, 'span', { className: 'card-label' }, [
      element(document, 'span', { className: 'card-title', text: title }),
      element(document, 'span', { className: 'card-players', text: path ? players : 'Pronto' }),
    ]),
  ];
  return path
    ? element(document, 'a', { className: 'card', href: path }, children)
    : element(document, 'div', { className: 'card card-upcoming' }, children);
}

function createArrow(document, side) {
  const icon = document.createElementNS(SVG, 'svg');
  const path = document.createElementNS(SVG, 'path');
  icon.setAttribute('viewBox', '0 0 32 32');
  icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', ARROWS[side].path);
  icon.append(path);
  return element(document, 'button', { className: `arrow arrow-${side}`, type: 'button', 'aria-label': ARROWS[side].label }, [icon]);
}

function createRow(document, { id, title, games }) {
  const titleId = `category-${id}`;
  const track = element(document, 'div', { className: 'track' }, games.map((game) => createCard(document, game)));
  const back = createArrow(document, 'back');
  const next = createArrow(document, 'next');
  const section = element(document, 'section', { className: 'row', 'aria-labelledby': titleId }, [
    element(document, 'h2', { id: titleId, text: title }),
    element(document, 'div', { className: 'carousel' }, [back, track, next]),
  ]);
  return { section, carousel: { track, back, next } };
}

export function renderCategories(root, categories) {
  const rows = categories.map((category) => createRow(root.ownerDocument, category));
  root.replaceChildren(...rows.map(({ section }) => section));
  // Bound after the rows join the page, because the arrows depend on their real widths.
  for (const { carousel } of rows) bindCarousel(carousel);
}
