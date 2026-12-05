'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { worldQuality } from '@/lib/world/device-quality.mjs';
export const WorldQualityContext = createContext(worldQuality());
export const useWorldQuality = () => useContext(WorldQualityContext);
export function useDeviceQuality() {
  const read = () =>
    worldQuality({
      width: innerWidth,
      height: innerHeight,
      coarse: matchMedia('(pointer: coarse)').matches,
    });
  const [quality, setQuality] = useState(read);
  useEffect(() => {
    const coarse = matchMedia('(pointer: coarse)');
    const update = () =>
      setQuality((current) => {
        const next = read();
        return next.mobile === current.mobile ? current : next;
      });
    window.addEventListener('resize', update);
    coarse.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      coarse.removeEventListener('change', update);
    };
  }, []);
  return quality;
}
