import { entranceBasis, hubView, ease } from './entrance.mjs';
import { flightPose } from './flight.mjs';
import { ARRIVAL_SHOT_END } from './tank-entry.mjs';
const mix = (a, b, t) => a + (b - a) * t;
export function arrivalView(time, width, height) {
  const base = hubView(width, height);
  if (time >= ARRIVAL_SHOT_END) return base;
  const n = entranceBasis.forward,
    r = entranceBasis.right,
    plane = flightPose(time).position;
  const p = base.position,
    forward = (plane[0] - p[0]) * n[0] + (plane[2] - p[2]) * n[2];
  const pitch = Math.min(
    (65 * Math.PI) / 180,
    Math.max((14 * Math.PI) / 180, Math.atan2(plane[1] - p[1], Math.max(1, forward))),
  );
  const lateral = Math.max(-2.5, Math.min(2.5, plane[0] * r[0] + plane[2] * r[2]));
  const skyTarget = [
    p[0] + n[0] * 12 + r[0] * lateral,
    p[1] + Math.tan(pitch) * 12,
    p[2] + n[2] * 12 + r[2] * lateral,
  ];
  const down = ease((time - 4.5) / 1.8),
    home = ease((time - 15.5) / 2.5),
    tank = down * (1 - home);
  const distance = width < 700 ? 16 : 11;
  return {
    position: base.position.map((v, i) => mix(v, i === 1 ? 3.4 : -n[i] * distance, tank)),
    target: skyTarget.map((v, i) =>
      mix(mix(v, [n[0] * 2, 1.7, n[2] * 2][i], down), base.target[i], home),
    ),
    fov: mix(base.fov, width < 700 ? 66 : 58, tank),
  };
}
