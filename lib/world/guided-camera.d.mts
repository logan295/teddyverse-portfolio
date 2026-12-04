import type { Frame } from './layout.mjs';
export function guidedView(
  frame: Frame,
  body: { x: number; y: number; z: number },
  width: number,
  height: number,
  hudTop?: number,
): { position: number[]; target: number[]; fov: number };
