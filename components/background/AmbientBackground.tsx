'use client';
import { useEffect, useRef, useState } from 'react';
import type { Appearance } from '@/lib/configuration/defaults';

// The desert owns its clock; gallery input and character locomotion never reach it.
export function AmbientBackground({ config, reduced }: { config: Appearance; reduced: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ config, reduced });
  const [unavailable, setUnavailable] = useState(false);
  live.current = { config, reduced };

  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('@/lib/background/skywriting.mjs')
      .then(({ createSkywriting }) => {
        if (cancelled || !canvas.current) return;
        const scene = createSkywriting(
          canvas.current,
          () => {
            const { config: current, reduced: still } = live.current;
            return {
              paused: still || current.backgroundPaused,
              reduced: still,
              speed: current.backgroundSpeed,
              direction: current.backgroundDirection,
              smokeDensity: current.backgroundIntensity,
              debug: process.env.NODE_ENV === 'development',
            };
          },
          (status) => {
            if (!cancelled && status === 'unavailable') setUnavailable(true);
          },
        );
        dispose = scene.dispose;
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div className="ambient" aria-hidden="true" style={{ opacity: config.backgroundOpacity }}>
      <canvas ref={canvas} className="desert-canvas" style={{ opacity: unavailable ? 0 : 1 }} />
    </div>
  );
}
