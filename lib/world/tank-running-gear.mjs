// Metres. The lower run moves backwards relative to the chassis, cancelling
// forward velocity at the sand. Distance, rather than elapsed time, drives it.
export const GEAR = Object.freeze({
  front: -2.29,
  rear: 2.4,
  y: 0.54,
  radius: 0.5,
  halfGauge: 1.3,
  links: 100,
  wheelRadius: 0.418,
});
export const TRACK_LENGTH = 2 * (GEAR.rear - GEAR.front) + 2 * Math.PI * GEAR.radius;
export const TRACK_PITCH = TRACK_LENGTH / GEAR.links;
export function trackLinkPose(distance) {
  let s = ((distance % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  const straight = GEAR.rear - GEAR.front,
    arc = Math.PI * GEAR.radius;
  if (s < straight) return { y: GEAR.y - GEAR.radius, z: GEAR.front + s, angle: 0 };
  s -= straight;
  if (s < arc) {
    const a = s / GEAR.radius;
    return {
      y: GEAR.y - GEAR.radius * Math.cos(a),
      z: GEAR.rear + GEAR.radius * Math.sin(a),
      angle: -a,
    };
  }
  s -= arc;
  if (s < straight) return { y: GEAR.y + GEAR.radius, z: GEAR.rear - s, angle: -Math.PI };
  const a = (s - straight) / GEAR.radius;
  return {
    y: GEAR.y + GEAR.radius * Math.cos(a),
    z: GEAR.front - GEAR.radius * Math.sin(a),
    angle: -Math.PI - a,
  };
}
export function differentialTravel(distance, yawChange) {
  // The outer belt travels farther around a bend; wrap heading before use.
  const turn = Math.atan2(Math.sin(yawChange), Math.cos(yawChange));
  return [-1, 1].map((side) => distance + side * GEAR.halfGauge * turn);
}
