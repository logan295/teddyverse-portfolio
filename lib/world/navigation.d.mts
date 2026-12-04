export function aboutPoint(s: number): { x: number; z: number; dx: number; dz: number };
export function routePoint(s: number, mode: string): ReturnType<typeof aboutPoint>;
export function projectRoute(x: number, z: number, mode: string, previous?: number): number;
export const trailRocks: { x: number; z: number; scale: number; yaw: number }[];
export function slideAroundRocks(x: number, z: number, radius?: number): { x: number; z: number };
export function cameraRelativeAxes(x: number, y: number, yaw: number): { x: number; z: number };
export type Rock = {
  x: number;
  z: number;
  scale: number;
  yaw: number;
  radius?: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  sink?: number;
  height?: number;
};
export const aboutRocks: Rock[];
export const worldRocks: Rock[];
export const LOOKOUT_DISTANCE: number;
export function lookoutPoint(): { x: number; z: number };
export function rockRadius(rock: Rock): number;

export const worldObstacles: Rock[];

export const routeRocks: Rock[];
export const fixedRocks: Rock[];
export function nearObstacles(x: number, z: number, range?: number): Rock[];
