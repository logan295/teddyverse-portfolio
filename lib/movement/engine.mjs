export const defaults = {
  sensitivity: 1,
  acceleration: 11,
  deceleration: 4.5,
  momentum: 3.1,
  maxSpeed: 2400,
  walkThreshold: 25,
  jogThreshold: 500,
  runThreshold: 1000,
};
export function createMovement() {
  return {
    velocity: 0,
    target: 0,
    position: 0,
    direction: 1,
    acceleration: 0,
    state: 'idle',
    playback: 1,
    held: 0,
  };
}
export function impulse(s, delta, c = defaults) {
  s.target = Math.max(-c.maxSpeed, Math.min(c.maxSpeed, s.target + delta * 7 * c.sensitivity));
}
export function advance(s, dt, c = defaults, reduced = false) {
  dt = Math.min(dt, 0.05);
  const prev = s.velocity;
  if (s.held) s.target = s.held * c.maxSpeed * 0.55;
  else s.target *= Math.exp(-c.momentum * dt);
  const rate = Math.abs(s.target) > Math.abs(s.velocity) ? c.acceleration : c.deceleration;
  s.velocity += (s.target - s.velocity) * (1 - Math.exp(-rate * dt));
  if (Math.abs(s.target) < 0.3 && Math.abs(s.velocity) < 0.8) {
    s.velocity = 0;
    s.target = 0;
  }
  s.position += s.velocity * dt;
  s.acceleration = (s.velocity - prev) / dt;
  if (Math.abs(s.velocity) > c.walkThreshold) s.direction = Math.sign(s.velocity);
  const v = Math.abs(s.velocity);
  s.state = reduced
    ? 'idle'
    : v < c.walkThreshold
      ? 'idle'
      : s.acceleration * Math.sign(s.velocity) < -300 && v < c.jogThreshold
        ? 'deceleration'
        : v < c.jogThreshold
          ? 'walk'
          : v < c.runThreshold
            ? 'jog'
            : 'run';
  s.playback = Math.max(0.65, Math.min(1.35, v / 450));
  return s;
}
