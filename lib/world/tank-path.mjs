import { tankEntryCorridor } from './tank-entry.mjs';
const samples = [],
  count = 512;
let length = 0,
  previous;
for (let i = 0; i <= count; i++) {
  const a = (i / count) * Math.PI * 2,
    p = { x: 30 + 48 * Math.sin(a), z: -47 + 9 * Math.cos(a) };
  if (previous) length += Math.hypot(p.x - previous.x, p.z - previous.z);
  samples.push({ ...p, s: length });
  previous = p;
}
export const TANK_ROUTE_LENGTH = length;
export function tankPose(time) {
  const s = (((time * 1.65) % length) + length) % length;
  let lo = 0,
    hi = count;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (samples[m].s < s) lo = m;
    else hi = m;
  }
  const a = samples[lo],
    b = samples[hi],
    t = (s - a.s) / (b.s - a.s),
    dx = b.x - a.x,
    dz = b.z - a.z;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    yaw: Math.atan2(-dx, -dz),
    distance: s,
  };
}
export function tankCorridorDistance(x, z) {
  if (x < -35 || x > 90 || z < -70 || z > 20) return Infinity;
  let best = tankEntryCorridor(x, z);
  for (let i = 4; i < samples.length; i += 4) {
    const a = samples[Math.max(0, i - 4)],
      b = samples[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}
export function slideAroundTank(x, z, tank, radius = 0.25) {
  if (!tank) return { x, z };
  const c = Math.cos(tank.yaw),
    s = Math.sin(tank.yaw),
    dx = x - tank.x,
    dz = z - tank.z;
  let a = dx * c - dz * s,
    b = dx * s + dz * c;
  const w = 1.7 + radius,
    h = 3.1 + radius;
  if (Math.abs(a) < w && Math.abs(b) < h) {
    if (w - Math.abs(a) < h - Math.abs(b)) a = Math.sign(a || 1) * w;
    else b = Math.sign(b || 1) * h;
    x = tank.x + a * c + b * s;
    z = tank.z - a * s + b * c;
  }
  return { x, z };
}

export function tankCanAdvance(time, visitor) {
  const p = tankPose(time);
  return Math.hypot(p.x - visitor.x, p.z - visitor.z) > 7.6;
}
export function tankOccludes(tank, camera, body, ground = 0) {
  const dx = body.x - camera.x,
    dz = body.z - camera.z,
    len = dx * dx + dz * dz;
  if (len < 1e-6) return false;
  const u = ((tank.x - camera.x) * dx + (tank.z - camera.z) * dz) / len,
    y = camera.y + (body.y - camera.y) * u,
    inside =
      Math.hypot(camera.x - tank.x, camera.z - tank.z) < 3 &&
      camera.y > ground - 0.2 &&
      camera.y < ground + 3;
  return (
    inside ||
    (u > 0 &&
      u < 0.98 &&
      Math.hypot(camera.x + dx * u - tank.x, camera.z + dz * u - tank.z) < 2.6 &&
      y > ground - 0.2 &&
      y < ground + 3)
  );
}
export function tankViewFrame(p, ground = 0) {
  return {
    center: [p.x - Math.sin(p.yaw) * 0.947, ground + 1.35, p.z - Math.cos(p.yaw) * 0.947],
    normal: [Math.cos(p.yaw), 0, -Math.sin(p.yaw)],
    yaw: p.yaw + Math.PI / 2,
    width: 9,
    height: 4.2,
  };
}
