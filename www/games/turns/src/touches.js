const isMouse = ({ pointerType }) => pointerType === 'mouse';

// Reports every finger on the pad, with its spot as a share of the pad's size.
export function watchTouches(pad, { onPlace, onMove, onLift, onClick }) {
  const findSpot = ({ clientX, clientY }) => {
    const { left, top, width, height } = pad.getBoundingClientRect();
    return { x: (clientX - left) / width, y: (clientY - top) / height };
  };

  const handleDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    if (isMouse(event)) onClick(findSpot(event));
    else onPlace({ id: event.pointerId, spot: findSpot(event) });
  };
  const handleMove = (event) => {
    if (!isMouse(event)) onMove({ id: event.pointerId, spot: findSpot(event) });
  };
  const handleLift = (event) => {
    if (!isMouse(event)) onLift(event.pointerId);
  };

  pad.addEventListener('pointerdown', handleDown);
  pad.addEventListener('pointermove', handleMove);
  for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, handleLift);
  // A long press opens it on touch screens.
  pad.addEventListener('contextmenu', (event) => event.preventDefault());
}
