// Is a rectangular exhibition print between the follow camera and Teddy?
export function printOccludes(camera, player, frame) {
  const dx = player.x - camera.x,
    dy = player.y - camera.y,
    dz = player.z - camera.z,
    nx = frame.normal[0],
    nz = frame.normal[2],
    denominator = dx * nx + dz * nz;
  if (Math.abs(denominator) < 1e-6) return false;
  const t = ((frame.center[0] - camera.x) * nx + (frame.center[2] - camera.z) * nz) / denominator;
  if (t <= 0 || t >= 1) return false;
  const x = camera.x + dx * t - frame.center[0],
    y = camera.y + dy * t - frame.center[1],
    z = camera.z + dz * t - frame.center[2];
  return (
    Math.abs(x * Math.cos(frame.yaw) - z * Math.sin(frame.yaw)) < frame.width / 2 + 0.16 &&
    Math.abs(y) < frame.height / 2 + 0.15
  );
}
