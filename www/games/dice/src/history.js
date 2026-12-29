export const HISTORY_LIMIT = 30;

export const recordThrow = (history, dice) => [dice, ...history].slice(0, HISTORY_LIMIT);
