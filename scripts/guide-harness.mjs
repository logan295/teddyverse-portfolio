import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as engine from '../lib/world/guided-tour.mjs';
import * as story from '../lib/world/guided-story.mjs';
import * as navigation from '../lib/world/navigation.mjs';
export function guideHarness(route = 'about', index = 0) {
  const states = [],
    effects = [],
    frames = new Map();
  let id = 0,
    now = 0;
  const win = new EventTarget(),
    doc = new EventTarget();
  doc.hidden = false;
  win.speechSynthesis = { cancel() {}, speak() {} };
  const react = {
    useRef: (v) => ({ current: v }),
    useState: (v) => {
      const i = states.length;
      states.push(typeof v === 'function' ? v() : v);
      return [states[i], (n) => (states[i] = typeof n === 'function' ? n(states[i]) : n)];
    },
    useEffect: (f) => effects.push(f),
  };
  const modules = {
    react,
    '@/lib/world/guided-tour.mjs': engine,
    '@/lib/world/guided-story.mjs': story,
    '@/lib/world/navigation.mjs': navigation,
  };
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync('hooks/useTrailTour.ts', 'utf8'), {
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
      requestAnimationFrame: (f) => {
        frames.set(++id, f);
        return id;
      },
      cancelAnimationFrame: (i) => frames.delete(i),
    },
  );
  const stop = story.guidedStories[route][index],
    point = stop.viewpoint || navigation.routePoint(stop.distance, route),
    world = {
      current: {
        sceneReady: true,
        shipReady: true,
        freeRoam: false,
        position: { x: point.x, z: point.z },
        playerX: stop.distance,
        speed: 0,
        navigationReset: 0,
        lookYaw: 0,
        lookPitch: 0,
      },
    },
    goal = { current: null },
    api = exports.useTrailTour(world, goal, false, false),
    cleanup = effects.map((f) => f());
  return {
    api,
    world,
    goal,
    states,
    window: win,
    document: doc,
    tick(count = 1) {
      for (let i = 0; i < count; i++) {
        now += 16;
        const fs = [...frames.values()];
        frames.clear();
        fs.forEach((f) => f(now));
      }
    },
    dispose() {
      cleanup.forEach((f) => f?.());
    },
  };
}
