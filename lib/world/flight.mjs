import * as THREE from 'three';
import { entranceBasis } from './entrance.mjs';
const r = entranceBasis.right,
  n = entranceBasis.forward;
const point = (x, y, z) => new THREE.Vector3(r[0] * x + n[0] * z, y, r[2] * x + n[2] * z);
const approach = new THREE.CatmullRomCurve3(
  [
    point(-12, 23, 145),
    point(-5, 24, 72),
    point(0, 27, -6),
    point(-48, 33, -30),
    point(-48, 36, 10),
    point(-16, 35, 8),
    point(0, 35, 25),
  ],
  false,
  'centripetal',
);
export const FLYOVER_SECONDS = 9;
function position(t) {
  if (t < FLYOVER_SECONDS) return approach.getPointAt(Math.max(0, t) / FLYOVER_SECONDS);
  const a = ((t - FLYOVER_SECONDS) * Math.PI * 2) / 19;
  return point(55 * Math.sin(a), 35 + 2 * Math.sin(a), 25 + 30 * Math.sin(2 * a));
}
export function flightPose(time) {
  const t = Math.max(0, time),
    p = position(t),
    before = position(Math.max(0, t - 0.025)),
    after = position(t + 0.025),
    v = after.clone().sub(before).normalize(),
    v0 = p.clone().sub(before).normalize(),
    v1 = after.clone().sub(p).normalize();
  const curvature = v0.x * v1.z - v0.z * v1.x;
  const bank = THREE.MathUtils.clamp(-curvature * 28, -0.46, 0.46);
  const right = new THREE.Vector3().crossVectors(v, new THREE.Vector3(0, 1, 0)).normalize(),
    back = v.clone().negate(),
    up = new THREE.Vector3().crossVectors(back, right).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(right, up, back),
  );
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), bank));
  return {
    position: p.toArray(),
    quaternion: q.toArray(),
    bank,
    phase: t < FLYOVER_SECONDS ? 'arrival' : 'figure-eight',
  };
}
