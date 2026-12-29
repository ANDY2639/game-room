const CARDS_PER_TAP = 2;
const TOLERANCE = 8; // Scroll positions rarely land on the exact pixel.

export function scrollEdges({ scrollLeft, clientWidth, scrollWidth }) {
  return {
    back: scrollLeft > TOLERANCE,
    next: scrollLeft + clientWidth < scrollWidth - TOLERANCE,
  };
}

function cardStep({ children: [first, second] }) {
  return second ? second.offsetLeft - first.offsetLeft : 0;
}

export function bindCarousel({ track, back, next }) {
  const window = track.ownerDocument.defaultView;

  const refresh = () => {
    const edges = scrollEdges(track);
    back.hidden = !edges.back;
    next.hidden = !edges.next;
  };
  const move = (direction) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: direction * CARDS_PER_TAP * cardStep(track), behavior: calm ? 'auto' : 'smooth' });
  };

  back.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', refresh, { passive: true });
  window.addEventListener('resize', refresh);
  refresh();
}
