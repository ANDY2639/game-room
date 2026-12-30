const pickOne = (options, random) => options[Math.floor(random() * options.length)];

// The last jump is drawn first, evenly among everyone. The way there is only for show.
export function planJumps(ids, jumpCount, random) {
  const jumps = [pickOne(ids, random)];
  while (ids.length > 1 && jumps.length < jumpCount) jumps.unshift(pickOne(ids.filter((id) => id !== jumps[0]), random));
  return jumps;
}
