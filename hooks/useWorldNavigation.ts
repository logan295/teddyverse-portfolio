'use client';
import { slideAroundTractor } from '@/lib/world/ambient-routes.mjs';
import { slideAroundTank } from '@/lib/world/tank-path.mjs';
import { useEffect, useRef, type RefObject } from 'react';
import { advance, createMovement } from '@/lib/movement/engine.mjs';
import { followFacing, cornerSpeedScale, shouldFollowCamera } from '@/lib/world/steering.mjs';
import { aboutTravelSpeed } from '@/lib/world/about-tour.mjs';
import { WORLD_MOVEMENT } from '@/lib/world/locomotion.mjs';
import {
  cameraRelativeAxes,
  projectRoute,
  routePoint,
  slideAroundRocks,
} from '@/lib/world/navigation.mjs';
import { GALLERY_END } from '@/lib/story';
import { WORK_END } from '@/lib/world/work-story.mjs';
import type { Journey, WorldState, WorldDestination } from '@/components/world/types';
export function useWorldNavigation(
  world: RefObject<WorldState>,
  input: RefObject<{ x: number; y: number }>,
  mode: Journey,
  paused: boolean,
  reduced: boolean,
  destination: RefObject<WorldDestination | null>,
  gesture = false,
  onCancelGesture?: () => void,
  onManual?: () => void,
) {
  const movement = useRef(createMovement()),
    live = useRef({
      mode,
      paused,
      reduced,
      gesture,
      onCancelGesture,
      onManual,
    });
  live.current = { mode, paused, reduced, gesture, onCancelGesture, onManual };
  useEffect(() => {
    const x = createMovement(),
      z = createMovement(),
      keys = new Set<string>();
    let last = performance.now(),
      raf = 0,
      resetVersion = world.current.navigationReset,
      manualLookUntil = 0,
      lastMove = -Infinity,
      dragged = 0;
    let drag: {
      id: number;
      x: number;
      y: number;
      element: Element;
      inspect: boolean;
      cancelled?: boolean;
      type?: string;
    } | null = null;
    const touches = new Map<number, { x: number; y: number; element: Element }>();
    let pinch: { distance: number; x: number; y: number } | null = null;
    const touchPair = () => {
      const [a, b] = [...touches.values()];
      return a && b
        ? {
            distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
          }
        : null;
    };
    const release = (element: Element, id: number) => {
      try {
        if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
      } catch {}
    };
    const movementKeys = [
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
    ];
    const blocked = (e: Event) =>
      !!(e.target as Element)?.closest?.('input,select,textarea,dialog,[role=dialog]');
    const down = (e: KeyboardEvent) => {
      if (
        live.current.paused ||
        blocked(e) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        world.current.freeRoam === false
      )
        return;
      if ([...movementKeys, 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault();
        if (!keys.has(e.code) && !e.code.startsWith('Shift')) {
          live.current.onManual?.();
          resetVersion = world.current.navigationReset;
          live.current.onCancelGesture?.();
          destination.current = null;
        }
        keys.add(e.code);
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const endDrag = () => {
      const old = drag,
        held = [...touches.entries()];
      drag = null;
      touches.clear();
      pinch = null;
      world.current.lookDragging = false;
      for (const [id, point] of held) release(point.element, id);
      if (old && !held.some(([id]) => id === old.id)) release(old.element, old.id);
    };
    const reset = (clearGoal = false) => {
      keys.clear();
      input.current = { x: 0, y: 0 };
      endDrag();
      x.velocity = z.velocity = x.target = z.target = 0;
      world.current.speed = 0;
      if (clearGoal) destination.current = null;
    };
    const blur = () => reset(true),
      hidden = () => {
        if (document.hidden) reset(true);
      };
    const pointerDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (
        live.current.paused ||
        e.button !== 0 ||
        target.closest('[data-controls],button,a,dialog') ||
        !target.closest('.world-canvas')
      )
        return;
      const touch = e.pointerType === 'touch';
      if (touch) {
        if (touches.size >= 2) return;
        touches.set(e.pointerId, {
          x: e.clientX,
          y: e.clientY,
          element: target,
        });
        if (touches.size === 2) {
          pinch = touchPair();
          dragged = 100; // A two-finger gesture must never activate an artwork tap.
          e.preventDefault();
          try {
            target.setPointerCapture(e.pointerId);
          } catch {}
          return;
        }
      } else if (drag) return;
      const inspect = world.current.presentation?.kind === 'inspect';
      dragged = 0;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        element: target,
        inspect,
        type: e.pointerType,
      };
      try {
        target.setPointerCapture(e.pointerId);
      } catch {}
    };
    const pointerMove = (e: PointerEvent) => {
      const touch = touches.get(e.pointerId);
      if (touch) {
        touch.x = e.clientX;
        touch.y = e.clientY;
        if (touches.size === 2) {
          e.preventDefault();
          const pair = touchPair()!;
          if (pinch) {
            const ratio = pair.distance / pinch.distance;
            const state = world.current;
            if (state.presentation?.kind === 'inspect') {
              const p = state.presentation;
              p.zoom = Math.max(1, Math.min(3.5, p.zoom * ratio));
              p.panX = Math.max(
                -p.frame.width * 0.42,
                Math.min(
                  p.frame.width * 0.42,
                  p.panX - ((((pair.x - pinch.x) / innerWidth) * p.frame.width) / p.zoom) * 1.8,
                ),
              );
              p.panY = Math.max(
                -p.frame.height * 0.42,
                Math.min(
                  p.frame.height * 0.42,
                  p.panY + ((((pair.y - pinch.y) / innerHeight) * p.frame.height) / p.zoom) * 1.8,
                ),
              );
            } else {
              if (live.current.mode === 'landing' && !drag?.cancelled) {
                live.current.onManual?.();
                resetVersion = state.navigationReset;
                if (drag) drag.cancelled = true;
              }
              state.cameraDistance = Math.max(4.2, Math.min(9, state.cameraDistance / ratio));
            }
          }
          pinch = pair;
          return;
        }
      }
      if (!drag || drag.id !== e.pointerId) return;
      if (e.pointerType === 'touch') e.preventDefault();
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      dragged += Math.abs(dx) + Math.abs(dy);
      const guided = world.current.freeRoam === false;
      if (
        !guided &&
        (live.current.mode === 'landing' || world.current.freeRoam !== true) &&
        !drag.inspect &&
        dragged > 6 &&
        !drag.cancelled
      ) {
        drag.cancelled = true;
        live.current.onManual?.();
        resetVersion = world.current.navigationReset;
        x.velocity = z.velocity = x.target = z.target = 0;
        destination.current = null;
      }
      if (drag.inspect && world.current.presentation) {
        const p = world.current.presentation;
        p.panX = Math.max(
          -p.frame.width * 0.42,
          Math.min(
            p.frame.width * 0.42,
            p.panX - (((dx / innerWidth) * p.frame.width) / p.zoom) * 1.8,
          ),
        );
        p.panY = Math.max(
          -p.frame.height * 0.42,
          Math.min(
            p.frame.height * 0.42,
            p.panY + (((dy / innerHeight) * p.frame.height) / p.zoom) * 1.8,
          ),
        );
      } else if (guided) {
        world.current.lookDragging = true;
        world.current.lookUntil = performance.now() + 2600;
        world.current.lookYaw = Math.max(
          -2.2,
          Math.min(2.2, (world.current.lookYaw || 0) - dx * 0.0034),
        );
        world.current.lookPitch = Math.max(
          -0.55,
          Math.min(0.65, (world.current.lookPitch || 0) + dy * 0.0034),
        );
      } else {
        manualLookUntil = performance.now() + 1400;
        const sensitivity =
          drag.type === 'touch'
            ? Math.PI / Math.max(320, Math.min(innerWidth, innerHeight))
            : 0.0034;
        world.current.cameraYaw -= dx * sensitivity;
        world.current.cameraPitch = Math.max(
          -0.2,
          Math.min(0.75, world.current.cameraPitch + dy * (drag.type === 'touch' ? 0.005 : 0.0034)),
        );
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const pointerUp = (e: PointerEvent) => {
      const point = touches.get(e.pointerId);
      if (point) {
        if (drag?.id === e.pointerId) drag = null;
        touches.delete(e.pointerId);
        release(point.element, e.pointerId);
        pinch = null;
        const [remaining] = touches.entries();
        if (remaining) {
          const [id, p] = remaining;
          drag = {
            id,
            x: p.x,
            y: p.y,
            element: p.element,
            inspect: world.current.presentation?.kind === 'inspect',
            type: 'touch',
            cancelled: drag?.cancelled,
          };
          return;
        }
      }
      if (drag?.id === e.pointerId || (point && touches.size === 0)) endDrag();
    };
    const cancelPointer = (e: PointerEvent) => {
      if (touches.has(e.pointerId) || drag?.id === e.pointerId) endDrag();
    };
    const click = (e: MouseEvent) => {
      if (dragged > 7 && !(e.target as Element).closest('[data-controls],button,a,dialog')) {
        e.preventDefault();
        e.stopPropagation();
        dragged = 0;
      }
    };
    const wheel = (e: WheelEvent) => {
      if (
        live.current.paused ||
        e.ctrlKey ||
        (e.target as Element).closest('[data-controls],dialog')
      )
        return;
      e.preventDefault();
      const delta = Math.max(
        -160,
        Math.min(160, e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)),
      );
      if (world.current.presentation?.kind === 'inspect') {
        const p = world.current.presentation;
        p.zoom = Math.max(1, Math.min(3.5, p.zoom * Math.exp(-delta * 0.002)));
      } else
        world.current.cameraDistance = Math.max(
          4.2,
          Math.min(9, world.current.cameraDistance + delta * 0.003),
        );
    };
    const frame = (now: number) => {
      const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000));
      last = now;
      const state = world.current,
        l = live.current;
      if (
        state.freeRoam === false &&
        !state.lookDragging &&
        now > (state.lookUntil || 0) &&
        state.tourPhase?.startsWith('playing')
      ) {
        state.lookYaw = (state.lookYaw || 0) * Math.exp(-dt * 1.8);
        state.lookPitch = (state.lookPitch || 0) * Math.exp(-dt * 1.8);
      }
      if (resetVersion !== state.navigationReset) {
        resetVersion = state.navigationReset;
        const held = { ...input.current };
        reset();
        if (Math.hypot(held.x, held.y) > 0) input.current = held;
        manualLookUntil = 0;
      }
      if (
        l.paused ||
        (state.rejoiningUntil ?? 0) > now ||
        document.hidden ||
        (l.gesture && keys.size === 0 && Math.hypot(input.current.x, input.current.y) < 0.01)
      ) {
        x.velocity = z.velocity = x.target = z.target = 0;
        state.speed = 0;
        if (l.paused) keys.clear();
      } else {
        const ix =
            input.current.x +
            (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
          iy =
            input.current.y +
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0),
          manual = Math.hypot(ix, iy) > 0.015;
        if (keys.has('KeyQ') || keys.has('KeyE')) manualLookUntil = now + 1400;
        state.cameraYaw += ((keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0)) * dt * 1.7;
        let axes = cameraRelativeAxes(ix, iy, state.cameraYaw),
          speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.5 : 3.2;
        if (manual) {
          destination.current = null;
          lastMove = now;
        } else if (destination.current !== null && !state.presentation) {
          const requested = destination.current,
            point =
              typeof requested === 'number'
                ? routePoint(requested, l.mode)
                : (requested.via ?? requested),
            dx = point.x - state.position.x,
            dz = point.z - state.position.z,
            d = Math.hypot(dx, dz);
          if (d < 0.12 || l.reduced) {
            if (l.reduced) state.position = { x: point.x, z: point.z };
            destination.current =
              typeof requested !== 'number' && requested.via !== undefined
                ? { x: requested.x, z: requested.z }
                : null;
            axes = { x: 0, z: 0 };
          } else {
            if (typeof requested === 'number') {
              const projected = projectRoute(
                  state.position.x,
                  state.position.z,
                  l.mode,
                  state.playerX,
                ),
                lookahead =
                  projected +
                  Math.sign(requested - projected) * Math.min(2.0, Math.abs(requested - projected)),
                aim = routePoint(lookahead, l.mode),
                ax = aim.x - state.position.x,
                az = aim.z - state.position.z,
                ad = Math.hypot(ax, az);
              axes = ad > 0.001 ? { x: ax / ad, z: az / ad } : { x: dx / d, z: dz / d };
            } else axes = { x: dx / d, z: dz / d };
            speed =
              l.mode === 'about' && state.autowalk
                ? aboutTravelSpeed(d)
                : Math.min(state.autowalk ? 1.45 : 3.25, d * 2.6);
          }
        }
        if (state.presentation && !manual) axes = { x: 0, z: 0 };
        if (state.autowalk) speed *= state.guideRate || 1;
        if (!manual) speed *= cornerSpeedScale(state.heading, axes.x, axes.z);
        x.target = axes.x * speed * 1000;
        z.target = axes.z * speed * 1000;
        advance(
          x,
          dt,
          {
            ...WORLD_MOVEMENT,
            acceleration: manual ? 22 : 9,
            deceleration: 28,
            momentum: 0,
          },
          l.reduced,
        );
        advance(
          z,
          dt,
          {
            ...WORLD_MOVEMENT,
            acceleration: manual ? 22 : 9,
            deceleration: 28,
            momentum: 0,
          },
          l.reduced,
        );
        const previous = { ...state.position },
          tankSafe = slideAroundTank(
            ...(() => {
              const p = slideAroundRocks(
                previous.x + (x.velocity * dt) / 1000,
                previous.z + (z.velocity * dt) / 1000,
              );
              return [p.x, p.z, state.backgroundTank] as const;
            })(),
          );
        const next = slideAroundTractor(tankSafe.x, tankSafe.z, state.backgroundTractor);
        state.position = {
          x: Math.max(-WORK_END - 30, Math.min(GALLERY_END + 20, next.x)),
          z: Math.max(-90, Math.min(90, next.z)),
        };
        const dx = state.position.x - previous.x,
          dz = state.position.z - previous.z;
        state.speed = Math.hypot(dx, dz) / dt;
        if (state.speed > 0.08) state.heading = Math.atan2(dx, dz);
        if (
          !state.presentation &&
          state.freeRoam !== true &&
          state.speed > 0.08 &&
          shouldFollowCamera(now, lastMove, manual, !!drag, manualLookUntil)
        )
          state.cameraYaw = l.reduced
            ? state.heading
            : followFacing(state.cameraYaw, state.heading, dt);
        state.playerX = projectRoute(state.position.x, state.position.z, l.mode, state.playerX);
        movement.current.position = state.playerX * 1000;
        movement.current.velocity = state.speed * 1000;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pointerdown', pointerDown);
    window.addEventListener('pointermove', pointerMove, { passive: false });
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', cancelPointer);
    window.addEventListener('orientationchange', blur);
    window.addEventListener('lostpointercapture', pointerUp);
    window.addEventListener('click', click, true);
    window.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      reset();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pointerdown', pointerDown);
      window.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', pointerUp);
      window.removeEventListener('pointercancel', cancelPointer);
      window.removeEventListener('orientationchange', blur);
      window.removeEventListener('lostpointercapture', pointerUp);
      window.removeEventListener('click', click, true);
      window.removeEventListener('wheel', wheel);
    };
  }, [world, input, destination]);
  return movement;
}
