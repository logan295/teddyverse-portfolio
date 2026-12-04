import * as THREE from 'three';
import { entranceBasis } from './entrance.mjs';
export const TANK_ENTRY_START = 6.2;
export const ARRIVAL_SHOT_END = 18;
const r = entranceBasis.right,
  n = entranceBasis.forward;
const local = (a, b) => new THREE.Vector3(r[0] * a + n[0] * b, 0, r[2] * a + n[2] * b);
// Cross the open space in front of the welcome supports, then leave behind
// the camera through a reserved lane into the independent background circuit.
export const tankEntryCurve = new THREE.CatmullRomCurve3(
  [
    local(13, -3),
    local(9, 1),
    local(5, 3),
    local(0, 3),
    local(-5, 3),
    local(-8, -4),
    local(-5, -22),
    local(0, -35),
    new THREE.Vector3(23, 0, -38),
    new THREE.Vector3(30, 0, -38),
  ],
  false,
  'centripetal',
);
tankEntryCurve.arcLengthDivisions = 4096;
export const TANK_ENTRY_LENGTH = tankEntryCurve.getLength();
const corridorSamples = Array.from({ length: 97 }, (_, i) => tankEntryCurve.getPointAt(i / 96));
export function tankEntryPose(distance) {
  const u = Math.max(0, Math.min(1, distance / TANK_ENTRY_LENGTH)),
    p = tankEntryCurve.getPointAt(u),
    v = tankEntryCurve.getTangentAt(u);
  return { x: p.x, z: p.z, yaw: Math.atan2(-v.x, -v.z), distance };
}
export function tankEntrySpeed(distance) {
  const u = Math.max(0, Math.min(1, (TANK_ENTRY_LENGTH - distance) / 12));
  return 1.65 + 1.55 * u * u * (3 - 2 * u);
}
export function tankEntryCorridor(x, z) {
  let best = Infinity,
    a = corridorSamples[0];
  for (let i = 1; i <= 96; i++) {
    const b = corridorSamples[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - u * dx, z - a.z - u * dz));
    a = b;
  }
  return best;
}
