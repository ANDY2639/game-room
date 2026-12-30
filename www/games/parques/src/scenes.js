// What is shown together: an event, or a help or a trap with what it does to the pawn.
import { describeSigns } from './wording.js';

const isConsequence = ({ type, cause, against }) => type === 'jailed' || type === 'swap' || (type === 'move' && Boolean(cause)) || (type === 'shield-used' && against !== 'capture');

export function groupScenes(events, players) {
  const signs = describeSigns(events, players);
  return events.reduce((scenes, event, index) => {
    if (!isConsequence(event)) return [...scenes, { events: [event], sign: signs[index] }];
    const { events: together, sign } = scenes.at(-1);
    return scenes.with(-1, { events: [...together, event], sign: sign ?? signs[index] });
  }, []);
}
