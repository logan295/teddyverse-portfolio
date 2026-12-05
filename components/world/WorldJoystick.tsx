'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

export type WorldJoystickProps = {
  /** Normalized camera-relative intent: positive X is right; positive Y is forward. */
  onMove: (x: number, y: number) => void;
  disabled?: boolean;
  label?: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
};

const movementKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
]);
const keyCode = (event: KeyboardEvent<HTMLButtonElement>) =>
  movementKeys.has(event.code)
    ? event.code
    : /^[wasd]$/i.test(event.key)
      ? `Key${event.key.toUpperCase()}`
      : event.key;
const clamp = (x: number, y: number) => {
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
};

export function WorldJoystick({
  onMove,
  disabled = false,
  label = 'Move Teddy',
  size = 88,
  className = '',
  style,
}: WorldJoystickProps) {
  const descriptionId = useId();
  const element = useRef<HTMLButtonElement>(null);
  const callback = useRef(onMove);
  const pointer = useRef<{
    id: number;
    type: string;
    x: number;
    y: number;
    radius: number;
  } | null>(null);
  const keys = useRef(new Set<string>());
  const output = useRef({ x: 0, y: 0 });
  const [thumb, setThumb] = useState({ x: 0, y: 0 });
  const diameter = Math.max(64, Math.min(160, Number.isFinite(size) ? size : 88));
  const thumbSize = diameter * 0.34;
  const travel = (diameter - thumbSize) / 2 - 5;

  useEffect(() => {
    callback.current = onMove;
  }, [onMove]);

  const emit = useCallback((x: number, y: number, force = false) => {
    // Keep tiny device noise out of the host's movement state.
    x = Math.round(x * 10000) / 10000;
    y = Math.round(y * 10000) / 10000;
    ({ x, y } = clamp(x, y));
    if (!force && x === output.current.x && y === output.current.y) return;
    output.current = { x, y };
    callback.current(x, y);
  }, []);

  const reset = useCallback(
    (render = true) => {
      const active = pointer.current;
      pointer.current = null;
      keys.current.clear();
      if (active && element.current?.hasPointerCapture(active.id)) {
        element.current.releasePointerCapture(active.id);
      }
      if (render) setThumb({ x: 0, y: 0 });
      emit(0, 0, true);
    },
    [emit],
  );

  useEffect(() => {
    const blur = () => reset();
    const visibility = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('blur', blur);
    window.addEventListener('orientationchange', blur);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('blur', blur);
      window.removeEventListener('orientationchange', blur);
      document.removeEventListener('visibilitychange', visibility);
      reset(false);
    };
  }, [reset]);

  useEffect(() => {
    if (disabled) reset();
  }, [disabled, reset]);

  const pointerPosition = (clientX: number, clientY: number) => {
    const active = pointer.current;
    if (!active) return;
    const position = clamp(
      (clientX - active.x) / active.radius,
      (active.y - clientY) / active.radius,
    );
    setThumb(position);
    const distance = Math.hypot(position.x, position.y);
    const deadzone = 0.08;
    const amount = distance <= deadzone ? 0 : (distance - deadzone) / (1 - deadzone);
    emit(
      distance ? (position.x / distance) * amount : 0,
      distance ? (position.y / distance) * amount : 0,
    );
  };

  const pointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (
      disabled ||
      pointer.current ||
      event.button !== 0 ||
      (!event.isPrimary && event.pointerType !== 'touch')
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    // A look gesture can already own the first touch. Each thumb owns its pointer.
    if (event.pointerType !== 'touch') event.currentTarget.focus({ preventScroll: true });
    const rect = event.currentTarget.getBoundingClientRect();
    keys.current.clear();
    pointer.current = {
      id: event.pointerId,
      type: event.pointerType,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      radius: Math.max(1, Math.min(rect.width, rect.height) / 2 - thumbSize / 2 - 5),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerPosition(event.clientX, event.clientY);
  };

  const keyboardPosition = () => {
    const held = keys.current;
    const position = clamp(
      Number(held.has('ArrowRight') || held.has('KeyD')) -
        Number(held.has('ArrowLeft') || held.has('KeyA')),
      Number(held.has('ArrowUp') || held.has('KeyW')) -
        Number(held.has('ArrowDown') || held.has('KeyS')),
    );
    setThumb(position);
    emit(position.x, position.y);
  };

  const keyboard = (event: KeyboardEvent<HTMLButtonElement>, down: boolean) => {
    const code = keyCode(event);
    if (!movementKeys.has(code) || (down && (event.altKey || event.ctrlKey || event.metaKey)))
      return;
    // The world also has window-level movement listeners. Focused joystick input is exclusive.
    event.preventDefault();
    event.stopPropagation();
    if (disabled || pointer.current) return;
    if (down && keys.current.has(code)) return;
    if (down) keys.current.add(code);
    else keys.current.delete(code);
    keyboardPosition();
  };

  return (
    <div className={`world-joystick ${className}`} style={style} data-controls>
      <button
        ref={element}
        type="button"
        className="world-joystick-pad"
        aria-label={label}
        aria-describedby={descriptionId}
        disabled={disabled}
        style={{
          width: diameter,
          height: diameter,
          opacity: disabled ? 0.35 : 1,
          touchAction: disabled ? 'auto' : 'none',
        }}
        onPointerDown={pointerDown}
        onPointerMove={(event) => {
          if (pointer.current?.id !== event.pointerId) return;
          event.preventDefault();
          event.stopPropagation();
          pointerPosition(event.clientX, event.clientY);
        }}
        onPointerUp={(event) => {
          if (pointer.current?.id === event.pointerId) reset();
        }}
        onPointerCancel={(event) => {
          if (pointer.current?.id === event.pointerId) reset();
        }}
        onLostPointerCapture={(event) => {
          if (pointer.current?.id === event.pointerId) reset();
        }}
        onBlur={() => {
          // Touching the scene with the other thumb must not cancel movement.
          if (pointer.current?.type !== 'touch') reset();
        }}
        onKeyDown={(event) => keyboard(event, true)}
        onKeyUp={(event) => keyboard(event, false)}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className="world-joystick-centre" aria-hidden="true" />
        <span
          className="world-joystick-thumb"
          aria-hidden="true"
          style={{
            width: thumbSize,
            height: thumbSize,
            transform: `translate(${thumb.x * travel}px, ${-thumb.y * travel}px)`,
            transition:
              thumb.x === 0 && thumb.y === 0 ? 'transform 160ms cubic-bezier(.22,1,.36,1)' : 'none',
          }}
        />
      </button>
      <span id={descriptionId} className="world-joystick-instructions">
        Drag to walk in any direction. When focused, use arrow keys or W, A, S, D. Release to stop.
      </span>
      <style jsx>{`
        .world-joystick {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .world-joystick-pad {
          position: relative;
          display: grid;
          place-items: center;
          flex: none;
          appearance: none;
          border: 1px solid rgba(255, 255, 255, 0.48);
          border-radius: 50%;
          padding: 0;
          background: radial-gradient(circle, rgba(16, 26, 36, 0.035), rgba(16, 26, 36, 0.12));
          color: #fff;
          box-shadow:
            0 2px 18px rgba(7, 17, 28, 0.12),
            inset 0 0 0 1px rgba(7, 17, 28, 0.12);
          cursor: grab;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          -webkit-tap-highlight-color: transparent;
        }
        .world-joystick-pad:active {
          cursor: grabbing;
        }
        .world-joystick-pad:disabled {
          cursor: default;
        }
        .world-joystick-pad:focus-visible {
          outline: 2px solid #2e7dff;
          outline-offset: 5px;
        }
        .world-joystick-centre {
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.42);
        }
        .world-joystick-thumb {
          position: absolute;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.75);
          background: rgba(246, 250, 255, 0.28);
          box-shadow:
            0 2px 10px rgba(7, 17, 28, 0.18),
            inset 0 1px 0 rgba(255, 255, 255, 0.3);
          pointer-events: none;
        }
        .world-joystick-instructions {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
          border: 0;
        }
      `}</style>
    </div>
  );
}
