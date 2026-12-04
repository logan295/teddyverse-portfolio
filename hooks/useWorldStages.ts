'use client';
import { useEffect, useState } from 'react';
// Let the first world frame reach the screen before optional objects request,
// decode and upload their textures. Each tier yields back to input/rendering.
export function useWorldStages(ready: boolean, suspended = false) {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (!ready || suspended || stage >= 3) return;
    let cancelled = false,
      raf = 0,
      idle = 0,
      timer: ReturnType<typeof setTimeout> | undefined;
    const next = (n: number) => {
      if (cancelled) return;
      setStage(n);
      if (n < 3) schedule(n + 1);
    };
    const schedule = (n: number) => {
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          if ('requestIdleCallback' in window)
            idle = window.requestIdleCallback(() => next(n), { timeout: 1000 });
          else timer = setTimeout(() => next(n), 80);
        });
      });
    };
    schedule(stage + 1);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (idle) window.cancelIdleCallback(idle);
      if (timer) clearTimeout(timer);
    };
  }, [ready, suspended]);
  return stage;
}
