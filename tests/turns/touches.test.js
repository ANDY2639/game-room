import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { watchTouches } from '../../www/games/turns/src/touches.js';

describe('touches on the pad', () => {
  let window, pad, calls;
  const fire = (type, { pointerId = 1, pointerType = 'touch', button = 0, clientX = 0, clientY = 0 } = {}) => {
    const event = new window.MouseEvent(type, { button, clientX, clientY, bubbles: true, cancelable: true });
    Object.assign(event, { pointerId, pointerType });
    pad.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    ({ window } = new JSDOM('<div></div>'));
    pad = window.document.querySelector('div');
    pad.getBoundingClientRect = () => ({ left: 100, top: 50, width: 400, height: 200 });
    calls = [];
    const note = (name) => (value) => calls.push([name, value]);
    watchTouches(pad, { onPlace: note('place'), onMove: note('move'), onLift: note('lift'), onClick: note('click') });
  });

  it('are given as a share of the pad', () => {
    fire('pointerdown', { pointerId: 7, clientX: 200, clientY: 150 });
    fire('pointermove', { pointerId: 7, clientX: 300, clientY: 250 });
    assert.deepEqual(calls, [['place', { id: 7, spot: { x: 0.25, y: 0.5 } }], ['move', { id: 7, spot: { x: 0.5, y: 1 } }]]);
  });

  it('end the same whether the finger lifts or the device takes it away', () => {
    fire('pointerup', { pointerId: 3 });
    fire('pointercancel', { pointerId: 4 });
    assert.deepEqual(calls, [['lift', 3], ['lift', 4]]);
  });

  it('are single clicks with a mouse, whose moves and releases mean nothing', () => {
    for (const type of ['pointerdown', 'pointermove', 'pointerup']) fire(type, { pointerType: 'mouse', clientX: 300, clientY: 100 });
    assert.deepEqual(calls, [['click', { x: 0.5, y: 0.25 }]]);
  });

  it('do not come from the other buttons of the mouse', () => {
    fire('pointerdown', { pointerType: 'mouse', button: 2 });
    assert.deepEqual(calls, []);
  });

  it('never open the menu of the browser', () => {
    assert.ok(fire('contextmenu').defaultPrevented);
    assert.ok(fire('pointerdown').defaultPrevented);
  });
});
