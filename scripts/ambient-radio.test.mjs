import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {
  tractorPose,
  wolfPose,
  airlinerPose,
  slideAroundTractor,
} from '../lib/world/ambient-routes.mjs';
import { tankCorridorDistance } from '../lib/world/tank-path.mjs';
import * as radio from '../lib/world/radio.mjs';
test('ambient ground routes reserve separate tank corridors and maintain pack spacing', () => {
  for (let t = 0; t < 300; t += 0.4) {
    const tractor = tractorPose(t);
    assert(tankCorridorDistance(tractor.x, tractor.z) > 7);
    const pack = Array.from({ length: 4 }, (_, i) => wolfPose(t, i));
    for (const p of pack) {
      assert(tankCorridorDistance(p.x, p.z) > 4.2);
      assert(Math.hypot(p.x - tractor.x, p.z - tractor.z) > 8);
    }
    for (let a = 0; a < 4; a++)
      for (let b = a + 1; b < 4; b++)
        assert(Math.hypot(pack[a].x - pack[b].x, pack[a].z - pack[b].z) > 1.25);
    for (const p of [tractor, ...pack]) assert(Object.values(p).every(Number.isFinite));
  }
});
test('tractor travels at a steady ground speed with no loop teleport and resolves visitor collisions', () => {
  for (let t = 0; t < 200; t += 0.2) {
    const p = tractorPose(t),
      q = tractorPose(t + 0.01);
    assert(Math.abs(Math.hypot(p.x - q.x, p.z - q.z) - 0.0165) < 0.0001);
    const safe = slideAroundTractor(p.x, p.z, p);
    assert(Math.hypot(safe.x - p.x, safe.z - p.z) >= 1.8 - 1e-8);
  }
});
test('the airliner stays at least 160m high with finite continuous attitudes', () => {
  for (let t = 0; t < 300; t += 0.2) {
    const p = airlinerPose(t),
      q = airlinerPose(t + 0.01);
    assert(p.y >= 161 && p.y <= 175);
    assert(Object.values(p).every(Number.isFinite));
    assert(Math.hypot(q.x - p.x, q.z - p.z) < 0.3);
  }
});
test('the radio loops all music, skips across genres, preserves mute and ducks films', () => {
  const players = [];
  class Audio {
    constructor(src) {
      this.src = src;
      this.playing = false;
      players.push(this);
    }
    play() {
      this.playing = true;
      return Promise.resolve();
    }
    pause() {
      this.playing = false;
    }
    load() {}
    removeAttribute() {}
  }
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync('lib/world/sound.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      require: () => radio,
      Audio,
      window: {},
      document: { hidden: false },
      setTimeout,
      clearTimeout,
    },
  );
  const sound = new exports.WorldSound();
  sound.ensure();
  sound.setActive(true);
  const a = players[0];
  assert(a.playing);
  const changes = [];
  sound.onStationChange = (id) => changes.push(id);
  sound.setTrack('guitar');
  assert.equal(a.src, '/world/audio/country-relaxin.mp3');
  const heard = [a.src];
  for (let i = 1; i < radio.RADIO_SONGS.length; i++) {
    a.onended();
    heard.push(a.src);
  }
  assert.equal(new Set(heard).size, radio.RADIO_SONGS.length);
  a.onended();
  assert.equal(a.src, heard[0]);
  sound.setEnabled(false);
  sound.skip();
  assert(!a.playing);
  sound.setTrack('house');
  assert.equal(a.src, '/world/audio/house.mp3');
  assert(!a.playing);
  sound.setEnabled(true);
  assert(a.playing);
  for (const file of ['house-2', 'house-3', 'house-4', 'house-5', 'reggae']) {
    a.onended();
    assert.equal(a.src, '/world/audio/' + file + '.mp3');
  }
  assert.equal(changes.at(-1), 'reggae');
  sound.setTrack('world');
  a.onended();
  assert.equal(a.src, '/world/audio/world-2.mp3');
  a.onended();
  assert.equal(a.src, '/world/audio/el-condor-pasa.mp3');
  sound.setShuffle(true);
  const shuffled = [a.src];
  for (let i = 1; i < radio.RADIO_SONGS.length; i++) {
    sound.skip();
    shuffled.push(a.src);
  }
  assert.equal(new Set(shuffled).size, radio.RADIO_SONGS.length);
  sound.setDucked(true);
  assert(a.volume < 0.05);
  sound.setDucked(false);
  assert.equal(a.volume, 0.32);
  assert.equal(players.length, 1);
  sound.dispose();
  assert(!a.playing);
});

test('supplied browser assets retain correct real-world bounds and the wolf walk rig', async () => {
  const { NodeIO } = await import('@gltf-transform/core'),
    { ALL_EXTENSIONS } = await import('@gltf-transform/extensions'),
    { getBounds } = await import('@gltf-transform/functions'),
    { MeshoptDecoder } = await import('meshoptimizer');
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const tractor = await io.read('public/models/tractor-supplied.glb'),
    a380 = await io.read('public/models/a380-supplied.glb'),
    wolf = await io.read('public/models/wolf-supplied.glb');
  const size = (d) => {
    const b = getBounds(d.getRoot().listScenes()[0]);
    return b.max.map((v, i) => v - b.min[i]);
  };
  const t = size(tractor),
    a = size(a380);
  assert(Math.abs(t[2] - 5.2) < 0.1);
  assert(Math.abs(a[0] - 79.8) < 0.1);
  assert(a[2] > 70 && a[2] < 80);
  assert(a[1] > 20 && a[1] < 25);
  for (const name of ['FrontWheelLeft', 'FrontWheelRight', 'RearWheelLeft', 'RearWheelRight'])
    assert(
      tractor
        .getRoot()
        .listNodes()
        .some((n) => n.getName() === name),
    );
  assert(wolf.getRoot().listSkins().length > 0);
  const walk = wolf
    .getRoot()
    .listAnimations()
    .find((a) => a.getName() === 'Walk');
  assert(walk);
  assert(walk.listChannels().length > 10);
  let changing = 0;
  for (const s of walk.listSamplers()) {
    const values = s.getOutput().getArray();
    assert(Array.from(values).every(Number.isFinite));
    if (new Set(values).size > 8) changing++;
    assert(s.getInput().getMin([])[0] >= 0);
  }
  assert(changing > 8);
  assert(
    wolf
      .getRoot()
      .listAnimations()
      .some((a) => a.getName() === 'Idle'),
  );
});

test('shuffle covers every song once per cycle and avoids repeating at the cycle boundary', () => {
  const queue = new radio.RadioPlayback('guitar', () => 0.371);
  queue.setShuffle(true);
  const first = [queue.current.id];
  for (let i = 1; i < radio.RADIO_SONGS.length; i++) first.push(queue.next().id);
  assert.equal(new Set(first).size, radio.RADIO_SONGS.length);
  const second = [];
  for (let i = 0; i < radio.RADIO_SONGS.length; i++) second.push(queue.next().id);
  assert.equal(new Set(second).size, radio.RADIO_SONGS.length);
  assert.notEqual(first.at(-1), second[0]);
  queue.setShuffle(false);
  const index = radio.RADIO_SONGS.findIndex((s) => s.id === queue.current.id);
  assert.equal(queue.next().id, radio.RADIO_SONGS[(index + 1) % radio.RADIO_SONGS.length].id);
  queue.select('reggae');
  assert.equal(queue.current.src, '/world/audio/reggae.mp3');
});
