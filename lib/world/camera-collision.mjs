import { worldObstacles, nearObstacles, trailRocks, rockRadius } from './navigation.mjs';
import { groundHeight } from './terrain.mjs';

// Clip a camera boom against the shared conservative rock cylinders. The eye
// may pass above low stones, but never through a tall scanned outcrop.
export function clearCameraEye(eye, target, rocks) {
  const dx = eye.x - target.x,
    dz = eye.z - target.z,
    dy = eye.y - target.y,
    length = Math.hypot(dx, dz),
    a = dx * dx + dz * dz;
  if (a < 1e-8) return { ...eye };
  let limit = 1;
  for (const rock of rocks ?? nearObstacles((eye.x+target.x)/2,(eye.z+target.z)/2,Math.hypot(dx,dz)/2+1)) {
    const rx =
        rock.x + (trailRocks.includes(rock) ? Math.round((target.x - rock.x) / 144) * 144 : 0),
      px = target.x - rx,
      pz = target.z - rock.z,
      r = rockRadius(rock) + 0.2,
      b = 2 * (px * dx + pz * dz),
      c = px * px + pz * pz - r * r,
      disc = b * b - 4 * a * c;
    if (disc < 0) continue;
    let enter = Math.max(0, (-b - Math.sqrt(disc)) / (2 * a)),
      leave = Math.min(limit, (-b + Math.sqrt(disc)) / (2 * a));
    const floor = groundHeight(rx, rock.z) - 0.3,
      top =
        groundHeight(rx, rock.z) + (rock.height ?? rock.scale * (rock.scaleY ?? 1) * 0.83) + 0.25;
    if (Math.abs(dy) < 1e-8) {
      if (target.y < floor || target.y > top) continue;
    } else {
      const t0 = (floor - target.y) / dy,
        t1 = (top - target.y) / dy;
      enter = Math.max(enter, Math.min(t0, t1));
      leave = Math.min(leave, Math.max(t0, t1));
    }
    if (enter <= leave && enter < limit) limit = Math.max(0.08, enter - 0.15 / length);
  }
  return { x: target.x + dx * limit, y: target.y + dy * limit, z: target.z + dz * limit };
}
