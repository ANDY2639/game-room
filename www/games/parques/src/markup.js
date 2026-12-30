// Small pieces shared by everything that writes SVG or HTML as text.
export const roundTenth = (value) => Math.round(value * 10) / 10 + 0;
export const formatPoint = ({ x, y }) => `${roundTenth(x)} ${roundTenth(y)}`;
export const drawAt = (point, drawing) => `<g transform="translate(${formatPoint(point)})">${drawing}</g>`;

// A place on the board, for the transform of an element over it.
export const moveTo = ({ x, y }) => `translate(calc(var(--board-unit) * ${x}), calc(var(--board-unit) * ${y}))`;

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
// Players write their own names: they never become markup.
export const escapeText = (text) => text.replace(/[&<>"]/g, (character) => ENTITIES[character]);
