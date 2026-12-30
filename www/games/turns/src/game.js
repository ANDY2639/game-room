import { addFinger, liftFinger, moveFinger } from './fingers.js';
import { planJumps } from './jumps.js';
import { createTimers } from './timers.js';
import { COUNTDOWN, COUNTDOWN_LEAD_MS, COUNTDOWN_STEP_MS, findJumpTimes, NEXT_NUMBER_MS, REST_MS } from './timing.js';

const WINNER_JUMPS = 16;
const FIRST_NUMBER_JUMPS = 12;
const NUMBER_JUMPS = 7;
const NEW_ROUND = { phase: 'waiting', fingers: [], count: COUNTDOWN[0], litId: null, order: [] };

// Goes from the first finger to the result. How it looks and sounds belongs to the parts it is given.
export function createGame({ storage, sounds, views, isStill, random }) {
  const timers = createTimers();
  let state = { ...NEW_ROUND, mode: 'first', isMuted: storage.load().isMuted };
  let isResting = false;
  let clickCount = 0;

  const show = (changes) => {
    state = { ...state, ...changes };
    for (const view of views) view.update(state);
  };

  const isGathering = () => ['waiting', 'counting'].includes(state.phase);
  const isFinished = () => ['chosen', 'ordered'].includes(state.phase);

  const startOver = (changes = {}) => {
    timers.clear();
    show({ ...NEW_ROUND, ...changes });
  };

  const finish = (phase) => {
    isResting = true;
    timers.after(REST_MS, () => { isResting = false; });
    show({ phase });
    sounds.playResult();
  };

  const jumpAmong = (ids, jumpCount, land) => {
    const jumps = planJumps(ids, isStill() ? 1 : jumpCount, random);
    const { starts, end } = findJumpTimes(jumps.length);
    jumps.forEach((litId, index) => timers.after(starts[index], () => {
      show({ litId });
      sounds.playJump(index);
    }));
    timers.after(end, () => land(jumps.at(-1)));
  };

  const giveNumber = (id) => {
    show({ order: [...state.order, id], litId: null });
    sounds.playNumber(state.order.length);
    timers.after(NEXT_NUMBER_MS, chooseNextNumber);
  };

  function chooseNextNumber() {
    const waitingIds = state.fingers.map(({ id }) => id).filter((id) => !state.order.includes(id));
    if (waitingIds.length === 0) finish('ordered');
    else jumpAmong(waitingIds, state.order.length === 0 ? FIRST_NUMBER_JUMPS : NUMBER_JUMPS, giveNumber);
  }

  const choose = () => {
    show({ phase: 'choosing' });
    if (state.mode === 'order') chooseNextNumber();
    else jumpAmong(state.fingers.map(({ id }) => id), WINNER_JUMPS, () => finish('chosen'));
  };

  const countDown = () => {
    COUNTDOWN.forEach((count, index) => timers.after(COUNTDOWN_LEAD_MS + index * COUNTDOWN_STEP_MS, () => {
      show({ count });
      sounds.playCount();
    }));
    timers.after(COUNTDOWN_LEAD_MS + COUNTDOWN.length * COUNTDOWN_STEP_MS, choose);
  };

  const gather = (fingers) => {
    const canStart = fingers.length > 1;
    startOver({ fingers, phase: canStart ? 'counting' : 'waiting' });
    if (canStart) countDown();
  };

  const placeFinger = ({ id, spot }) => {
    if (!isGathering() && (!isFinished() || isResting)) return;
    const present = isFinished() ? [] : state.fingers;
    const fingers = addFinger(present, { id, spot });
    if (fingers.length === present.length) return;
    sounds.playTouch(present.length);
    gather(fingers);
  };

  const removeFinger = (id) => {
    const fingers = liftFinger(state.fingers, id);
    if (isGathering() && fingers.length < state.fingers.length) gather(fingers);
  };

  sounds.setMuted(state.isMuted);
  show({});

  return {
    placeFinger,
    liftFinger: removeFinger,
    moveFinger(finger) {
      if (isGathering()) show({ fingers: moveFinger(state.fingers, finger) });
    },
    // A mouse has a single pointer: each click stands for one more finger, or takes away the one it touches.
    click({ spot, touchedId }) {
      if (isGathering() && touchedId !== undefined) {
        removeFinger(touchedId);
        return;
      }
      clickCount += 1;
      placeFinger({ id: `click-${clickCount}`, spot });
    },
    startOver: () => startOver(),
    chooseMode: (mode) => startOver({ mode }),
    // Nobody can be sure of which fingers are still there after leaving the page.
    leave() {
      if (!isFinished()) startOver();
    },
    toggleMute() {
      show({ isMuted: !state.isMuted });
      sounds.setMuted(state.isMuted);
      storage.save(state);
    },
  };
}
