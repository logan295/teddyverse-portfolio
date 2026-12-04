import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createTour,
  advanceTour,
  nextTour,
  pauseTour,
  resumeTour,
  previousTour,
} from '../lib/world/tour.mjs';
import { TexturePool } from '../lib/world/texture-pool.mjs';
import { workTrail, workChapters, WORK_END } from '../lib/world/work-story.mjs';
import { photoTrailOrder, GALLERY_END, photoStopDistance } from '../lib/world/story.mjs';
import { galleryFrame, projectStoryFrame } from '../lib/world/layout.mjs';
import {
  routePoint,
  slideAroundRocks,
  worldRocks,
  rockRadius,
  trailRocks,
} from '../lib/world/navigation.mjs';
import { trailPoint, trailDistanceAtX } from '../lib/world/terrain.mjs';
import { shouldFollowCamera } from '../lib/world/steering.mjs';
test('continuous tours cross every scene without automatic presentations or dwell stops', () => {
  for (const [route, distances, end] of [
    ['trail', photoTrailOrder.map((_, i) => photoStopDistance(i)), GALLERY_END],
    ['work', workChapters.map((c) => c.distance), -WORK_END],
  ]) {
    let t = createTour(route, distances.length);
    const direction = route === 'work' ? -1 : 1,
      seen = new Set([0]);
    for (let d = 0; d < Math.abs(end) - 0.2; d += 0.1) {
      t = advanceTour(t, 0.016, { distance: d * direction, distances, end });
      assert.equal(t.status, 'playing');
      assert.equal(t.phase, 'walking');
      seen.add(t.index);
      assert.equal(t.presentation, undefined);
    }
    t = advanceTour(t, 0.016, { distance: end, distances, end });
    assert.equal(t.status, 'complete');
    assert.equal(seen.size, distances.length);
  }
});
test('pause and resume keep the route without creating a reading phase', () => {
  const t = createTour('trail', 101, 12),
    p = pauseTour(t);
  assert.equal(advanceTour(p, 100, { distance: 200, distances: [10, 20], end: 772 }), p);
  assert.equal(resumeTour(p).index, 12);
  assert.equal(resumeTour(p).phase, 'walking');
  assert.equal(previousTour(nextTour(t)).index, 12);
  assert.equal(nextTour(createTour('work', 4, 3)).status, 'playing');
  assert.equal(
    advanceTour(t, 1, { distance: 100, distances: [1, 20], end: 772, blocked: true }),
    t,
  );
});
test('all photographs remain in a broad field, four installations retain all nineteen project sources, and every route is clear', () => {
  assert.equal(photoTrailOrder.length, 101);
  assert.equal(new Set(photoTrailOrder).size, 101);
  assert(GALLERY_END > 700);
  for (const mode of ['work', 'trail', 'about'])
    for (
      let s = 0;
      s < (mode === 'about' ? 49 : mode === 'work' ? WORK_END : GALLERY_END);
      s += 0.25
    ) {
      const p = routePoint(mode === 'work' ? -s : s, mode),
        q = slideAroundRocks(p.x, p.z);
      assert(Math.hypot(q.x - p.x, q.z - p.z) < 1e-7, mode + ' blocked at ' + s);
    }
  for (const i of photoTrailOrder) {
    const f = galleryFrame(i);
    assert(f.width > 2 && f.height > 1.5);
    assert([...f.center, f.yaw].every(Number.isFinite));
  }
  assert.equal(new Set(workTrail.map((s) => JSON.stringify(projectStoryFrame(s.index)))).size, 4);
  assert.equal(workTrail.length, 19);
  for (const s of workTrail) {
    assert(fs.existsSync('public' + s.full));
    assert(fs.existsSync('public' + s.preview));
    assert(s.width > 0 && s.height > 0);
  }
  for (let s = -WORK_END; s < GALLERY_END; s += 1.37)
    assert(Math.abs(trailDistanceAtX(trailPoint(s).x) - s) < 1e-7);
  assert(workChapters.every((c) => c.href.startsWith('https://www.teddybanker.me/')));
});
test('all large rock centres resolve out of overlapping formations', () => {
  for (const r of worldRocks.filter((r) => r.scale > 1)) {
    const p = slideAroundRocks(r.x, r.z);
    for (const o of worldRocks) {
      const x = o.x + (trailRocks.includes(o) ? Math.round((p.x - o.x) / 144) * 144 : 0);
      assert(Math.hypot(p.x - x, p.z - o.z) >= rockRadius(o) + 0.25 - 1e-5);
    }
  }
});
test('camera remains stable during directional input and settles behind Teddy on release', () => {
  assert.equal(shouldFollowCamera(1000, 999, true, false, 0), false);
  assert.equal(shouldFollowCamera(1100, 999, false, false, 0), false);
  assert.equal(shouldFollowCamera(1300, 999, false, false, 0), true);
  assert.equal(shouldFollowCamera(1500, 999, false, true, 0), false);
  assert.equal(shouldFollowCamera(1500, 999, false, false, 2000), false);
});
test('texture pool shares in-flight requests, limits concurrency and protects images currently in use', async () => {
  let running = 0,
    max = 0,
    loads = 0,
    disposed = 0;
  const pool = new TexturePool(
    async (u) => {
      loads++;
      running++;
      max = Math.max(max, running);
      await new Promise((r) => setTimeout(r, 3));
      running--;
      return { value: { url: u, dispose: () => disposed++ }, bytes: 4 };
    },
    { budget: 8, concurrency: 2 },
  );
  const a = pool.acquire('a'),
    a2 = pool.acquire('a'),
    b = pool.acquire('b'),
    c = pool.acquire('c');
  assert.equal(await a.promise, await a2.promise);
  await Promise.all([b.promise, c.promise]);
  assert.equal(loads, 3);
  assert.equal(max, 2);
  assert.equal(pool.stats().count, 3);
  a.release();
  a.release();
  assert.equal(disposed, 0);
  a2.release();
  assert.equal(disposed, 1);
  assert(pool.ready('b'));
  b.release();
  c.release();
  const before = loads;
  const again = pool.acquire('c');
  await again.promise;
  assert.equal(loads, before);
  again.release();
});
test('failed image requests can be retried rather than permanently poisoning a story stop', async () => {
  let n = 0;
  const pool = new TexturePool(async () => {
    if (!n++) throw Error('offline');
    return { value: { ok: true }, bytes: 1 };
  });
  const bad = pool.acquire('image');
  await assert.rejects(bad.promise);
  bad.release();
  const good = pool.acquire('image');
  assert((await good.promise).ok);
  good.release();
});
