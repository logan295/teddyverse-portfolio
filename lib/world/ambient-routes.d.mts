export type AmbientPose = {
  x: number;
  z: number;
  yaw: number;
  dx: number;
  dz: number;
  distance: number;
};
export const TRACTOR_SPEED: number;
export const WOLF_COUNT: number;
export function tractorPose(time: number): AmbientPose;
export function wolfPose(time: number, index: number): AmbientPose;
export function airlinerPose(time: number): {
  x: number;
  y: number;
  z: number;
  yaw: number;
  bank: number;
  pitch: number;
};
export function tractorCorridorDistance(x: number, z: number): number;
export function wolfCorridorDistance(x: number, z: number): number;
export function slideAroundTractor(
  x: number,
  z: number,
  p?: { x: number; z: number; yaw: number },
  radius?: number,
): { x: number; z: number };
