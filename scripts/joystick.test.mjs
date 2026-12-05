import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const source = readFileSync(
  new URL('../components/world/WorldJoystick.tsx', import.meta.url),
  'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;

// This deliberately small hook/element harness executes the component's actual
// handlers and effect cleanup. It does not simulate browser layout, hit testing,
// native event dispatch, React scheduling, accessibility or touch gestures.
function mount(t) {
  const hooks = [];
  let hookIndex = 0;
  let pendingEffects = [];
  const same = (a, b) =>
    a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const react = {
    useRef(value) {
      return (hooks[hookIndex++] ??= { current: value });
    },
    useState(value) {
      const i = hookIndex++;
      hooks[i] ??= { value };
      return [
        hooks[i].value,
        (next) => {
          hooks[i].value = typeof next === 'function' ? next(hooks[i].value) : next;
        },
      ];
    },
    useId() {
      const i = hookIndex++;
      return (hooks[i] ??= { value: `joystick-${i}` }).value;
    },
    useCallback(fn, deps) {
      const i = hookIndex++;
      if (!hooks[i] || !same(hooks[i].deps, deps)) hooks[i] = { fn, deps };
      return hooks[i].fn;
    },
    useEffect(fn, deps) {
      const i = hookIndex++;
      if (hooks[i] && same(hooks[i].deps, deps)) return;
      const previous = hooks[i];
      hooks[i] = { deps };
      pendingEffects.push(() => {
        previous?.cleanup?.();
        hooks[i].cleanup = fn();
      });
    },
  };
  const window = new EventTarget();
  const document = new EventTarget();
  document.hidden = false;
  const module = { exports: {} };
  const jsx = (type, props) => ({ type, props });
  vm.runInNewContext(
    compiled,
    {
      module,
      exports: module.exports,
      window,
      document,
      require: (name) =>
        name === 'react'
          ? react
          : name === 'react/jsx-runtime'
            ? { jsx, jsxs: jsx }
            : require(name),
    },
    { filename: 'WorldJoystick.cjs' },
  );

  const events = [];
  const captures = new Set();
  let button;
  let mounted = true;
  const element = {
    focus() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 88, height: 88 }),
    setPointerCapture: (id) => captures.add(id),
    hasPointerCapture: (id) => captures.has(id),
    releasePointerCapture(id) {
      captures.delete(id);
      button.props.onLostPointerCapture(pointer({ pointerId: id }));
    },
  };
  let props = { onMove: (x, y) => events.push([x, y]) };
  const render = (next = {}) => {
    props = { ...props, ...next };
    hookIndex = 0;
    const root = module.exports.WorldJoystick(props);
    button = root.props.children.find((child) => child?.type === 'button');
    button.props.ref.current = element;
    const effects = pendingEffects;
    pendingEffects = [];
    effects.forEach((effect) => effect());
  };
  const unmount = () => {
    if (!mounted) return;
    mounted = false;
    button.props.ref.current = null;
    hooks.forEach((hook) => hook.cleanup?.());
  };
  const pointer = (overrides = {}) => ({
    pointerId: 1,
    button: 0,
    isPrimary: true,
    clientX: 44,
    clientY: 44,
    currentTarget: element,
    preventDefault() {
      this.prevented = true;
    },
    stopPropagation() {
      this.stopped = true;
    },
    ...overrides,
  });
  const keyboard = (code, overrides = {}) => ({
    code,
    key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    preventDefault() {
      this.prevented = true;
    },
    stopPropagation() {
      this.stopped = true;
    },
    ...overrides,
  });
  const fire = (handler, event = {}) => button.props[handler](event);
  const key = (code, down = true, overrides = {}) => {
    const event = keyboard(code, overrides);
    fire(down ? 'onKeyDown' : 'onKeyUp', event);
    return event;
  };
  const point = (handler, overrides) => fire(handler, pointer(overrides));
  render();
  t.after(unmount);
  return {
    events,
    captures,
    render,
    unmount,
    fire,
    key,
    point,
    window,
    document,
    last: () => events.at(-1),
  };
}

const stopped = (stick) =>
  assert.equal(Math.hypot(...stick.last()), 0, 'Input must return to rest');

test('pointer input captures, respects a centre deadzone and clamps every direction radially', (t) => {
  const stick = mount(t);
  stick.point('onPointerDown', { clientX: 100 });
  assert(stick.captures.has(1));
  assert.deepEqual(stick.last(), [1, 0]);
  stick.point('onPointerMove', { clientX: 45 });
  stopped(stick);
  for (const [clientX, clientY] of [
    [200, -100],
    [-100, 200],
    [1000, 400],
    [-400, -1000],
  ]) {
    stick.point('onPointerMove', { clientX, clientY });
    const [x, y] = stick.last();
    assert(Math.hypot(x, y) <= 1 + 1e-12);
    assert.equal(Math.sign(x), Math.sign(clientX - 44));
    assert.equal(Math.sign(y), Math.sign(44 - clientY), 'Dragging up means forward');
  }
  stick.point('onPointerUp');
  stopped(stick);
  assert.equal(stick.captures.size, 0);
});

test('secondary pointers and unrelated pointer events cannot steal an active drag', (t) => {
  const stick = mount(t);
  stick.point('onPointerDown', { isPrimary: false, clientX: 100 });
  assert.equal(stick.events.length, 0);
  stick.point('onPointerDown', { clientX: 100 });
  const count = stick.events.length;
  stick.point('onPointerMove', { pointerId: 2, clientX: -100 });
  stick.point('onPointerUp', { pointerId: 2 });
  assert.equal(stick.events.length, count);
  assert(stick.captures.has(1));
  stick.point('onPointerUp');
  stopped(stick);
});

test('replacing a host callback does not reset a held drag and the next event reaches the new callback', (t) => {
  const stick = mount(t);
  stick.point('onPointerDown', { clientX: 100 });
  const oldCount = stick.events.length;
  const replacement = [];
  stick.render({ onMove: (x, y) => replacement.push([x, y]) });
  assert.equal(stick.events.length, oldCount);
  assert.equal(replacement.length, 0, 'Parent rerender must not inject a stop');
  stick.point('onPointerMove', { clientY: -100 });
  assert.deepEqual(replacement.at(-1), [0, 1]);
  assert.equal(stick.events.length, oldCount);
  stick.point('onPointerUp');
  assert.deepEqual(replacement.at(-1), [0, 0]);
});

test('keyboard input combines aliases, normalizes diagonals, cancels opposite directions and ignores repeat', (t) => {
  const stick = mount(t);
  const event = stick.key('KeyW');
  assert(
    event.prevented && event.stopped,
    'Focused input must not double-apply in window listeners',
  );
  assert.deepEqual(stick.last(), [0, 1]);
  const count = stick.events.length;
  stick.key('KeyW', true, { repeat: true });
  assert.equal(stick.events.length, count);
  stick.key('ArrowUp');
  stick.key('KeyW', false);
  assert.deepEqual(stick.last(), [0, 1], 'Another held forward key remains active');
  stick.key('ArrowUp', false);
  stopped(stick);
  stick.key('KeyA');
  stick.key('KeyD');
  stopped(stick);
  stick.key('KeyA', false);
  assert.deepEqual(stick.last(), [1, 0]);
  stick.key('KeyW');
  assert(stick.last().every((value) => value > 0));
  assert(Math.hypot(...stick.last()) <= 1 + 1e-12);
  stick.key('KeyW', false);
  stick.key('KeyD', false);
  stopped(stick);
});

test('modifier shortcuts do not start movement but modified key releases always stop held input', (t) => {
  const stick = mount(t);
  for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) {
    const before = stick.events.length;
    const shortcut = stick.key('KeyW', true, { [modifier]: true });
    assert.equal(stick.events.length, before);
    assert(!shortcut.prevented && !shortcut.stopped, 'Native shortcuts remain available');
    stick.key('KeyW');
    const release = stick.key('KeyW', false, { [modifier]: true });
    assert(release.prevented && release.stopped);
    stopped(stick);
  }
  for (const code of ['Tab', 'Escape', 'Enter']) {
    const event = stick.key(code);
    assert(!event.prevented && !event.stopped);
  }
});

test('capture loss, cancellation and focus loss clear the held pointer and keyboard state', (t) => {
  const stick = mount(t);
  for (const handler of ['onPointerCancel', 'onLostPointerCapture', 'onBlur']) {
    stick.point('onPointerDown', { clientX: 100 });
    stick.point(handler);
    stopped(stick);
    assert.equal(stick.captures.size, 0);
  }
  stick.key('KeyW');
  stick.fire('onBlur');
  stopped(stick);
  stick.key('KeyD');
  assert.deepEqual(stick.last(), [1, 0], 'Old keyboard direction must not survive blur');
});

test('window blur, hidden document, disable and unmount stop movement and remove lifecycle listeners', (t) => {
  const stick = mount(t);
  stick.point('onPointerDown', { clientX: 100 });
  stick.window.dispatchEvent(new Event('blur'));
  stopped(stick);
  stick.key('KeyW');
  stick.document.hidden = true;
  stick.document.dispatchEvent(new Event('visibilitychange'));
  stopped(stick);
  stick.document.hidden = false;
  stick.key('KeyW');
  stick.render({ disabled: true });
  stopped(stick);
  const disabledCount = stick.events.length;
  stick.key('KeyD');
  stick.point('onPointerDown', { clientX: 100 });
  assert.equal(stick.events.length, disabledCount);
  stick.render({ disabled: false });
  stick.key('KeyD');
  assert.deepEqual(stick.last(), [1, 0]);
  stick.unmount();
  stopped(stick);
  const finalCount = stick.events.length;
  stick.window.dispatchEvent(new Event('blur'));
  stick.document.hidden = true;
  stick.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(stick.events.length, finalCount, 'Unmount must remove its global listeners');
});

test('a second touch can start the movement thumb, focus changes preserve it, and release stops it', (t) => {
  const stick = mount(t);
  stick.point('onPointerDown', {
    pointerId: 22,
    pointerType: 'touch',
    isPrimary: false,
    clientY: -100,
  });
  assert(stick.captures.has(22));
  assert.deepEqual(stick.last(), [0, 1]);
  stick.fire('onBlur');
  assert.deepEqual(
    stick.last(),
    [0, 1],
    'Another thumb touching the scene must not stop this touch',
  );
  stick.point('onPointerUp', { pointerId: 1, pointerType: 'touch' });
  assert.deepEqual(stick.last(), [0, 1], 'Only the owning thumb can release the stick');
  stick.point('onPointerUp', { pointerId: 22, pointerType: 'touch' });
  stopped(stick);
});

test('orientation changes release a held touch joystick', (t) => {
  const stick = mount(t);
  stick.point('onPointerDown', { pointerType: 'touch', clientY: -100 });
  stick.window.dispatchEvent(new Event('orientationchange'));
  stopped(stick);
  assert.equal(stick.captures.size, 0);
});
