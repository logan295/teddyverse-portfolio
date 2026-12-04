import { tractorCorridorDistance, wolfCorridorDistance } from './ambient-routes.mjs';
import { tankCorridorDistance } from './tank-path.mjs';
import { SHIP_SITE } from './ship-site.mjs';
import { aboutStops } from './about-story.mjs';
import { plaqueLayout } from './typeset.mjs';
import { aboutPoint } from './path-geometry.mjs';
import { trailPoint, groundHeight } from './terrain.mjs';
import { photoTrailOrder, photoStopDistance } from './story.mjs';
import media from './gallery-media.json' with { type: 'json' };
import { workTrail, workChapters } from './work-story.mjs';
import { frameStyle, frameBounds } from './frame-style.mjs';
function makeFrame(distance, aspect, side, direction, key, offset = 6.5) {
  const p = trailPoint(distance + direction * 3),
    visitor = trailPoint(distance - direction * 2),
    style = frameStyle(key),
    width = Math.min(aspect > 1 ? 5.9 : 3.8, 5.7 * aspect) * style.size,
    height = width / aspect,
    bounds = frameBounds(width, height, key),
    x = p.x - p.dz * offset * side,
    z = p.z + p.dx * offset * side,
    yaw = Math.atan2(visitor.x - x, visitor.z - z);
  return {
    center: [x, groundHeight(x, z) + 0.65 + bounds.height / 2 - bounds.offsetY, z],
    normal: [Math.sin(yaw), 0, Math.cos(yaw)],
    width,
    height,
    yaw,
    outerWidth: bounds.width,
    outerHeight: bounds.height,
    outerOffsetY: bounds.offsetY,
    key,
  };
}
export function frameAt(distance, aspect, side, direction) {
  return makeFrame(distance, aspect, side, direction, 'frame:' + distance);
}
export function galleryFrame(index) {
  const stop = photoTrailOrder.indexOf(index),
    p = media[index],
    lane = Math.floor((stop % 6) / 2),
    jitter = Math.sin(index * 4.3) * 1.3;
  return makeFrame(
    photoStopDistance(stop) + jitter,
    p.width / p.height,
    stop % 2 ? -1 : 1,
    1,
    'gallery:' + index,
    6.0 + lane * 5.3,
  );
}
export function projectFrame(project) {
  const c = workChapters[project],
    f = makeFrame(c.distance, project === 1 ? 4 / 3 : 1.2, -1, -1, 'project:' + project, 7);
  return f;
}
export function projectStoryFrame(index) {
  return projectFrame(workTrail[index].project);
}
export function inspectFrame(frame) {
  const h = frame.outerHeight ?? frame.height;
  return {
    ...frame,
    center: [frame.center[0], frame.center[1] + (frame.outerOffsetY ?? 0) - 0.05, frame.center[2]],
    width: (frame.outerWidth ?? frame.width) + 0.3,
    height: h + 1.1,
  };
}
export function captionSite(frame) {
  const side = (frame.outerWidth ?? frame.width) / 2 + 1.65,
    x = frame.center[0] + Math.cos(frame.yaw) * side + frame.normal[0] * 0.8,
    z = frame.center[2] - Math.sin(frame.yaw) * side + frame.normal[2] * 0.8;
  return { x, z, y: groundHeight(x, z), yaw: frame.yaw };
}
export function projectSign(project) {
  const f = projectFrame(project),
    side = (f.outerWidth ?? f.width) / 2 + 1.75,
    x = f.center[0] + Math.cos(f.yaw) * side + f.normal[0] * 0.8,
    z = f.center[2] - Math.sin(f.yaw) * side + f.normal[2] * 0.8;
  return { x, z, y: groundHeight(x, z), yaw: f.yaw };
}
const ford = projectFrame(0),
  p = trailPoint(workChapters[0].distance);
export const broncoSite = {
  x: ford.center[0] + p.dx * 8.5,
  z: ford.center[2] + p.dz * 8.5,
  yaw: Math.atan2(-p.dx, -p.dz) + 0.25,
  radius: 3.1,
};
export const exhibitionPanels = [
  ...photoTrailOrder.map(galleryFrame),
  ...workChapters.map((_, i) => projectFrame(i)),
];
function aboutAnchor(index) {
  const p = aboutPoint([6, 18, 30, 42][index] + 4),
    v = aboutPoint([6, 18, 30, 42][index]),
    side = index % 2 ? -1 : 1,
    x = p.x - p.dz * 3.9 * side,
    z = p.z + p.dx * 3.9 * side;
  return { x, z, y: groundHeight(x, z), yaw: Math.atan2(v.x - x, v.z - z) };
}
export function aboutSignSite(index) {
  if (index === 3) return aboutAnchor(index);
  const f = aboutMediaFrame(index),
    side = (f.outerWidth ?? f.width) / 2 + 1.7,
    x = f.center[0] + Math.cos(f.yaw) * side + f.normal[0] * 0.8,
    z = f.center[2] - Math.sin(f.yaw) * side + f.normal[2] * 0.8;
  return { x, z, y: groundHeight(x, z), yaw: f.yaw };
}
export const siteReservations = [
  { ...broncoSite, radius: 4.4, id: 'bronco' },
  ...exhibitionPanels.map((f, i) => ({
    x: f.center[0],
    z: f.center[2],
    radius: Math.max(f.outerWidth / 2, 2) + 1,
    id: 'frame:' + i,
  })),
  ...exhibitionPanels.map((f, i) => ({ ...captionSite(f), radius: 1.35, id: 'caption:' + i })),
  ...workChapters.map((_, i) => ({ ...projectSign(i), radius: 2.1, id: 'project-sign:' + i })),
  ...[0, 1, 2, 3].map((i) => ({ ...aboutSignSite(i), radius: 4.2, id: 'about:' + i })),
  ...[0, 1, 2].map((i) => {
    const f = aboutMediaFrame(i);
    return { x: f.center[0], z: f.center[2], radius: 5, id: 'about-media:' + i };
  }),
  { ...SHIP_SITE, radius: 25, id: 'ship-harbour' },
];
export function siteClear(x, z, radius = 0) {
  if (tankCorridorDistance(x, z) < radius + 5.4) return false;
  if (tractorCorridorDistance(x, z) < radius + 4 || wolfCorridorDistance(x, z) < radius + 2)
    return false;
  return siteReservations.every((s) => Math.hypot(x - s.x, z - s.z) >= s.radius + radius);
}
export function slideAroundPanels(x, z, radius = 0.25) {
  for (const p of exhibitionPanels) {
    const dx = x - p.center[0],
      dz = z - p.center[2],
      width = p.outerWidth ?? p.width;
    if (dx * dx + dz * dz > (width + radius) ** 2) continue;
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      lx = dx * c - dz * s,
      lz = dx * s + dz * c,
      hx = width / 2 + radius,
      hz = 0.15 + radius;
    if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
      const ox = hx - Math.abs(lx),
        oz = hz - Math.abs(lz);
      let a = lx,
        b = lz;
      if (ox < oz) a = Math.sign(lx || 1) * hx;
      else b = Math.sign(lz || 1) * hz;
      x = p.center[0] + a * c + b * s;
      z = p.center[2] - a * s + b * c;
    }
  }
  return { x, z };
}

export function aboutMediaFrame(index, asset = 0) {
  const visitor = aboutPoint(aboutStops[index].distance);
  if (index === 3) {
    const dx = visitor.x - SHIP_SITE.x,
      dz = visitor.z - SHIP_SITE.z,
      d = Math.hypot(dx, dz);
    return {
      center: [SHIP_SITE.x, SHIP_SITE.y + 4.8, SHIP_SITE.z],
      normal: [dx / d, 0, dz / d],
      width: 20.5,
      height: 10.5,
      yaw: Math.atan2(dx, dz),
    };
  }
  const site = aboutAnchor(index),
    side = index === 0 ? -6.4 : 4.4,
    first = aboutPoint(16),
    firstAxis = trailPoint(0),
    x =
      index === 0
        ? first.x - firstAxis.dx * 6
        : site.x + Math.cos(site.yaw) * side - Math.sin(site.yaw) * 1.5,
    z =
      index === 0
        ? first.z - firstAxis.dz * 6
        : site.z - Math.sin(site.yaw) * side - Math.cos(site.yaw) * 1.5,
    media = aboutStops[index].media[asset] || aboutStops[index].media[0],
    aspect = media.width / media.height,
    width = Math.min(5.4, 3.8 * aspect),
    height = width / aspect,
    yaw =
      index === 0
        ? Math.atan2(firstAxis.dx, firstAxis.dz)
        : Math.atan2(visitor.x - x, visitor.z - z),
    bounds = frameBounds(width, height, 'about:' + index),
    base = Math.max(
      ...[
        [0, 0],
        [4, 0],
        [-4, 0],
        [0, 4],
        [0, -4],
      ].map(([dx, dz]) => groundHeight(x + dx, z + dz)),
    );
  return {
    center: [x, base + 0.9 + height / 2, z],
    normal: [Math.sin(yaw), 0, Math.cos(yaw)],
    width,
    height,
    yaw,
    outerWidth: bounds.width,
    outerHeight: bounds.height,
    outerOffsetY: bounds.offsetY,
  };
}
