import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function scheduler(ready) {
  let cleanup,
    state = 0,
    serial = 0;
  const raf = new Map(),
    idle = new Map(),
    exports = {};
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync('hooks/useWorldStages.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      require: () => ({
        useState: () => [state, (v) => (state = v)],
        useEffect: (f) => {
          cleanup = f();
        },
      }),
      window: {
        requestIdleCallback: (f) => {
          idle.set(++serial, f);
          return serial;
        },
        cancelIdleCallback: (id) => idle.delete(id),
      },
      requestAnimationFrame: (f) => {
        raf.set(++serial, f);
        return serial;
      },
      cancelAnimationFrame: (id) => raf.delete(id),
      setTimeout,
      clearTimeout,
    },
  );
  exports.useWorldStages(ready);
  const tick = (map) => {
    const work = [...map.values()];
    map.clear();
    work.forEach((f) => f());
  };
  return {
    state: () => state,
    frame: () => tick(raf),
    idle: () => tick(idle),
    cancel: () => cleanup?.(),
  };
}
test('optional world tiers wait for ready, a displayed frame and idle time; cancellation prevents later mounts', () => {
  const cold = scheduler(false);
  cold.frame();
  cold.idle();
  assert.equal(cold.state(), 0);
  const s = scheduler(true);
  s.idle();
  s.frame();
  assert.equal(s.state(), 0);
  s.frame();
  assert.equal(s.state(), 0);
  s.idle();
  assert.equal(s.state(), 1);
  s.frame();
  s.frame();
  s.idle();
  assert.equal(s.state(), 2);
  s.cancel();
  s.frame();
  s.idle();
  assert.equal(s.state(), 2);
});
test('startup derivatives preserve character rig, geometry and every animation curve across split clips', async () => {
  const { NodeIO } = await import('@gltf-transform/core'),
    { ALL_EXTENSIONS } = await import('@gltf-transform/extensions'),
    { MeshoptDecoder } = await import('meshoptimizer');
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const source = await io.read('tests/fixtures/teddy-realism-v3.glb'),
    boot = await io.read('public/models/teddy-world-start.glb'),
    actions = await io.read('public/models/teddy-world-actions.glb'),
    cowboy = await io.read('public/models/teddy-cowboy-start.glb');
  const target = new Map(
    [...boot.getRoot().listAnimations(), ...actions.getRoot().listAnimations()].map((a) => [
      a.getName(),
      a,
    ]),
  );
  assert.equal(target.size, source.getRoot().listAnimations().length);
  function checkClips(original, copy) {
    for (const a of original) {
      const b = copy.get(a.getName());
      assert(b, a.getName());
      const channels = (x) =>
        new Map(
          x
            .listChannels()
            .map((c) => [c.getTargetNode().getName() + ':' + c.getTargetPath(), c.getSampler()]),
        );
      const ca = channels(a),
        cb = channels(b);
      assert.equal(ca.size, cb.size);
      for (const [key, s] of ca) {
        const t = cb.get(key);
        assert(t, key);
        assert.equal(s.getInterpolation(), t.getInterpolation());
        for (const field of ['getInput', 'getOutput']) {
          const p = s[field]().getArray(),
            q = t[field]().getArray();
          assert.equal(p.length, q.length);
          for (let i = 0; i < p.length; i++)
            assert(Math.abs(p[i] - q[i]) < 1e-7, a.getName() + ' ' + key);
        }
      }
    }
  }
  checkClips(source.getRoot().listAnimations(), target);
  checkClips(
    boot.getRoot().listAnimations(),
    new Map(
      cowboy
        .getRoot()
        .listAnimations()
        .map((a) => [a.getName(), a]),
    ),
  );
  for (const d of [boot, cowboy]) {
    assert(d.getRoot().listSkins().length > 0);
    assert(
      d
        .getRoot()
        .listNodes()
        .some((n) => n.getSkin()),
    );
  }
  assert.equal(boot.getRoot().listMeshes().length, source.getRoot().listMeshes().length);
  const paths = [
    'rogland-desert-v2-4k',
    'rogland-sunset-rich-v3-4k',
    'rogland-clear-night-v3-4k',
    'rocky-trail-v2-color',
    'rocky-trail-v2-normal',
    'rocky-trail-v2-roughness',
  ];
  assert(
    paths.reduce((n, p) => n + fs.statSync('public/world/' + p + '-fast.webp').size, 0) <
      1.2 * 1024 * 1024,
  );
});

test('wolf mixers recreate live bindings after strict-effect cleanup and can stop/restart near a visitor', async () => {
  const THREE = await import('three'),
    ambient = await import('../lib/world/ambient-routes.mjs'),
    terrain = await import('../lib/world/terrain.mjs');
  const scene = new THREE.Group(),
    joint = new THREE.Bone();
  joint.name = 'WolfJoint';
  scene.add(joint);
  const animations = ['Walk', 'Idle'].map(
    (name, i) =>
      new THREE.AnimationClip(name, 1, [
        new THREE.VectorKeyframeTrack(
          'WolfJoint.position',
          [0, 0.5, 1],
          [0, 0, 0, i ? 0.01 : 0.1, 0, 0, 0, 0, 0],
        ),
      ]),
  );
  const effects = [],
    frames = [],
    exports = {};
  const modules = {
    react: {
      useMemo: (f) => f(),
      useRef: (v) => ({ current: v }),
      useEffect: (f) => effects.push(f),
    },
    'react/jsx-runtime': { jsx: () => null, jsxs: () => null },
    three: THREE,
    '@react-three/drei/core/Gltf.js': { useGLTF: () => ({ scene, animations }) },
    '@react-three/fiber': { useFrame: (f) => frames.push(f) },
    'three/addons/utils/SkeletonUtils.js': { clone: (s) => s.clone(true) },
    '@/lib/world/ambient-routes.mjs': ambient,
    '@/lib/world/terrain.mjs': terrain,
  };
  const source =
    fs.readFileSync('components/world/WolfPack.tsx', 'utf8') + '\nexport {Wolf as TestWolf};';
  vm.runInNewContext(
    ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).outputText,
    {
      exports,
      require: (n) => {
        assert(n in modules, n);
        return modules[n];
      },
      document: { hidden: false },
    },
  );
  const world = { current: { position: { x: 0, z: 0 } } };
  exports.TestWolf({ index: 0, world, mode: 'landing', reduced: false, paused: false });
  const cleanups = effects.map((f) => f());
  cleanups.forEach((f) => f?.());
  const final = effects.map((f) => f());
  assert.doesNotThrow(() => {
    for (let i = 0; i < 4; i++) {
      world.current.position = { x: 0, z: 0 };
      frames.forEach((f) => f({}, 0.03));
      const p = ambient.wolfPose(0.12, 0);
      world.current.position = { x: p.x, z: p.z };
      frames.forEach((f) => f({}, 0.03));
    }
  });
  final.forEach((f) => f?.());
});

test('Space jumps and movement arrows never restart a walkthrough', async () => {
  const story = await import('../lib/world/story.mjs'),
    work = await import('../lib/world/work-story.mjs'),
    guided = await import('../lib/world/guided-story.mjs');
  const effects = [],
    listeners = new Map(),
    exports = {};
  let resumed = 0,
    next = 0;
  const modules = {
    react: {
      useEffect: (f) => effects.push(f),
      useState: (v) => [v, () => {}],
      useRef: (v) => ({ current: v }),
    },
    'react/jsx-runtime': {
      jsx: (type, props) => ({ type, props }),
      jsxs: (type, props) => ({ type, props }),
    },
    '@/lib/story': story,
    '@/lib/world/work-story.mjs': work,
    '@/lib/world/guided-story.mjs': guided,
  };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync('components/world/WorldHud.tsx', 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).outputText,
    {
      exports,
      require: (n) => modules[n] || {},
      window: {
        addEventListener: (name, f) => listeners.set(name, f),
        removeEventListener: () => {},
      },
      setInterval: () => 1,
      clearInterval: () => {},
    },
  );
  const world = { current: { freeRoam: true, position: { x: 0, z: 0 }, hudTop: 0.9 } },
    tour = { route: 'trail', index: 0, shot: 0, status: 'paused', phase: 'walking' };
  exports.WorldHud({
    world,
    mode: 'trail',
    tour,
    inspection: null,
    onTourResume: () => resumed++,
    onTourNext: () => next++,
  });
  effects.forEach((f) => f());
  const key = (code) =>
    listeners.get('keydown')({
      code,
      target: { closest: () => false },
      preventDefault() {},
      stopImmediatePropagation() {},
    });
  key('Space');
  key('ArrowRight');
  assert.equal(resumed, 0);
  assert.equal(next, 0);
  assert.equal(world.current.freeRoam, true);
  world.current.freeRoam = false;
  key('Space');
  assert.equal(resumed, 0);
});
