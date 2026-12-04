import { cameraRelativeAxes } from './navigation.mjs';
export const angleDifference = (target, current) =>
  Math.atan2(Math.sin(target - current), Math.cos(target - current));
export const createSteering = () => ({ active: false, basisYaw: 0 });
// Keep one held gesture on a stable course while the following camera turns.
// Releasing and pushing again takes its direction from the newly aligned view.
export function viewAlignedIntent(steering, x, y, viewYaw, manualLook = false) {
  if (Math.hypot(x, y) < 0.015) {
    steering.active = false;
    return { x: 0, z: 0 };
  }
  if (!steering.active || manualLook) {
    steering.basisYaw = viewYaw;
    steering.active = true;
  }
  return cameraRelativeAxes(x, y, steering.basisYaw);
}
export function followFacing(viewYaw, heading, dt) {
  const difference = angleDifference(heading, viewYaw),
    turn = difference * (1 - Math.exp(-4.2 * dt));
  return viewYaw + Math.max(-2.8 * dt, Math.min(2.8 * dt, turn));
}
export function cornerSpeedScale(currentHeading, x, z) {
  if (Math.hypot(x, z) < 0.01) return 1;
  const angle = Math.abs(angleDifference(Math.atan2(x, z), currentHeading));
  const t = Math.max(0, Math.min(1, (angle - 0.45) / (Math.PI - 0.45)));
  return 1 - 0.65 * t * t * (3 - 2 * t);
}

// A held stick and an automatically orbiting camera must not fight each other.
// Keep the view stable during manual travel, then settle behind Teddy on release.
export function shouldFollowCamera(now,lastMove,manual,dragging,lookUntil){return !manual&&!dragging&&now>=lookUntil&&now-lastMove>220;}
