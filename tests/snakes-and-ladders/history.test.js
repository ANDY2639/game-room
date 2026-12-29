import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ranking, recordWin } from '../../www/games/snakes-and-ladders/src/history.js';

const finished = (names, winner) => ({ players: names.map((name) => ({ name })), winner });
const play = (games) => games.reduce((history, [names, winner]) => recordWin(history, finished(names, winner), 0), []);

describe('history', () => {
  it('saves the winner, the players and the date without touching the previous history', () => {
    const before = [];
    assert.deepEqual(recordWin(before, finished(['Ana', 'Luis'], 1), 123), [{ winner: 'Luis', players: ['Ana', 'Luis'], date: 123 }]);
    assert.equal(before.length, 0);
  });

  it('does not record an unfinished match', () => assert.throws(() => recordWin([], finished(['Ana', 'Luis'], null), 0), /unfinished/));

  it('ranks by wins and includes whoever has not won', () => {
    const history = play([[['Ana', 'Luis'], 1], [['Ana', 'Luis', 'Sol'], 1], [['Ana', 'Luis'], 0]]);
    assert.deepEqual(ranking(history), [
      { name: 'Luis', wins: 2, played: 3 }, { name: 'Ana', wins: 1, played: 3 }, { name: 'Sol', wins: 0, played: 1 },
    ]);
  });

  it('puts whoever played less first when the wins are the same', () => {
    const history = play([[['Ana', 'Luis'], 0], [['Ana', 'Luis', 'Sol'], 2]]);
    assert.deepEqual(ranking(history).map(({ name }) => name), ['Sol', 'Ana', 'Luis']);
  });

  it('takes the same name with other capitals or spaces as the same person', () => {
    assert.deepEqual(ranking(play([[['Ana', 'Luis'], 0], [['ana ', 'Luis'], 0]]))[0], { name: 'ana', wins: 2, played: 2 });
  });

  it('has no ranking without matches', () => assert.deepEqual(ranking([]), []));
});
