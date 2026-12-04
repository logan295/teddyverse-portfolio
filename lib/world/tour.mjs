export function createTour(route, count, index = 0) {
  return {
    route,
    count,
    index: Math.max(0, Math.min(count - 1, index)),
    status: 'playing',
    phase: 'walking',
    elapsed: 0,
  };
}
// A single uninterrupted journey. Image readiness never stops the walker and
// never opens a presentation. Only an explicit inspect action can do that.
export function advanceTour(t, dt, { distance, distances, end, blocked = false } = {}) {
  if (t.status !== 'playing' || blocked || !Number.isFinite(distance)) return t;
  const direction = t.route === 'work' ? -1 : 1;
  let index = 0;
  for (let i = 1; i < distances.length; i++)
    if (direction * distance >= direction * distances[i] - 2) index = i;
  const complete = direction * distance >= direction * end - 0.18;
  if (index === t.index && !complete) return t;
  return { ...t, index, status: complete ? 'complete' : 'playing', phase: 'walking', elapsed: 0 };
}
export function nextTour(t) {
  return {
    ...t,
    index: Math.min(t.count - 1, t.index + 1),
    status: 'playing',
    phase: 'walking',
    elapsed: 0,
  };
}
export function previousTour(t) {
  return { ...t, index: Math.max(0, t.index - 1), status: 'playing', phase: 'walking', elapsed: 0 };
}
export function pauseTour(t, interrupted = false) {
  return {
    ...t,
    status: 'paused',
    phase: t.route === 'about' ? t.phase : 'walking',
    elapsed: interrupted ? 0 : t.elapsed,
  };
}
export function resumeTour(t) {
  return { ...t, status: 'playing', phase: t.route === 'about' ? t.phase : 'walking' };
}
export const readingTime = (text) =>
  Math.max(8, Math.min(18, 5 + text.trim().split(/\s+/).length / 3));
