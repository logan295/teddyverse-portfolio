import { slideAroundHarbour } from './ship-site.mjs';
import { aboutPoint } from './path-geometry.mjs';
export { aboutPoint } from './path-geometry.mjs';
import { exhibitionPanels, slideAroundPanels, siteClear, broncoSite } from './layout.mjs';
import { GALLERY_END, storyChapters, photoStopDistance } from './story.mjs';
import { WORK_END, workChapters, workTrail } from './work-story.mjs';
import { trailPoint, seeded, pathZ, groundHeight } from './terrain.mjs';
import {streetSigns} from './street-signs.mjs';
import { WELCOME, entranceBasis } from './entrance.mjs';
const origin = trailPoint(0),
  nx = -origin.dz,
  nz = origin.dx;
export function routePoint(s, mode) {
  return mode === 'about' ? aboutPoint(s) : trailPoint(s);
}
export function projectRoute(x, z, mode, previous = 0) {
  const min = mode === 'work' ? -WORK_END : 0,
    max = mode === 'about' ? 49 : mode === 'work' ? 0 : GALLERY_END;
  let s = mode === 'about' ? x * nx + z * nz : previous;
  for (let i = 0; i < 5; i++) {
    const p = routePoint(s, mode);
    s = Math.max(min, Math.min(max, s + (x - p.x) * p.dx + (z - p.z) * p.dz));
  }
  return s;
}
const rng = seeded(182);
export const trailRocks = Array.from({ length: 48 }, (_, i) => ({
  x: rng() * 144,
  z: i < 20 ? 7 + rng() * 20 : -12 - rng() * 60,
  scale: 0.1 + rng() * 0.65,
  yaw: rng() * Math.PI * 2,
}));
export const rockRadius = (rock) => rock.radius ?? rock.scale * 1.4;
for (const rock of trailRocks) {
  const clearance = rockRadius(rock) + 1.5;
  if (Math.abs(rock.z - pathZ(rock.x)) < clearance)
    rock.z = pathZ(rock.x) + Math.sign(rock.z - pathZ(rock.x) || 1) * clearance;
  const rx = rock.x - 144,
    s = projectRoute(rx, rock.z, 'about'),
    p = aboutPoint(s);
  if (Math.hypot(rx - p.x, rock.z - p.z) < rockRadius(rock) + 1.7) rock.z = -14 - rng() * 4;
}
export const LOOKOUT_DISTANCE = 24;
export function lookoutPoint() {
  const p = aboutPoint(LOOKOUT_DISTANCE);
  return { x: p.x + p.dz * 10.5, z: p.z - p.dx * 10.5 };
}
const pointSegmentDistance = (x, z, a, b) => {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
};
// Fixed, authored bend clusters. Geometry and collision share these exact values.
const ar = seeded(603),
  spurStart = aboutPoint(LOOKOUT_DISTANCE),
  spurEnd = lookoutPoint();
export const aboutRocks = [];
for (const [s, side] of [
  [12, -1],
  [16, 1],
  [26, 1],
  [29, -1],
  [38, 1],
  [43, -1],
  [48, 1],
]) {
  for (let i = 0; i < 5; i++) {
    const at = aboutPoint(s + (ar() - 0.5) * 5),
      scale = i === 0 ? 3.1 + ar() * 0.5 : 0.35 + ar() * 1.1,
      scaleX = 0.9 + ar() * 0.25,
      scaleY = 1.15 + ar() * 0.5,
      scaleZ = 0.9 + ar() * 0.3,
      radius = 1.4 * scale * Math.max(scaleX, scaleZ),
      offset = side * (2.4 + radius + ar() * 2),
      rock = {
        x: at.x - at.dz * offset,
        z: at.z + at.dx * offset,
        scale,
        scaleX,
        scaleY,
        scaleZ,
        radius,
        yaw: ar() * Math.PI * 2,
        sink: 0.1 + ar() * 0.12,
      };
    if (pointSegmentDistance(rock.x, rock.z, spurStart, spurEnd) < radius + 1.5) continue;
    // Keep the four prop scenes open, with the outcrops framing their edges.
    if (
      [11, 23, 35, 47].some((d) => {
        const p = aboutPoint(d);
        return Math.hypot(rock.x - p.x, rock.z - p.z) < radius + 3.7;
      })
    )
      continue;
    aboutRocks.push(rock);
  }
}
for (const side of [-1, 1]) {
  const dx = (spurEnd.x - spurStart.x) / 10.5,
    dz = (spurEnd.z - spurStart.z) / 10.5,
    scale = side < 0 ? 1.8 : 2.05;
  aboutRocks.push({
    x: spurEnd.x + dx * 5 - dz * side * 4.6,
    z: spurEnd.z + dz * 5 + dx * side * 4.6,
    scale,
    scaleX: 1,
    scaleY: 1.45,
    scaleZ: 1.08,
    radius: scale * 1.52,
    yaw: side * 0.9,
    sink: 0.15,
  });
}
const gateRng = seeded(1003);
export const routeRocks = [];
function addRouteRock(distance, side, scale, outer = 0) {
  const p = trailPoint(distance),
    scaleX = 0.95 + gateRng() * 0.22,
    scaleY = 1.35 + gateRng() * 0.4,
    scaleZ = 1.1 + gateRng() * 0.25,
    radius = 1.4 * scale * Math.max(scaleX, scaleZ),
    offset = side * (radius + 2.4 + outer),
    rock = {
      x: p.x - p.dz * offset,
      z: p.z + p.dx * offset,
      scale,
      scaleX,
      scaleY,
      scaleZ,
      radius,
      yaw: gateRng() * 6.28,
      sink: 0.17,
    };
  const clear = exhibitionPanels.every((f) => {
    const dx = rock.x - f.center[0],
      dz = rock.z - f.center[2];
    if (dx * dx + dz * dz > (f.width + radius + 1) ** 2) return true;
    const lx = dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw),
      lz = dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw);
    return (
      Math.hypot(Math.max(0, Math.abs(lx) - f.width / 2 - 0.35), Math.max(0, Math.abs(lz) - 0.3)) >
      radius + 0.35
    );
  });
  if (clear) routeRocks.push(rock);
}
for (const c of storyChapters)
  for (const side of [-1, 1])
    addRouteRock(photoStopDistance(c.start) - 6, side, side < 0 ? 2.2 : 2.65);
for (let s = 25, i = 0; s < GALLERY_END; s += 30, i++) {
  const side = i % 2 ? 1 : -1;
  addRouteRock(s, side, 1.7 + gateRng() * 0.85, 2.5);
  addRouteRock(s + 3, side, 0.7 + gateRng() * 0.5, 3.7);
}
for (const c of workChapters)
  for (const side of [-1, 1]) {
    addRouteRock(c.distance + 5, side, 2.1 + gateRng() * 0.45, 1);
    addRouteRock(c.distance - 18, side, 1.6, 2);
  }
for (let s = -8; s > -WORK_END; s -= 7) {
  for (const side of [-1, 1]) addRouteRock(s, side, 3.1 + gateRng() * 1.1, 4.0);
}
// The Gallery/Work branches never intrude into About's playable corridor.
for (let i = routeRocks.length - 1; i >= 0; i--) {
  const r = routeRocks[i],
    s = projectRoute(r.x, r.z, 'about'),
    p = aboutPoint(s);
  if (
    (s > 0 && s < 49 && Math.hypot(p.x - r.x, p.z - r.z) < rockRadius(r) + 1.6) ||
    pointSegmentDistance(r.x, r.z, spurStart, spurEnd) < rockRadius(r) + 1.3
  )
    routeRocks.splice(i, 1);
}
// Authored object pockets are empty in the renderer and in collision.
for (let i = routeRocks.length - 1; i >= 0; i--)
  if (!siteClear(routeRocks[i].x, routeRocks[i].z, rockRadius(routeRocks[i]) + 0.55))
    routeRocks.splice(i, 1);
for (let i = aboutRocks.length - 1; i >= 0; i--)
  if (!siteClear(aboutRocks[i].x, aboutRocks[i].z, rockRadius(aboutRocks[i]) + 0.3))
    aboutRocks.splice(i, 1);
export const fixedRocks = [...aboutRocks, ...routeRocks];
export const worldRocks = [...trailRocks, ...fixedRocks];
const r = entranceBasis.right,
  n = entranceBasis.forward;
export const worldObstacles = [
  { ...broncoSite, scale: 1, yaw: broncoSite.yaw, height: 2.1 },
  ...worldRocks,
  ...[-WELCOME.supportSpan, WELCOME.supportSpan].map((side) => ({
    x: n[0] * WELCOME.distance + r[0] * side,
    z: n[2] * WELCOME.distance + r[2] * side,
    radius: 0.24,
    scale: 1,
    yaw: 0,
    height: 7.6,
  })),
  ...streetSigns.map(s=>({x:s.x,z:s.z,radius:.17,scale:1,yaw:s.yaw,height:s.y+.32})),
];
const cells = new Map(),
  cellSize = 16,
  periodic = new Set(trailRocks);
for (const rock of worldObstacles) {
  if (periodic.has(rock)) continue;
  const key = Math.floor(rock.x / cellSize) + ',' + Math.floor(rock.z / cellSize);
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push(rock);
}
export function nearObstacles(x, z, range = 10) {
  const result = [];
  for (const rock of trailRocks) {
    const px = rock.x + Math.round((x - rock.x) / 144) * 144;
    if (
      Math.hypot(px - x, rock.z - z) < range + rockRadius(rock) &&
      siteClear(px, rock.z, rockRadius(rock))
    )
      result.push(rock);
  }
  const reach = range + 12;
  for (let i = Math.floor((x - reach) / cellSize); i <= Math.floor((x + reach) / cellSize); i++)
    for (let j = Math.floor((z - reach) / cellSize); j <= Math.floor((z + reach) / cellSize); j++) {
      for (const rock of cells.get(i + ',' + j) || [])
        if (Math.hypot(rock.x - x, rock.z - z) < range + rockRadius(rock)) result.push(rock);
    }
  return result;
}
export function slideAroundRocks(x, z, radius = 0.25) {
  const start = { x, z };
  for (let pass = 0; pass < 48; pass++) {
    let moved = false;
    for (const rock of nearObstacles(x, z, 6)) {
      const rx = rock.x + (periodic.has(rock) ? Math.round((x - rock.x) / 144) * 144 : 0),
        dx = x - rx,
        dz = z - rock.z,
        d = Math.hypot(dx, dz),
        limit = radius + rockRadius(rock);
      if (d < limit - 1e-9) {
        x = rx + (d > 0.0001 ? dx / d : 1) * limit;
        z = rock.z + (d > 0.0001 ? dz / d : 0) * limit;
        moved = true;
      }
    }
    const panels = slideAroundPanels(x, z, radius),
      p = slideAroundHarbour(panels.x, panels.z, radius);
    if (Math.hypot(p.x - x, p.z - z) > 1e-9) moved = true;
    x = p.x;
    z = p.z;
    if (!moved) break;
  }
  const clear = (a, b) => {
    if (
      nearObstacles(a, b, 1).some((r) => {
        const rx = r.x + (periodic.has(r) ? Math.round((a - r.x) / 144) * 144 : 0);
        return Math.hypot(a - rx, b - r.z) < radius + rockRadius(r) - 1e-6;
      })
    )
      return false;
    const panels = slideAroundPanels(a, b, radius),
      p = slideAroundHarbour(panels.x, panels.z, radius);
    return Math.hypot(p.x - a, p.z - b) < 1e-6;
  };
  if (clear(x, z)) return { x, z };
  // Exceptional recovery for an imported spawn inside several intersecting
  // boulders. Ordinary walking resolves in one or two local slide iterations.
  for (let d = 0.5; d <= 30; d += 0.5)
    for (let i = 0; i < 64; i++) {
      const a = start.x + Math.cos((i * Math.PI) / 32) * d,
        b = start.z + Math.sin((i * Math.PI) / 32) * d;
      if (clear(a, b)) return { x: a, z: b };
    }
  return { x, z };
}
export function cameraRelativeAxes(x, y, yaw) {
  const magnitude = Math.min(1, Math.hypot(x, y));
  if (!magnitude) return { x: 0, z: 0 };
  const norm = Math.hypot(x, y),
    rightX = -Math.cos(yaw),
    rightZ = Math.sin(yaw);
  return {
    x: ((Math.sin(yaw) * y + rightX * x) / norm) * magnitude,
    z: ((Math.cos(yaw) * y + rightZ * x) / norm) * magnitude,
  };
}
