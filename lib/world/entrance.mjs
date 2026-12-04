import { trailPoint } from './terrain.mjs';
export const ENTRANCE_DURATION = 2.4;
export const DOOR = Object.freeze({ width: 1.5, height: 2.7, frame: 0.095, offset: 10 });
export const WELCOME = Object.freeze({
  distance: 6.8,
  halfWidth: 3.65,
  top: 8.95,
  clearance: 3.3,
  lift: 1.4,
  supportSpan: 2.75,
});
const h = trailPoint(0);
export const entranceBasis = Object.freeze({ right: [h.dx, 0, h.dz], forward: [-h.dz, 0, h.dx] });
export const doorPosition = entranceBasis.forward.map((v) => -v * DOOR.offset);
export const doorYaw = Math.atan2(-entranceBasis.forward[0], -entranceBasis.forward[2]);
const clamp = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => {
  const t = clamp(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a, b, t) => a + (b - a) * t;
export function entranceState(seconds) {
  const time = Math.max(0, seconds);
  return {
    door: ease((time - 0.06) / 1.0),
    handle: Math.sin(Math.PI * clamp(time / 0.55)) * 0.23,
    centering: ease((time - 0.12) / 0.95),
    travel: ease((time - 0.32) / (ENTRANCE_DURATION - 0.32)),
    complete: time >= ENTRANCE_DURATION,
  };
}
export function hubView(width, height) {
  const mobile = width < 700,
    n = entranceBasis.forward;
  const distance = mobile ? 9 : 7.8,
    side = 0,
    r = entranceBasis.right;
  return {
    position: [-n[0] * distance + r[0] * side, mobile ? 3.8 : 3.5, -n[2] * distance + r[2] * side],
    target: [n[0] * 3.5, mobile ? 3.5 : 3.1, n[2] * 3.5],
    fov: mobile ? 58 : 54,
  };
}
export function entranceView(seconds, width, height, anchor) {
  const state = entranceState(seconds),
    mobile = width < 700,
    n = entranceBasis.forward;
  const fov = 40;
  const fraction = anchor?.fraction ?? (mobile ? 144 / height : (width * 0.1171875) / height);
  const verticalCentre = anchor?.y ?? (mobile ? 209 / height : (width * 0.11979167) / height);
  const horizontalCentre = anchor?.x ?? (mobile ? 0.835 : 0.7864583);
  const distance = (DOOR.height + DOOR.frame) / (2 * Math.tan((fov * Math.PI) / 360) * fraction);
  const end = hubView(width, height);
  const start = [doorPosition[0] - n[0] * distance, 1.37, doorPosition[2] - n[2] * distance];
  const hubDistance = -(end.position[0] * n[0] + end.position[2] * n[2]);
  const crossing = distance / (distance + DOOR.offset - hubDistance);
  const travel = state.travel,
    settle = ease((travel - crossing) / (1 - crossing));
  const r = entranceBasis.right,
    lateral = end.position[0] * r[0] + end.position[2] * r[2];
  const endAxis = end.position.map((v, i) => v - r[i] * lateral);
  const position = start.map((v, i) => mix(v, endAxis[i], i === 1 ? settle : travel));
  position[0] += r[0] * (lateral * settle + 0.65 * (1 - state.centering));
  position[2] += r[2] * (lateral * settle + 0.65 * (1 - state.centering));
  const centre = [doorPosition[0], 1.37, doorPosition[2]];
  const target = centre.map((v, i) => mix(v, end.target[i], settle));
  const signedDepth =
    (position[0] - doorPosition[0]) * n[0] + (position[2] - doorPosition[2]) * n[2];
  return {
    ...state,
    position,
    target,
    fov: mix(fov, end.fov, travel),
    offset: [
      (0.5 - horizontalCentre) * width * (1 - state.centering),
      (0.5 - verticalCentre) * height * (1 - state.centering),
    ],
    inside: signedDepth > -0.1,
  };
}
