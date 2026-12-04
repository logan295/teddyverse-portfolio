import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { frameBounds, frameStyle } from './frame-style.mjs';
function outline(w, h, shape, variant, cap) {
  const p = new THREE.Shape();
  if (shape === 'oval') {
    p.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0);
    return p;
  }
  if (shape === 'arch') {
    const radius = w / 2,
      base = -h / 2,
      spring = h / 2 - (cap ?? Math.min((w - 0.22) * 0.35, 1.3));
    p.moveTo(-w / 2, base);
    p.lineTo(w / 2, base);
    p.lineTo(w / 2, spring);
    p.absellipse(0, spring, radius, cap ?? Math.min((w - 0.22) * 0.35, 1.3), 0, Math.PI, false, 0);
    p.closePath();
    return p;
  }
  if (shape === 'octagon') {
    const c = Math.min(w, h) * 0.14;
    [
      [-w / 2 + c, -h / 2],
      [w / 2 - c, -h / 2],
      [w / 2, -h / 2 + c],
      [w / 2, h / 2 - c],
      [w / 2 - c, h / 2],
      [-w / 2 + c, h / 2],
      [-w / 2, h / 2 - c],
      [-w / 2, -h / 2 + c],
    ].forEach((v, i) => (i ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1])));
    p.closePath();
    return p;
  }
  const r = shape === 'scallop' ? 0.06 + variant * 0.04 : 0.025;
  const corners = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ];
  corners.forEach(([x, y], i) => {
    if (!i) p.moveTo(x, y);
    const end = corners[(i + 1) % 4];
    for (let j = 1; j <= 20; j++) {
      const t = j / 20,
        bulge = shape === 'scallop' ? Math.sin(t * Math.PI * 8) * r : 0,
        nx = i % 2 === 0 ? 0 : i === 1 ? 1 : -1,
        ny = i % 2 === 1 ? 0 : i === 0 ? -1 : 1;
      p.lineTo(x + (end[0] - x) * t + nx * bulge, y + (end[1] - y) * t + ny * bulge);
    }
  });
  p.closePath();
  return p;
}

function aperture(w, h, style) {
  return outline(w, h, style.shape, style.variant, Math.min(w * 0.32, h * 0.32));
}
function cutout(shape) {
  const p = new THREE.Path();
  p.setFromPoints(shape.getPoints(100).reverse());
  p.closePath();
  return p;
}
export function createPhotoGeometry(w, h, identity) {
  const style = frameStyle(identity),
    g = new THREE.ShapeGeometry(aperture(w + 0.006, h + 0.006, style), 48);
  coverPhotoUV(g, w, h, w / h);
  return g;
}
export function coverPhotoUV(g, w, h, aspect) {
  if (!g.boundingBox) g.computeBoundingBox();
  const box = g.boundingBox,
    W = box.max.x - box.min.x,
    H = box.max.y - box.min.y,
    cx = (box.max.x + box.min.x) / 2,
    cy = (box.max.y + box.min.y) / 2,
    cropX = Math.min(1, W / H / aspect),
    cropY = Math.min(1, aspect / (W / H)),
    pos = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, 0.5 + ((pos.getX(i) - cx) / W) * cropX, 0.5 + ((pos.getY(i) - cy) / H) * cropY);
  uv.needsUpdate = true;
}
export function createFrameGeometries(w, h, identity) {
  const style = frameStyle(identity),
    bounds = frameBounds(w, h, identity);
  const outer = aperture(bounds.width, bounds.height, style);
  outer.holes.push(cutout(aperture(w + 0.14, h + 0.14, style)));
  const body = new THREE.ExtrudeGeometry(outer, {
    depth: style.depth,
    bevelEnabled: true,
    bevelSize: 0.026,
    bevelThickness: 0.022,
    bevelSegments: 3,
    curveSegments: 48,
    steps: 1,
  });
  body.translate(0, 0, -style.depth);
  const liner = aperture(w + 0.16, h + 0.16, style);
  liner.holes.push(cutout(aperture(w, h, style)));
  const lip = new THREE.ExtrudeGeometry(liner, {
    depth: 0.035,
    bevelEnabled: true,
    bevelSize: 0.009,
    bevelThickness: 0.009,
    bevelSegments: 2,
    curveSegments: 48,
  });
  lip.translate(0, 0, 0.006);
  const back = createPhotoGeometry(w, h, identity),
    beads = [];
  if (style.ornaments) {
    const edge = aperture(bounds.width - 0.11, bounds.height - 0.11, style);
    for (const p of edge.getSpacedPoints(90).slice(0, -1)) {
      const b = new THREE.SphereGeometry(0.025 + style.variant * 0.009, 6, 4);
      b.translate(p.x, p.y, 0.03);
      beads.push(b);
    }
  }
  const decoration = beads.length ? mergeGeometries(beads) : null;
  beads.forEach((b) => b.dispose());
  return { body, lip, back, decoration };
}

export function frameAperture(w, h, identity) {
  return aperture(w, h, frameStyle(identity));
}
