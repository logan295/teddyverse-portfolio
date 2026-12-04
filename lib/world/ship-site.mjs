// Authored harbour beyond About's final bend. Independent of terrain sampling.
export const SHIP_SITE = Object.freeze({
  x: -53,
  z: 50,
  y: -0.06,
  yaw: 2.85,
  length: 18,
  waterX: 22,
  waterZ: 16,
});
export function harbourRadius(x, z) {
  return Math.hypot((x - SHIP_SITE.x) / SHIP_SITE.waterX, (z - SHIP_SITE.z) / SHIP_SITE.waterZ);
}

export function slideAroundHarbour(x, z, radius = 0.25) {
  const dx = x - SHIP_SITE.x,
    dz = z - SHIP_SITE.z,
    r = Math.hypot(dx / SHIP_SITE.waterX, dz / SHIP_SITE.waterZ),
    edge = 1.04 + radius / SHIP_SITE.waterZ;
  if (r >= edge) return { x, z };
  return r > 0.0001
    ? { x: SHIP_SITE.x + (dx * edge) / r, z: SHIP_SITE.z + (dz * edge) / r }
    : { x: SHIP_SITE.x + SHIP_SITE.waterX * edge, z: SHIP_SITE.z };
}
