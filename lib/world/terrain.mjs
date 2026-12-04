import { SHIP_SITE, harbourRadius } from './ship-site.mjs';
import { GALLERY_END } from './story.mjs';
import { WORK_END } from './work-story.mjs';
// Metres throughout the world. The shared input engine reports millimetres.
export const WORLD_PERIOD = 144;
export const INPUT_TO_METRES = 0.001;
export const WALK_METRES_PER_SECOND = 0.88654;
export const physicalPosition = (movement) => movement.position * INPUT_TO_METRES;
export const physicalSpeed = (movement) => movement.velocity * INPUT_TO_METRES;
export const wrap = (x, period = WORLD_PERIOD) =>
  ((((x + period / 2) % period) + period) % period) - period / 2;
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
export function groundHeight(x, z) {
  // A level two-metre walking corridor preserves the authored heel/toe contacts.
  // Its shoulders blend continuously into the surrounding height field.
  const path = smooth((Math.abs(z - pathZ(x)) - 1.15) / 5.5);
  const k = (x * Math.PI * 2) / WORLD_PERIOD;
  const px = ((x % WORLD_PERIOD) + WORLD_PERIOD) % WORLD_PERIOD;
  const mound = (cx, cz, sx, sz, h) =>
    h * Math.exp(-((wrap(px - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
  const hills =
    mound(12, -33, 24, 19, 4.5) +
    mound(72, -39, 28, 22, 6) +
    mound(125, -28, 20, 17, 3.2) +
    mound(36, 42, 30, 21, 5) +
    mound(106, 37, 24, 19, 4);
  const h = trailPoint(0),
    s = x * -h.dz + z * h.dx,
    lateral = x * h.dx + z * h.dz - Math.sin(s * 0.11) * 2.5;
  const waterfront = smooth((s - 26) / 12);
  const aboutBlend =
    s > 0
      ? (1 - smooth((Math.abs(lateral) - (1.15 + waterfront * 12)) / 7)) *
        smooth(s / 4) *
        (1 - smooth((s - 90) / 14))
      : 0;
  const original =
    (1 - aboutBlend) *
    (smooth((Math.abs(z - pathZ(x)) - 9) / 12) * hills +
      path *
        (0.24 * Math.sin(k * 3 + z * 0.16) +
          0.18 * Math.sin(k * 7 - z * 0.29) +
          0.09 * Math.cos(k * 13 + z * 0.61) +
          0.12));
  const harbour = 1 - smooth((harbourRadius(x, z) - 0.8) / 0.27);
  return original * (1 - harbour) + (SHIP_SITE.y - 1.3) * harbour;
}
export function seeded(seed = 8128) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function boundJourney(movement, mode) {
  const low = mode === 'work' ? -WORK_END * 1000 : 0,
    high = mode === 'work' ? 0 : GALLERY_END * 1000;
  if (movement.position < low || movement.position > high) {
    movement.position = Math.max(low, Math.min(high, movement.position));
    movement.velocity = 0;
    movement.target = 0;
    movement.held = 0;
  }
}
// A winding, arc-length-parameterised trail. Distance and walk cadence stay in metres.
export function pathZ(x) {
  const a = (x * Math.PI * 2) / WORLD_PERIOD;
  return 5 * Math.sin(a * 2) + 3 * Math.sin(a * 3);
}
const arc = [{ x: 0, s: 0 }];
for (let i = 1; i <= 1440; i++) {
  const x = i * 0.1,
    prev = arc[i - 1];
  arc.push({ x, s: prev.s + Math.hypot(0.1, pathZ(x) - pathZ(prev.x)) });
}
export const TRAIL_PERIOD = arc.at(-1).s;
export function trailPoint(distance) {
  const cycle = Math.floor(distance / TRAIL_PERIOD),
    s = distance - cycle * TRAIL_PERIOD;
  let lo = 0,
    hi = arc.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (arc[m].s < s) lo = m;
    else hi = m;
  }
  const x =
    cycle * 144 +
    arc[lo].x +
    ((arc[hi].x - arc[lo].x) * (s - arc[lo].s)) / (arc[hi].s - arc[lo].s || 1);
  const derivative = (pathZ(x + 0.01) - pathZ(x - 0.01)) / 0.02,
    n = Math.hypot(1, derivative);
  return { x, z: pathZ(x), dx: 1 / n, dz: derivative / n };
}

export function trailDistanceAtX(x) {
  const cycle = Math.floor(x / 144),
    local = x - cycle * 144,
    i = Math.min(1439, Math.max(0, Math.floor(local * 10))),
    f = (local - arc[i].x) / 0.1;
  return cycle * TRAIL_PERIOD + arc[i].s + (arc[i + 1].s - arc[i].s) * f;
}
