import { defaults } from '../movement/engine.mjs';
export const WORLD_MOVEMENT = {
  ...defaults,
  sensitivity: 1,
  maxSpeed: 4200,
  deceleration: 7,
  momentum: 3.1,
};
// Metres per second, derived from stance-foot travel in the exported clips.
export const JOG_METRES_PER_SECOND = 4.10328;
export function locomotionForSpeed(speed, previous = 'idle') {
  const v = Math.abs(speed);
  if (v < 0.08) return 'idle';
  if (previous === 'jog') return v > 1.25 ? 'jog' : 'walk';
  return v > 1.6 ? 'jog' : 'walk';
}
