'use client';
import { useEffect, useState } from 'react';
export function WorldControlHints() {
  const [hint, setHint] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);
  useEffect(() => {
    const show = (e: Event) => {
      if ((e as PointerEvent).pointerType === 'touch' || matchMedia('(pointer: coarse)').matches)
        return;
      const button = (e.target as Element)?.closest?.('button');
      if (
        !button?.closest('.world-control-dock,.guide-player,.world-radio,.world-minimal-joystick')
      )
        return;
      const text = button.getAttribute('data-tooltip') || button.getAttribute('aria-label');
      if (!text) return;
      const r = button.getBoundingClientRect();
      setHint({
        text,
        x: Math.max(80, Math.min(innerWidth - 80, r.left + r.width / 2)),
        y: r.top - 8,
      });
    };
    const hide = () => setHint(null);
    document.addEventListener('pointerover', show);
    document.addEventListener('focusin', show);
    document.addEventListener('pointerout', hide);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    return () => {
      document.removeEventListener('pointerover', show);
      document.removeEventListener('focusin', show);
      document.removeEventListener('pointerout', hide);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide);
    };
  }, []);
  return hint ? (
    <div className="world-control-hint" role="tooltip" style={{ left: hint.x, top: hint.y }}>
      {hint.text}
    </div>
  ) : null;
}
