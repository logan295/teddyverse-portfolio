'use client';
import { useEffect, useRef, type RefObject } from 'react';
import {
  advance,
  createMovement,
  defaults,
  impulse,
  type MovementConfig,
} from '@/lib/movement/engine.mjs';
export function useMovement(
  config: MovementConfig,
  reduced: boolean,
  paused: boolean,
  destination?: RefObject<number | null>,
  inputDirection = 1,
) {
  const movement = useRef(createMovement()),
    live = useRef({ config, reduced, paused, inputDirection });
  live.current = { config, reduced, paused, inputDirection };
  useEffect(() => {
    let last = performance.now(),
      raf = 0,
      x = 0,
      y = 0,
      dragging = false,
      pointer = 0,
      distance = 0;
    const ignore = (e: Event) =>
      !!(e.target as Element).closest(
        'input,select,textarea,[data-controls],dialog,.editorial-header,.editorial-footer',
      );
    const wheel = (e: WheelEvent) => {
      if (ignore(e) || live.current.paused) return;
      e.preventDefault();
      if (destination) destination.current = null;
      const factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      impulse(
        movement.current,
        (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) *
          factor *
          live.current.inputDirection,
        live.current.config,
      );
    };
    const down = (e: PointerEvent) => {
      if (ignore(e) || live.current.paused) return;
      if (destination) destination.current = null;
      dragging = true;
      distance = 0;
      pointer = e.pointerId;
      x = e.clientX;
      y = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointer) return;
      distance += Math.abs(x - e.clientX) + Math.abs(y - e.clientY);
      impulse(
        movement.current,
        (x - e.clientX + (y - e.clientY) * 0.5) * 1.8 * live.current.inputDirection,
        live.current.config,
      );
      x = e.clientX;
      y = e.clientY;
    };
    const up = () => {
      dragging = false;
    };
    const click = (e: MouseEvent) => {
      if (distance > 8 && !ignore(e)) {
        e.preventDefault();
        e.stopPropagation();
        distance = 0;
      }
    };
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as Element).closest('input,select,textarea,dialog,[role=dialog]') ||
        live.current.paused
      )
        return;
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        if (destination) destination.current = null;
        movement.current.held =
          (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1) * live.current.inputDirection;
      }
    };
    const release = () => {
      movement.current.held = 0;
    };
    const frame = (t: number) => {
      const v = live.current;
      if (v.paused) {
        movement.current.target = 0;
        movement.current.held = 0;
      }
      if (!v.paused && destination && destination.current !== null) {
        const distance = destination.current - movement.current.position;
        movement.current.target =
          Math.sign(distance) * Math.min(v.config.maxSpeed * 0.65, Math.abs(distance) * 3);
        if (Math.abs(distance) < 12) {
          movement.current.target = 0;
          destination.current = null;
        }
      }
      advance(movement.current, (t - last) / 1000, v.config, v.reduced);
      last = t;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener('click', click, true);
    window.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', release);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('click', click, true);
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', release);
    };
  }, []);
  return movement;
}
