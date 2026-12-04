import test from 'node:test';
import {siteClear} from '../lib/world/layout.mjs';
import assert from 'node:assert/strict';
import {
  trailPoint,
  groundHeight,
  TRAIL_PERIOD,
  WORLD_PERIOD,
  pathZ,
  boundJourney,
} from '../lib/world/terrain.mjs';
import { WORK_END } from '../lib/world/work-story.mjs';
import { createMovement } from '../lib/movement/engine.mjs';
test('the authored foot-contact plane remains grounded through every trail bend', () => {
  for (let s = -44; s < 152; s += 0.15) {
    const p = trailPoint(s);
    assert(Math.abs(groundHeight(p.x, p.z)) < 1e-10);
    assert(Math.abs(groundHeight(p.x, p.z + 0.35)) < 1e-10);
  }
});
test('distance along bends preserves walking speed and joins the repeating terrain', () => {
  for (let s = -40; s < 152; s += 0.35) {
    const a = trailPoint(s),
      b = trailPoint(s + 0.1);
    assert(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.1) < 0.0003);
    assert(Math.abs(Math.hypot(a.dx, a.dz) - 1) < 1e-8);
  }
  for (let s = -20; s < 150; s += 3) {
    const a = trailPoint(s),
      b = trailPoint(s + TRAIL_PERIOD);
    assert(Math.abs(b.x - a.x - WORLD_PERIOD) < 1e-8);
    assert(Math.abs(b.z - a.z) < 1e-8);
    assert(Math.abs(pathZ(a.x + WORLD_PERIOD) - a.z) < 1e-8);
  }
});
test('trail endpoints stop movement instead of letting the character leave the world', () => {
  for (const [mode, position, bound] of [
    ['trail', -500, 0],
    ['trail', (GALLERY_END + 100) * 1000, GALLERY_END * 1000],
    ['work', 200, 0],
    ['work', -(WORK_END + 100) * 1000, -WORK_END * 1000],
  ]) {
    const m = { ...createMovement(), position, velocity: 100, target: 100, held: 1 };
    boundJourney(m, mode);
    assert.equal(m.position, bound);
    assert.equal(m.velocity, 0);
    assert.equal(m.target, 0);
    assert.equal(m.held, 0);
  }
});
import { ENTRANCE_DURATION, entranceView, entranceState, hubView } from '../lib/world/entrance.mjs';
import {
  storyChapters,
  photoTrailOrder,
  chapterAtStop,
  photoStopDistance,
  trailStep,
  GALLERY_END,
} from '../lib/world/story.mjs';
test('the portal clears the door and centres the view before the camera crosses', () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
    [390, 667],
    [2560, 1080],
  ]) {
    let crossed = false;
    for (let time = 0; time < ENTRANCE_DURATION; time += 1 / 120) {
      const v = entranceView(time, w, h);
      assert([...v.position, ...v.target, v.fov, ...v.offset].every(Number.isFinite));
      if (v.inside && !crossed) {
        crossed = true;
        assert(v.door > 0.999);
        assert(Math.abs(v.offset[0]) + Math.abs(v.offset[1]) < 0.01);
      }
    }
    assert(crossed);
  }
});
test('the entrance ends at the exact trailhead camera with no framing or position jump', () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
    [390, 667],
  ]) {
    const end = entranceView(ENTRANCE_DURATION, w, h),
      hub = hubView(w, h);
    end.position.forEach((p, i) => assert(Math.abs(p - hub.position[i]) < 1e-10));
    end.target.forEach((p, i) => assert(Math.abs(p - hub.target[i]) < 1e-10));
    assert.equal(end.fov, hub.fov);
    assert(end.offset.every((value) => value === 0));
    const almost = entranceView(ENTRANCE_DURATION - 0.001, w, h);
    assert(Math.hypot(...almost.position.map((p, i) => p - end.position[i])) < 1e-5);
    assert(entranceState(ENTRANCE_DURATION).complete);
  }
});
test('story chapters cover each photograph once and have usable arrival positions', () => {
  assert.equal(new Set(photoTrailOrder).size, 101);
  const covered = storyChapters.flatMap((c) =>
    Array.from({ length: c.end - c.start + 1 }, (_, i) => c.start + i),
  );
  assert.deepEqual(
    covered,
    Array.from({ length: 101 }, (_, i) => i),
  );
  for (let stop = 0; stop < photoTrailOrder.length; stop++) {
    const c = chapterAtStop(stop);
    assert(stop >= c.start && stop <= c.end);
    assert(photoStopDistance(stop) < GALLERY_END);
  }
  assert.equal(chapterAtStop(100).id, 'road');
});
test('story transitions advance through chapters and the ending opens the About path', () => {
  for (let stop = 0; stop < photoTrailOrder.length - 1; stop++) {
    const next = trailStep(stop);
    assert(next.distance > photoStopDistance(stop));
    assert(next.distance < GALLERY_END);
    assert.equal(next.journey, null);
  }
  for (const chapter of storyChapters.slice(0, -1)) {
    assert.equal(trailStep(chapter.end).distance, photoStopDistance(chapter.end + 1));
    assert(trailStep(chapter.end).label.includes(chapter.transition));
  }
  assert.deepEqual(trailStep(100), { label: 'Meet Teddy →', journey: 'about', distance: null });
});

import { WORLD_MOVEMENT, locomotionForSpeed } from '../lib/world/locomotion.mjs';
import { advance } from '../lib/movement/engine.mjs';
test('world arrow travel reaches an actual jog with refresh-independent distance', () => {
  const results = [];
  for (const hz of [30, 60, 120]) {
    const movement = { ...createMovement(), held: 1 };
    let clip = 'idle';
    for (let i = 0; i < hz * 3; i++) {
      advance(movement, 1 / hz, WORLD_MOVEMENT);
      clip = locomotionForSpeed(movement.velocity / 1000, clip);
    }
    assert.equal(clip, 'jog');
    assert(movement.velocity > 2200 && movement.velocity < 2400);
    assert(movement.position > 6500);
    results.push(movement.position);
  }
  assert(Math.max(...results) - Math.min(...results) < 60);
});
test('walk/jog switching has hysteresis and supports both travel directions', () => {
  for (const sign of [-1, 1]) {
    assert.equal(locomotionForSpeed(sign * 0.7, 'idle'), 'walk');
    assert.equal(locomotionForSpeed(sign * 1.65, 'walk'), 'jog');
    assert.equal(locomotionForSpeed(sign * 1.4, 'jog'), 'jog');
    assert.equal(locomotionForSpeed(sign * 1.4, 'walk'), 'walk');
    assert.equal(locomotionForSpeed(sign * 1.2, 'jog'), 'walk');
    assert.equal(locomotionForSpeed(0, 'jog'), 'idle');
  }
});
test('responsive homepage door anchors preserve portal clearance and arrival continuity', () => {
  for (const [w, h, anchor] of [
    [1920, 1080, { x: 0.786, y: 0.213, fraction: 0.208 }],
    [390, 844, { x: 0.835, y: 209 / 844, fraction: 144 / 844 }],
  ]) {
    let crossed = false;
    for (let t = 0; t <= ENTRANCE_DURATION; t += 1 / 120) {
      const v = entranceView(t, w, h, anchor);
      if (v.inside && !crossed) {
        crossed = true;
        assert(v.door > 0.999);
        assert(v.offset.every((x) => Math.abs(x) < 0.001));
      }
    }
    assert(crossed);
    const end = entranceView(ENTRANCE_DURATION, w, h, anchor),
      hub = hubView(w, h);
    end.position.forEach((value, i) => assert(Math.abs(value - hub.position[i]) < 1e-10));
    end.target.forEach((value, i) => assert(Math.abs(value - hub.target[i]) < 1e-10));
  }
});
test('the terrain is continuous at adjacent tile boundaries', () => {
  for (const x of [-144, 0, 144])
    for (let z = -100; z < 100; z += 3.1) {
      assert(Math.abs(groundHeight(x - 0.00001, z) - groundHeight(x + 0.00001, z)) < 0.0001);
    }
});
import {
  cameraRelativeAxes,
  slideAroundRocks,
  trailRocks,
  routePoint,
  projectRoute,
} from '../lib/world/navigation.mjs';
test('free movement normalizes diagonal input and follows camera facing', () => {
  for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.17)
    for (const [x, y] of [
      [1, 1],
      [-1, 1],
      [0, 0.5],
      [1, 0],
    ]) {
      const d = cameraRelativeAxes(x, y, yaw);
      assert(Math.abs(Math.hypot(d.x, d.z) - Math.min(1, Math.hypot(x, y))) < 1e-10);
    }
  assert.deepEqual(cameraRelativeAxes(0, 1, 0), { x: 0, z: 1 });
  assert(Math.abs(cameraRelativeAxes(0, 1, Math.PI).z + 1) < 1e-10);
});
test('rock collision resolves a character placed in each visible rock', () => {
  for (const rock of trailRocks.filter(r=>siteClear(r.x,r.z,rockRadius(r)))) {
    const p = slideAroundRocks(rock.x, rock.z);
    assert(Math.hypot(p.x - rock.x, p.z - rock.z) >= 0.25 + rock.scale * 0.8 - 1e-8);
  }
});
test('all three story routes project back to their physical path', () => {
  for (const mode of ['trail', 'work', 'about'])
    for (let n = 0; n < 35; n += 0.7) {
      const s = mode === 'work' ? -n : n,
        p = routePoint(s, mode);
      assert(Math.abs(projectRoute(p.x, p.z, mode, s) - s) < 0.002);
    }
});

import { printOccludes } from '../lib/world/occlusion.mjs';
test('prints only fade when they obstruct the view of the character', () => {
  const frame = { center: [0, 1, 2], normal: [0, 0, 1], width: 3, height: 2, yaw: 0 };
  assert(printOccludes({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 4 }, frame));
  assert(!printOccludes({ x: 3, y: 1, z: 0 }, { x: 3, y: 1, z: 4 }, frame));
  assert(!printOccludes({ x: 0, y: 1, z: 3 }, { x: 0, y: 1, z: 4 }, frame));
});

import {
  createSteering,
  viewAlignedIntent,
  followFacing,
  angleDifference,
  cornerSpeedScale,
} from '../lib/world/steering.mjs';
test('a held joystick keeps a straight course while the camera settles behind Teddy', () => {
  const steering = createSteering();
  let view = 0;
  for (let i = 0; i < 180; i++) {
    const intent = viewAlignedIntent(steering, 1, 0, view);
    assert(Math.abs(intent.x + 1) < 1e-10 && Math.abs(intent.z) < 1e-10);
    view = followFacing(view, Math.atan2(intent.x, intent.z), 1 / 60);
  }
  assert(Math.abs(angleDifference(-Math.PI / 2, view)) < 0.001);
  viewAlignedIntent(steering, 0, 0, view);
  const forward = viewAlignedIntent(steering, 0, 1, view);
  assert(Math.abs(angleDifference(Math.atan2(forward.x, forward.z), view)) < 1e-10);
});
test('manual looking redirects the active gesture, and camera following takes the short wrap', () => {
  const steering = createSteering();
  viewAlignedIntent(steering, 0, 1, 0);
  const intent = viewAlignedIntent(steering, 0, 1, Math.PI / 2, true);
  assert(Math.abs(intent.x - 1) < 1e-10 && Math.abs(intent.z) < 1e-10);
  const next = followFacing(Math.PI - 0.02, -Math.PI + 0.02, 1 / 60);
  assert(next > Math.PI - 0.02 && next < Math.PI + 0.02);
  for (const hz of [30, 60, 120]) {
    let yaw = 0;
    for (let i = 0; i < hz * 2; i++) yaw = followFacing(yaw, 1.2, 1 / hz);
    assert(Math.abs(yaw - 1.2) < 0.001);
  }
  assert(cornerSpeedScale(0, 0, -1) < 0.4);
  assert.equal(cornerSpeedScale(0, 0, 1), 1);
});

import * as THREE from 'three';
import { WELCOME, entranceBasis, doorYaw } from '../lib/world/entrance.mjs';
import {
  aboutPoint,
  aboutRocks,
  worldRocks,
  lookoutPoint,
  rockRadius,
} from '../lib/world/navigation.mjs';
import { clearCameraEye } from '../lib/world/camera-collision.mjs';
test('the complete welcome landmark fits the arrival camera on desktop and phone', () => {
  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
    [390, 844],
    [390, 667],
    [320, 568],
    [768, 1024],
  ]) {
    const view = hubView(w, h),
      camera = new THREE.PerspectiveCamera(view.fov, w / h, 0.1, 1000);
    camera.position.fromArray(view.position);
    camera.lookAt(new THREE.Vector3(...view.target));
    camera.updateMatrixWorld();
    const model = new THREE.Matrix4().makeRotationY(doorYaw);
    model.setPosition(
      entranceBasis.forward[0] * WELCOME.distance,
      0,
      entranceBasis.forward[2] * WELCOME.distance,
    );
    for (const x of [-WELCOME.halfWidth, WELCOME.halfWidth])
      for (const y of [WELCOME.clearance, WELCOME.top])
        for (const z of [-0.4, 0.6]) {
          const p = new THREE.Vector3(x, y, z).applyMatrix4(model).project(camera);
          assert(Math.abs(p.x) < 0.97, `${w}×${h}: sign cropped horizontally`);
          assert(Math.abs(p.y) < 0.9, `${w}×${h}: star or cabinet cropped vertically`);
        }
  }
});
test('About boulders leave a clear main corridor and optional discovery spur', () => {
  assert(aboutRocks.some(r=>r.scale>2));
  const a = aboutPoint(24),
    b = lookoutPoint();
  const check = (p) => {
    const q = slideAroundRocks(p.x, p.z);
    assert(Math.hypot(q.x - p.x, q.z - p.z) < 1e-8, 'rock blocks the walking corridor');
  };
  for (let s = 0; s <= 49; s += 0.1) check(aboutPoint(s));
  for (let i = 0; i <= 100; i++)
    check({ x: a.x + ((b.x - a.x) * i) / 100, z: a.z + ((b.z - a.z) * i) / 100 });
});
test('character collision resolves inside every new outcrop without residual overlap', () => {
  for (const r of aboutRocks) {
    const p = slideAroundRocks(r.x, r.z);
    for (const rock of worldRocks) {
      const x = rock.x + (trailRocks.includes(rock) ? Math.round((p.x - rock.x) / 144) * 144 : 0);
      assert(Math.hypot(p.x - x, p.z - rock.z) >= 0.25 + rockRadius(rock) - 1e-6);
    }
  }
});
test('the follow camera shortens before tall rocks and passes above low stones', () => {
  const rock = { x: 0, z: 0, scale: 3, yaw: 0, radius: 1 };
  const target = { x: 0, y: 1.3, z: -4 },
    eye = { x: 0, y: 1.3, z: 4 },
    clipped = clearCameraEye(eye, target, [rock]);
  assert(clipped.z < -1.3);
  assert(clipped.z > target.z);
  assert.deepEqual(clearCameraEye({ ...eye, y: 5 }, { ...target, y: 5 }, [rock]), { ...eye, y: 5 });
  assert.deepEqual(clearCameraEye({ x: 0, y: 3, z: -4 }, target, [rock]), { x: 0, y: 3, z: -4 });
  const nearBody = { x: 0, y: 1.3, z: -1.25 },
    awayEye = { x: 0, y: 2.65, z: -5 };
  assert.deepEqual(
    clearCameraEye(awayEye, nearBody, [rock]),
    awayEye,
    'standing beside a rock must not pull a clear camera into it',
  );
});
