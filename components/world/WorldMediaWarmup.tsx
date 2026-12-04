'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { primeTexture } from '@/hooks/useWorldTexture';
import { nearestPhotoStop, photoTrailOrder } from '@/lib/story';
import media from '@/lib/world/gallery-media.json';
import type { WorldProps } from './types';
/** Warm only the photographs next to the visitor; no guided-tour runtime. */
export function WorldMediaWarmup({ world, mode }: Pick<WorldProps, 'world' | 'mode'>) {
  const { gl } = useThree(),
    last = useRef(-1);
  useFrame(() => {
    if (mode === 'portfolio' || mode === 'entering') return;
    const index = nearestPhotoStop(world.current.position.x);
    if (index === last.current) return;
    last.current = index;
    for (const i of photoTrailOrder.slice(Math.max(0, index - 1), index + 2))
      primeTexture(media[i].preview, gl).catch(() => {});
  });
  return null;
}
