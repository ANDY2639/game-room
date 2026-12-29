import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blast, climb, climbMs, climbPath, hop, leap, rungCount, slide, visibleSteps } from '../../www/games/snakes-and-ladders/src/motion.js';

describe('motion', () => {
  it('takes off and lands on the ground, highest halfway through the jump', () => {
    const pose = hop(60);
    assert.ok(Math.abs(pose(0).lift) < 1e-9 && Math.abs(pose(1).lift) < 1e-9);
    assert.equal(pose(0.5).lift, 60);
  });

  it('squashes the pawn on the ground and stretches it in the air', () => {
    const pose = hop(60);
    assert.ok(pose(0).sy < 1 && pose(0).sx > 1);
    assert.ok(pose(0.5).sy > 1 && pose(0.5).sx < 1);
  });

  it('climbs the ladder rung by rung to the top', () => {
    const a = { x: 0, y: 380 }, b = { x: 0, y: 0 }, path = climbPath(a, b);
    assert.equal(path.length, rungCount(a, b));
    assert.deepEqual(path.at(-1), b);
    assert.ok(path.every((p, i) => i === 0 || p.y < path[i - 1].y));
  });

  it('takes longer on a longer ladder, and never rushes', () => {
    const short = climbMs({ x: 0, y: 220 }, { x: 0, y: 0 }), long = climbMs({ x: 0, y: 400 }, { x: 0, y: 0 });
    assert.ok(short >= 1500 && long > short && long <= 3500);
  });

  it('sways from side to side when climbing, and wobbles when sliding', () => {
    assert.ok(climb(0.5, 0).turn * climb(0.5, 1).turn < 0);
    const turns = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3].map((t) => slide(0, 0, t).turn);
    assert.ok(Math.max(...turns) > 0 && Math.min(...turns) < 0);
  });

  it('shows every cell with effects, and goes straight to the last without them', () => {
    assert.deepEqual(visibleSteps([4, 5, 6], true), [4, 5, 6]);
    assert.deepEqual(visibleSteps([99, 100, 99], false), [99]);
  });

  it('throws the pawn off the trampoline in a full somersault, landing on its feet', () => {
    const pose = leap(180);
    assert.equal(pose(0.5).lift, 180);
    assert.equal(pose(1).turn % 360, 0);
    assert.ok(Math.abs(pose(1).lift) < 1e-9);
  });

  it('throws the pawn of a debuff in two backward spins, landing on its feet', () => {
    const pose = blast(120);
    assert.equal(pose(0.5).lift, 120);
    assert.ok(pose(0.5).turn < 0);
    assert.equal(Math.abs(pose(1).turn % 360), 0);
  });
});
