// Metres and seconds. Independent loops leave the tank and exhibition corridors clear.
function loop(cx, cz, rx, rz) {
  const points = [];
  let length = 0,
    last;
  for (let i = 0; i <= 512; i++) {
    const a = (i / 512) * Math.PI * 2,
      p = { x: cx + rx * Math.sin(a), z: cz + rz * Math.cos(a) };
    if (last) length += Math.hypot(p.x - last.x, p.z - last.z);
    points.push({ ...p, s: length });
    last = p;
  }
  return { points, length };
}
const tractor = loop(31, 40, 24, 8),
  wolves = loop(60, -30, 11, 2.5);
function at(path, d, forward = -1) {
  const s = ((d % path.length) + path.length) % path.length;
  let lo = 0,
    hi = 512;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (path.points[m].s < s) lo = m;
    else hi = m;
  }
  const a = path.points[lo],
    b = path.points[hi],
    t = (s - a.s) / (b.s - a.s),
    dx = b.x - a.x,
    dz = b.z - a.z,
    n = Math.hypot(dx, dz);
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    yaw: Math.atan2(forward * dx, forward * dz),
    dx: dx / n,
    dz: dz / n,
    distance: s,
  };
}
export const TRACTOR_SPEED = 1.65;
export function tractorPose(time) {
  return at(tractor, time * TRACTOR_SPEED);
}
export const WOLF_COUNT = 4;
export function wolfPose(time, index) {
  const p = at(wolves, time * 0.76 - index * 3.1, 1),
    lateral = [0, 0.75, -0.6, 0.35][index];
  return { ...p, x: p.x - p.dz * lateral, z: p.z + p.dx * lateral };
}
function corridor(path, x, z) {
  let best = Infinity;
  for (let i = 4; i < path.points.length; i += 4) {
    const a = path.points[i - 4],
      b = path.points[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - u * dx, z - a.z - u * dz));
  }
  return best;
}
export function tractorCorridorDistance(x, z) {
  return corridor(tractor, x, z);
}
export function wolfCorridorDistance(x, z) {
  return corridor(wolves, x, z);
}
export function airlinerPose(time) {
  const a = time * 0.105 - 1.2,
    x = 20 + 260 * Math.sin(a),
    z = 20 + 210 * Math.cos(a),
    dx = 260 * 0.105 * Math.cos(a),
    dz = -210 * 0.105 * Math.sin(a);
  return {
    x,
    z,
    y: 168 + 7 * Math.sin(a * 0.7),
    yaw: Math.atan2(-dx, -dz),
    bank: -0.13 * Math.cos(a),
    pitch: Math.atan2(7 * 0.7 * 0.105 * Math.cos(a * 0.7), Math.hypot(dx, dz)),
  };
}
export function slideAroundTractor(x, z, p, radius = 0.25) {
  if (!p) return { x, z };
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    dx = x - p.x,
    dz = z - p.z;
  let a = dx * c - dz * s,
    b = dx * s + dz * c;
  const w = 1.55 + radius,
    h = 2.7 + radius;
  if (Math.abs(a) < w && Math.abs(b) < h) {
    if (w - Math.abs(a) < h - Math.abs(b)) a = Math.sign(a || 1) * w;
    else b = Math.sign(b || 1) * h;
    x = p.x + a * c + b * s;
    z = p.z - a * s + b * c;
  }
  return { x, z };
}
