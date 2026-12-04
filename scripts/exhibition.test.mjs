import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {
  createFrameGeometries,
  createPhotoGeometry,
  frameAperture,
  coverPhotoUV,
} from '../lib/world/frame-geometry.mjs';
import { frameStyle, frameBounds } from '../lib/world/frame-style.mjs';
import {
  exhibitionPanels,
  captionSite,
  broncoSite,
  projectFrame,
  siteClear,
} from '../lib/world/layout.mjs';
import { fixedRocks, rockRadius } from '../lib/world/navigation.mjs';
import { plaqueLayout, cleanType } from '../lib/world/typeset.mjs';
import { workChapters, workTrail } from '../lib/world/work-story.mjs';
import { flightPose, FLYOVER_SECONDS } from '../lib/world/flight.mjs';
import {
  GEAR,
  TRACK_LENGTH,
  TRACK_PITCH,
  trackLinkPose,
  differentialTravel,
} from '../lib/world/tank-running-gear.mjs';
import {
  TANK_ENTRY_START,
  TANK_ENTRY_LENGTH,
  tankEntryPose,
  tankEntrySpeed,
} from '../lib/world/tank-entry.mjs';
import { entranceBasis } from '../lib/world/entrance.mjs';
import { arrivalView } from '../lib/world/arrival-shot.mjs';
import { siteReservations } from '../lib/world/layout.mjs';
const captions = JSON.parse(fs.readFileSync('lib/world/gallery-captions.json'));
test('all 105 frames have unique styles, shape-matched photographic apertures and finite recessed geometry', () => {
  const signatures = new Set();
  let shapes = new Set();
  for (const f of exhibitionPanels) {
    const style = frameStyle(f.key);
    const { id, ...visualStyle } = style;
    signatures.add(JSON.stringify(visualStyle));
    shapes.add(style.shape);
    const g = createFrameGeometries(f.width, f.height, f.key);
    const mesh = new THREE.Mesh(g.body, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    mesh.updateMatrixWorld();
    const ray = new THREE.Raycaster();
    const photo = createPhotoGeometry(f.width, f.height, f.key),
      art = new THREE.Mesh(photo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    art.updateMatrixWorld();
    for (const pt of frameAperture(f.width, f.height, f.key).getSpacedPoints(32).slice(0, -1)) {
      ray.set(new THREE.Vector3(pt.x * 0.97, pt.y * 0.97, 2), new THREE.Vector3(0, 0, -1));
      assert(ray.intersectObject(art).length > 0, f.key + ' photo does not meet edge');
      assert.equal(ray.intersectObject(mesh).length, 0, f.key + ' frame covers photo');
    }
    if (style.shape === 'oval') {
      ray.set(new THREE.Vector3(f.width * 0.49, f.height * 0.49, 2), new THREE.Vector3(0, 0, -1));
      assert.equal(ray.intersectObject(art).length, 0, 'oval photo still has square corners');
    }
    coverPhotoUV(photo, f.width, f.height, 1.8);
    for (const uv of photo.attributes.uv.array)
      assert(uv >= -0.01 && uv <= 1.01, 'UV exceeds source image');
    photo.dispose();
    art.material.dispose();
    for (const part of Object.values(g)) {
      if (!part) continue;
      assert([...part.attributes.position.array].every(Number.isFinite), f.key);
      part.dispose();
    }
    mesh.material.dispose();
  }
  assert.equal(signatures.size, 105);
  assert.equal(shapes.size, 7);
});
test('side plaques clear the photograph and the Bronco is separate from every frame and scanned boulder', () => {
  for (const f of exhibitionPanels) {
    const p = captionSite(f),
      dx = p.x - f.center[0],
      dz = p.z - f.center[2],
      localX = dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw);
    assert(localX - 1.0 > (f.outerWidth ?? f.width) / 2);
  }
  for (const r of fixedRocks)
    assert(
      Math.hypot(r.x - broncoSite.x, r.z - broncoSite.z) > rockRadius(r) + 4.4,
      'Bronco rock clearance',
    );
  for (const f of exhibitionPanels)
    assert(
      Math.hypot(f.center[0] - broncoSite.x, f.center[2] - broncoSite.z) > broncoSite.radius + 0.5,
      'Bronco inside a display',
    );
  assert(
    Math.hypot(projectFrame(0).center[0] - broncoSite.x, projectFrame(0).center[2] - broncoSite.z) <
      9,
  );
});
test('every authored caption and project explanation wraps without lost copy or fixed-height clipping', () => {
  for (const input of [
    ...captions.map((c) => ({
      kicker: 'TEDDY BANKER / PHOTOGRAPHY',
      title: c.title,
      body: c.copy,
      footer: 'LOOK CLOSER / INSPECT THE FRAME',
      width: 1.95,
    })),
    ...workChapters.map((c) => ({
      kicker: c.role,
      title: c.title,
      body: c.intro + ' ' + c.credits,
      footer: c.place,
      width: 2.7,
    })),
  ]) {
    const l = plaqueLayout(input);
    for (const b of l.blocks) {
      assert.equal(b.text.replace(/\s/g, ''), cleanType(input[b.name]).replace(/\s/g, ''));
      assert(b.y + b.height <= l.height - l.padding + 0.001);
      for (const line of b.text.split('\n'))
        assert(line.length * b.size * 0.601 <= l.width - l.padding * 2 + 0.001);
    }
  }
});
test('Cessna arrival joins a compact figure-eight with finite, level-biased attitudes and no accumulating roll', () => {
  let prev = null;
  for (let t = 0; t < 70; t += 0.01) {
    const p = flightPose(t);
    assert([...p.position, ...p.quaternion, p.bank].every(Number.isFinite));
    assert(Math.abs(p.bank) <= 0.46);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(...p.quaternion));
    assert(up.y > 0.85, 'inverted plane');
    if (prev)
      assert(
        new THREE.Vector3(...p.position).distanceTo(new THREE.Vector3(...prev.position)) < 0.8,
        'position discontinuity',
      );
    prev = p;
  }
  assert.equal(flightPose(0).phase, 'arrival');
  assert.equal(flightPose(FLYOVER_SECONDS + 1).phase, 'figure-eight');
  assert.deepEqual(flightPose(FLYOVER_SECONDS + 1), flightPose(FLYOVER_SECONDS + 1));
});

test('the supplied tank preserves its detailed mesh and follows a clear bounded loop with physical character clearance', async () => {
  const { tankPose, tankCorridorDistance, slideAroundTank, TANK_ROUTE_LENGTH } =
    await import('../lib/world/tank-path.mjs');
  const report = JSON.parse(fs.readFileSync('tests/fixtures/tank-inspection.json'));
  assert.equal(report.sourceTriangles, 88538);
  assert(report.bytes < 2 * 1024 * 1024);
  assert(fs.existsSync('tests/fixtures/tiger-1-supplied.glb'));
  let last;
  for (let t = 0; t < TANK_ROUTE_LENGTH / 1.65; t += 0.2) {
    const p = tankPose(t);
    assert(tankCorridorDistance(p.x, p.z) < 0.08);
    assert(!siteClear(p.x, p.z));
    if (last) assert(Math.hypot(p.x - last.x, p.z - last.z) <= 0.331);
    for (const rock of fixedRocks)
      assert(Math.hypot(p.x - rock.x, p.z - rock.z) > rockRadius(rock) + 5.2);
    const q = slideAroundTank(p.x, p.z, p);
    assert(Math.hypot(q.x - p.x, q.z - p.z) >= 1.95 - 1e-6);
    last = p;
  }
  const a = tankPose(0),
    b = tankPose(TANK_ROUTE_LENGTH / 1.65);
  assert(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6);
});

test('the background tank stops before it crowds a visitor and fades only when it blocks the view', async () => {
  const { tankPose, tankCanAdvance, tankOccludes } = await import('../lib/world/tank-path.mjs');
  const p = tankPose(0);
  assert.equal(tankCanAdvance(0, p), false);
  assert.equal(tankCanAdvance(0, { x: p.x + 20, z: p.z }), true);
  const tank = { x: 0, z: 0 };
  assert(tankOccludes(tank, { x: 0, y: 1.5, z: -5 }, { x: 0, y: 1.2, z: 5 }));
  assert(!tankOccludes(tank, { x: 10, y: 1.5, z: -5 }, { x: 10, y: 1.2, z: 5 }));
  assert(!tankOccludes(tank, { x: 0, y: 10, z: -5 }, { x: 0, y: 10, z: 5 }));
});

test('moving track links close continuously and the lower run cancels chassis travel at contact', () => {
  for (let s = 0; s < TRACK_LENGTH; s += 0.007) {
    const p = trackLinkPose(s),
      next = trackLinkPose(s + 0.001);
    assert(Object.values(p).every(Number.isFinite));
    assert(Math.hypot(p.y - next.y, p.z - next.z) < 0.00101);
    assert(Math.abs(p.y - trackLinkPose(s + TRACK_LENGTH).y) < 1e-8);
    assert(p.y >= 0.0399 && p.y <= 1.0401);
  }
  assert(Math.abs(GEAR.links * TRACK_PITCH - TRACK_LENGTH) < 1e-9);
  const a = trackLinkPose(1),
    b = trackLinkPose(1 + 0.1);
  assert.equal(a.angle, 0);
  assert(Math.abs(b.z - a.z - 0.1) < 1e-9);
  const straight = differentialTravel(0.5, 0);
  assert.deepEqual(straight, [0.5, 0.5]);
  const turn = differentialTravel(0.5, 0.1);
  assert(turn[1] > turn[0]);
  assert(Math.abs((turn[1] - turn[0]) / 2.6 - 0.1) < 1e-9);
  assert(Math.abs(differentialTravel(0.5, Math.PI * 2 + 0.1)[1] - turn[1]) < 1e-9);
});

test('the tank enters from screen left after the aircraft pass and its full hull clears the installed exhibits', () => {
  const start = tankEntryPose(0),
    cross = tankEntryPose(12),
    r = entranceBasis.right;
  // The camera faces +forward, making screen right the negative trail tangent.
  assert(start.x * r[0] + start.z * r[2] > cross.x * r[0] + cross.z * r[2]);
  assert(TANK_ENTRY_START > 4.6 && TANK_ENTRY_START < 6.5);
  let prior;
  for (let d = 0; d < TANK_ENTRY_LENGTH; d += 0.1) {
    const p = tankEntryPose(d),
      c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    assert(Object.values(p).every(Number.isFinite));
    if (prior) assert(Math.hypot(prior.x - p.x, prior.z - p.z) < 0.101);
    assert(tankEntrySpeed(d) >= 1.65 && tankEntrySpeed(d) <= 3.2);
    for (const site of siteReservations) {
      const dx = site.x - p.x,
        dz = site.z - p.z,
        a = dx * c - dz * s,
        b = dx * s + dz * c;
      assert(
        Math.hypot(Math.max(0, Math.abs(a) - 1.72), Math.max(0, Math.abs(b) - 3.1)) > site.radius,
        site.id + ' clips tank',
      );
    }
    for (const rock of fixedRocks)
      assert(Math.hypot(rock.x - p.x, rock.z - p.z) > rockRadius(rock) + 3);
    prior = p;
  }
  const end = tankEntryPose(TANK_ENTRY_LENGTH);
  assert(Math.hypot(end.x - 30, end.z + 38) < 1e-8);
  assert(
    Math.abs(Math.atan2(Math.sin(end.yaw + Math.PI / 2), Math.cos(end.yaw + Math.PI / 2))) < 0.02,
  );
  assert(fs.statSync('public/models/tiger-1-running-hull.glb').size < 600000);
});

test('the arrival camera catches the overhead Cessna on desktop and phone, then returns smoothly to the welcome view', () => {
  for (const [w, h] of [
    [1280, 720],
    [390, 844],
    [390, 667],
  ]) {
    let last;
    for (let t = 0; t <= 18.01; t += 0.01) {
      const v = arrivalView(t, w, h);
      assert([...v.position, ...v.target, v.fov].every(Number.isFinite));
      if (last) assert(Math.hypot(...v.position.map((p, i) => p - last.position[i])) < 0.2);
      if (t > 3.9 && t < 4.5) {
        const c = new THREE.PerspectiveCamera(v.fov, w / h, 0.1, 1000);
        c.position.fromArray(v.position);
        c.lookAt(new THREE.Vector3(...v.target));
        c.updateMatrixWorld();
        const p = new THREE.Vector3(...flightPose(t).position).project(c);
        assert(Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.96, `${w}: missed overhead plane at ${t}`);
      }
      last = v;
    }
  }
});
