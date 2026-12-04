export const TANK_ENTRY_START: number;
export const ARRIVAL_SHOT_END: number;
export const TANK_ENTRY_LENGTH: number;
export function tankEntryPose(distance: number): {
  x: number;
  z: number;
  yaw: number;
  distance: number;
};
export function tankEntrySpeed(distance: number): number;
export function tankEntryCorridor(x: number, z: number): number;
