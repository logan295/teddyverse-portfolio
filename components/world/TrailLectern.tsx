'use client';
import { ArtPlaque } from './ArtPlaque';
import type { ThreeElements } from '@react-three/fiber';
export function TrailLectern(
  p: ThreeElements['group'] & {
    kicker: string;
    title: string;
    body: string;
    footer?: string;
    width?: number;
    typeScale?: number;
    onInspect?: () => void;
  },
) {
  return <ArtPlaque {...p} />;
}
