const personKey = (name) => name.trim().toLocaleLowerCase('es');

export function recordWin(history, { players, winner }, date) {
  if (winner === null) throw new Error('The match is unfinished');
  const names = players.map(({ name }) => name.trim());
  return [...history, { winner: names[winner], players: names, date }];
}

export function ranking(history) {
  const people = new Map();
  for (const { winner, players } of history) {
    const present = new Map(players.map((name) => [personKey(name), name.trim()]));
    for (const [key, name] of present) {
      const { wins = 0, played = 0 } = people.get(key) ?? {};
      people.set(key, { name, wins: wins + (key === personKey(winner)), played: played + 1 });
    }
  }
  return [...people.values()].sort((a, b) => b.wins - a.wins || a.played - b.played || a.name.localeCompare(b.name, 'es'));
}
