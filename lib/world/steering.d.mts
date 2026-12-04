export function angleDifference(target: number, current: number): number;
export type Steering = { active: boolean; basisYaw: number };
export function createSteering(): Steering;
export function viewAlignedIntent(
  steering: Steering,
  x: number,
  y: number,
  viewYaw: number,
  manualLook?: boolean,
): { x: number; z: number };
export function followFacing(viewYaw: number, heading: number, dt: number): number;
export function cornerSpeedScale(currentHeading: number, x: number, z: number): number;
export function shouldFollowCamera(now:number,lastMove:number,manual:boolean,dragging:boolean,lookUntil:number):boolean;
