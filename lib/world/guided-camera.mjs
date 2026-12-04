// Fit the whole physical display and Teddy in a single third-person composition.
export function guidedView(frame, body, width, height, hudTop = 0.8) {
  const normal = frame.normal,
    right = [Math.cos(frame.yaw), 0, -Math.sin(frame.yaw)];
  const dx = body.x - frame.center[0],
    dz = body.z - frame.center[2];
  const bx = dx * right[0] + dz * right[2],
    bn = dx * normal[0] + dz * normal[2];
  const left = Math.min(-frame.width / 2, bx - 0.65),
    rightEdge = Math.max(frame.width / 2, bx + 0.65);
  const bottom = Math.min(frame.center[1] - frame.height / 2, body.y),
    top = Math.max(frame.center[1] + frame.height / 2, body.y + 1.95);
  const centre = [
    frame.center[0] + (right[0] * (left + rightEdge)) / 2,
    (bottom + top) / 2,
    frame.center[2] + (right[2] * (left + rightEdge)) / 2,
  ];
  const fov = 54,
    tangent = Math.tan((fov * Math.PI) / 360),
    available = Math.max(0.42, Math.min(0.76, hudTop - 0.09) - 0.1);
  const bodyHorizontal = Math.abs(bx - (left + rightEdge) / 2) + 0.65;
  const bodyVertical = Math.max(Math.abs(body.y - centre[1]), Math.abs(body.y + 1.95 - centre[1]));
  const distance =
    Math.max(
      (rightEdge - left) / (2 * tangent * (width / height) * 0.86),
      (top - bottom) / (2 * tangent * available),
      bn + bodyHorizontal / (tangent * (width / height) * 0.86),
      bn + bodyVertical / (tangent * available),
      bn + 4.2,
    ) + 0.55;
  const eye = [
    centre[0] + normal[0] * distance,
    centre[1] + 0.35,
    centre[2] + normal[2] * distance,
  ];
  // Reserve the bottom strip for the compact transport controls.
  const target = [...centre];
  target[1] -= distance * tangent * (1 - 2 * (0.1 + available / 2));
  return { position: eye, target, fov };
}
