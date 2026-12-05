import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { worldQuality } from '../lib/world/device-quality.mjs';
import { TexturePool } from '../lib/world/texture-pool.mjs';

test('phone portrait, landscape and coarse tablets keep the same bounded mobile GPU profile', () => {
  for (const device of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 1366, height: 1024, coarse: true },
  ]) {
    const q = worldQuality(device);
    assert(q.mobile);
    assert(q.maxDpr <= 1.25 && q.minDpr >= 1);
    assert.equal(q.samples, 0, 'Do not allocate multisampled HDR targets on mobile');
    assert(q.shadowSize <= 1024 && q.photoBudget <= 36 * 1024 ** 2);
  }
  const desktop = worldQuality({ width: 1280, height: 720 });
  assert(!desktop.mobile);
  assert.equal(desktop.shadowSize, 2048);
});

test('mobile PBR maps preserve proportions and reduce decoded terrain memory by at least 60%', async () => {
  const detail = JSON.parse(await fs.readFile('lib/world/material-detail.json', 'utf8'));
  const urls = [
    ...new Set(
      Object.values(detail).flatMap((rows) => rows.flatMap((row) => Object.values(row.maps))),
    ),
  ];
  let before = 0,
    after = 0;
  for (const url of urls) {
    const source = await sharp('public' + url).metadata();
    const phone = await sharp('public' + url.replace('/detail/', '/detail-mobile/')).metadata();
    assert(phone.width <= 1024 && phone.height <= 1024);
    assert(Math.abs(phone.width / phone.height - source.width / source.height) < 0.01);
    before += source.width * source.height;
    after += phone.width * phone.height;
  }
  assert(after < before * 0.4, `${after}/${before} decoded pixels`);
  for (const sky of ['rogland-desert-v2', 'rogland-sunset-rich-v3', 'rogland-clear-night-v3']) {
    const m = await sharp('public/world/' + sky + '-mobile.webp').metadata();
    assert.equal(m.width, 2048);
    assert.equal(m.height, 1024);
  }
});

test('lowering the photo cache budget evicts unused textures while preserving the active photo', async () => {
  const disposed = [];
  const cache = new TexturePool(
    async (url) => ({
      value: { dispose: () => disposed.push(url) },
      bytes: 100,
    }),
    { budget: 500 },
  );
  const current = cache.acquire('active'),
    old = cache.acquire('old');
  await Promise.all([current.promise, old.promise]);
  old.release();
  cache.setBudget(100);
  assert.equal(cache.peek('old'), null);
  assert(cache.peek('active'));
  assert.deepEqual(disposed, ['old']);
  current.release();
});
