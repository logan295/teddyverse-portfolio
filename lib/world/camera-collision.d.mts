import type { Rock } from './navigation.mjs';
export function clearCameraEye(
  eye: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  rocks?: Rock[],
): { x: number; y: number; z: number };
