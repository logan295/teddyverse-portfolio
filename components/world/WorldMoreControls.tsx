'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
export function WorldMoreControls({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  return (
    <div className="world-more-controls" ref={root}>
      <button
        ref={trigger}
        aria-label="More world controls"
        data-tooltip="More controls"
        aria-expanded={open}
        aria-controls="more-world-options"
        onClick={() => setOpen((v) => !v)}
      >
        ⋯
      </button>
      {open && (
        <div
          id="more-world-options"
          className="world-more-options"
          role="group"
          aria-label="More world controls"
          onClick={(e) => {
            if ((e.target as Element).closest('button')) {
              setOpen(false);
              trigger.current?.focus();
            }
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
