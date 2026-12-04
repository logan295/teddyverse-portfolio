// Reading stops are user-paced: film playback and reading never race a timer.
export function advanceAboutTour(t, dt, { arrived = false, ready = false, blocked = false } = {}) {
  if (t.status !== 'playing' || blocked) return t;
  if (t.phase === 'walking') {
    if (!arrived || !ready) return t;
    return {
      ...t,
      phase: 'viewing',
      elapsed: 0,
      status: t.index === t.count - 1 ? 'complete' : 'playing',
    };
  }
  return { ...t, elapsed: t.elapsed + Math.min(0.1, Math.max(0, dt)) };
}
export const aboutTravelSpeed = (distance) => Math.min(1.5, Math.max(0, distance) * 1.8);
