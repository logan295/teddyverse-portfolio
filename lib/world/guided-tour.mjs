// One state machine for every path: walk, settle/read/watch, then continue.
export function createGuide(route, count, index = 0, rate = 1) {
  return {
    route,
    count,
    index: Math.max(0, Math.min(count - 1, index)),
    status: 'playing',
    phase: 'walking',
    elapsed: 0,
    shot: 0,
    rate,
    seek: 0,
  };
}
export function advanceGuide(
  t,
  dt,
  {
    arrived = false,
    ready = false,
    blocked = false,
    hold = false,
    seconds = 10,
    shots = 1,
    film = false,
    ended = false,
    failed = false,
  } = {},
) {
  if (t.status !== 'playing' || blocked) return t;
  if (t.phase === 'walking') return arrived && ready ? { ...t, phase: 'viewing', elapsed: 0 } : t;
  if (hold) return t;
  const elapsed = t.elapsed + Math.min(0.1, Math.max(0, dt)) * (t.rate || 1);
  if (elapsed < seconds) return { ...t, elapsed };
  if ((t.shot || 0) + 1 < shots) return { ...t, shot: (t.shot || 0) + 1, elapsed: 0 };
  return t.index + 1 < t.count
    ? { ...t, index: t.index + 1, shot: 0, phase: 'walking', elapsed: 0 }
    : { ...t, status: 'complete', elapsed };
}
export function seekGuide(t, delta, lengths) {
  let index = t.index,
    shot = t.shot || 0;
  if (lengths) {
    if (delta > 0) {
      if (t.phase === 'walking') shot = 0;
      else if (shot + 1 < lengths[index]) shot++;
      else {
        index = Math.min(t.count - 1, index + 1);
        shot = 0;
      }
    } else if (shot > 0 && t.phase === 'viewing') shot--;
    else {
      index = Math.max(0, index - 1);
      shot = lengths[index] - 1;
    }
  } else index = Math.max(0, Math.min(t.count - 1, index + delta));
  return {
    ...t,
    index,
    shot,
    phase: 'walking',
    status: 'playing',
    elapsed: 0,
    seek: (t.seek || 0) + 1,
  };
}
