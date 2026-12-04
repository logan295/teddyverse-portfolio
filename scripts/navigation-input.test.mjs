import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as navigation from '../lib/world/navigation.mjs';
import * as engine from '../lib/movement/engine.mjs';
import * as steering from '../lib/world/steering.mjs';
import * as locomotion from '../lib/world/locomotion.mjs';
import * as about from '../lib/world/about-tour.mjs';
import * as ambient from '../lib/world/ambient-routes.mjs';
import * as tank from '../lib/world/tank-path.mjs';
import * as story from '../lib/world/story.mjs';
import * as work from '../lib/world/work-story.mjs';
// Runs the actual hook's event/RAF logic; browser pointer behavior is verified separately.
function harness() {
  const listeners = new Map(),
    frames = new Map(),
    effects = [];
  let now = 0,
    id = 0;
  const surface = {
    closest: () => false,
    setPointerCapture() {},
    hasPointerCapture: () => true,
    releasePointerCapture() {},
  };
  const win = {
      addEventListener: (k, f) => {
        if (!listeners.has(k)) listeners.set(k, new Set());
        listeners.get(k).add(f);
      },
      removeEventListener: (k, f) => listeners.get(k)?.delete(f),
    },
    doc = { hidden: false, addEventListener() {}, removeEventListener() {} };
  const modules = {
      react: { useRef: (v) => ({ current: v }), useEffect: (f) => effects.push(f) },
      '@/lib/world/tank-path.mjs': tank,
      '@/lib/world/ambient-routes.mjs': ambient,
      '@/lib/movement/engine.mjs': engine,
      '@/lib/world/steering.mjs': steering,
      '@/lib/world/about-tour.mjs': about,
      '@/lib/world/locomotion.mjs': locomotion,
      '@/lib/world/navigation.mjs': navigation,
      '@/lib/story': story,
      '@/lib/world/work-story.mjs': work,
    },
    exports = {};
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync('hooks/useWorldNavigation.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      require: (n) => {
        assert(n in modules, n);
        return modules[n];
      },
      window: win,
      document: doc,
      performance: { now: () => now },
      innerWidth: 1280,
      innerHeight: 720,
      requestAnimationFrame: (f) => {
        frames.set(++id, f);
        return id;
      },
      cancelAnimationFrame: (i) => frames.delete(i),
    },
  );
  const world = {
      current: {
        position: { x: 0, z: 0 },
        playerX: 0,
        cameraYaw: 0,
        cameraPitch: 0,
        cameraDistance: 6.4,
        navigationReset: 0,
        heading: 0,
        speed: 0,
      },
    },
    input = { current: { x: 0, y: 0 } },
    destination = { current: null };
  let interrupts = 0;
  exports.useWorldNavigation(
    world,
    input,
    'trail',
    false,
    false,
    destination,
    false,
    () => {},
    () => {
      interrupts++;
      world.current.navigationReset++;
      destination.current = null;
    },
  );
  const cleanup = effects.map((f) => f());
  const tick = (count = 1) => {
    for (let i = 0; i < count; i++) {
      now += 16;
      const f = [...frames.values()];
      frames.clear();
      f.forEach((fn) => fn(now));
    }
  };
  return {
    world,
    input,
    destination,
    tick,
    get interrupts() {
      return interrupts;
    },
    emit: (type, e) =>
      listeners.get(type)?.forEach((fn) =>
        fn({
          target: surface,
          button: 0,
          pointerId: 1,
          preventDefault() {},
          stopPropagation() {},
          stopImmediatePropagation() {},
          ...e,
        }),
      ),
    dispose: () => cleanup.forEach((f) => f?.()),
  };
}
test('keyboard takeover survives the tour reset and starts movement on the first held key', () => {
  const h = harness();
  h.emit('keydown', { code: 'KeyW' });
  h.tick(20);
  assert(h.world.current.position.z > 0.1);
  assert.equal(h.interrupts, 1);
  h.emit('keyup', { code: 'KeyW' });
  h.tick(100);
  const p = { ...h.world.current.position };
  h.tick(40);
  assert(Math.hypot(p.x - h.world.current.position.x, p.z - h.world.current.position.z) < 0.001);
  h.dispose();
});
test('a looking drag continues after its own guide-pause reset, then keeps its view while stopped', () => {
  const h = harness();
  h.emit('pointerdown', { clientX: 1000, clientY: 400 });
  h.emit('pointermove', { clientX: 990, clientY: 400 });
  h.tick();
  h.emit('pointermove', { clientX: 500, clientY: 400 });
  h.tick();
  h.emit('pointerup', {});
  assert(Math.abs(h.world.current.cameraYaw - 1.7) < 1e-6);
  const yaw = h.world.current.cameraYaw;
  h.tick(200);
  assert.equal(h.world.current.cameraYaw, yaw);
  assert.equal(h.interrupts, 1);
  h.dispose();
});
test('a fresh joystick sample survives reset while a route reset with zero input stays stopped', () => {
  const h = harness();
  h.input.current = { x: 0.8, y: 0 };
  h.world.current.navigationReset++;
  h.tick(15);
  assert(h.world.current.speed > 0.1);
  h.input.current = { x: 0, y: 0 };
  h.world.current.navigationReset++;
  h.tick(3);
  assert.equal(h.world.current.speed, 0);
  h.dispose();
});

test('guided looking never cancels the route or changes Teddy’s facing, and default keys cannot accidentally steer', () => {
  const h = harness();
  h.world.current.freeRoam = false;
  h.world.current.autowalk = true;
  h.world.current.tourPhase = 'playing:walking';
  h.destination.current = 10;
  const heading = h.world.current.heading;
  h.emit('pointerdown', { clientX: 800, clientY: 300 });
  h.emit('pointermove', { clientX: 500, clientY: 340 });
  h.emit('pointerup', {});
  assert.equal(h.interrupts, 0);
  assert.equal(h.destination.current, 10);
  assert.equal(h.world.current.heading, heading);
  assert(h.world.current.lookYaw > 0.8);
  assert(h.world.current.lookPitch > 0);
  h.emit('keydown', { code: 'KeyA' });
  h.tick(20);
  assert.equal(h.interrupts, 0);
  assert.equal(h.destination.current, 10);
  assert.equal(h.world.current.freeRoam, false);
  h.dispose();
});

test('free-roam forward follows the chosen view through a held turn and never recentres itself', () => {
  const h = harness();
  h.world.current.freeRoam = true;
  h.emit('keydown', { code: 'KeyW' });
  h.tick(20);
  h.emit('pointerdown', { clientX: 1000, clientY: 400 });
  h.emit('pointermove', { clientX: 540, clientY: 400 });
  h.emit('pointerup', {});
  const yaw = h.world.current.cameraYaw,
    before = { ...h.world.current.position };
  h.tick(40);
  const dx = h.world.current.position.x - before.x,
    dz = h.world.current.position.z - before.z;
  assert(dx > Math.abs(dz) * 3);
  assert.equal(h.world.current.cameraYaw, yaw);
  h.emit('keyup', { code: 'KeyW' });
  h.tick(200);
  assert.equal(h.world.current.cameraYaw, yaw);
  h.dispose();
});

test('free exploration responds within 120ms and stops promptly on joystick release', () => {
  const h = harness();
  h.world.current.freeRoam = true;
  h.input.current = { x: 0, y: 1 };
  h.tick(8);
  assert(h.world.current.speed > 2.8, 'full stick should reach jogging speed promptly');
  h.input.current = { x: 0, y: 0 };
  h.tick(8);
  assert(h.world.current.speed < 0.15, 'release should stop without a long drift');
  const p = { ...h.world.current.position };
  h.tick(15);
  assert(Math.hypot(p.x - h.world.current.position.x, p.z - h.world.current.position.z) < 0.01);
  h.dispose();
});
