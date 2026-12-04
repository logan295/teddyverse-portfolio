import { entranceBasis, doorYaw } from './entrance.mjs';
import { groundHeight } from './terrain.mjs';
export const STREET_BLADE = { width: 2.35, height: 0.52 };
export const streetSigns = [
  { id: 'gallery', label: 'Gallery', direction: 'left', side: 2.4, distance: 5.4, y: 1.85 },
  { id: 'work', label: 'Work', direction: 'right', side: -2.4, distance: 5.4, y: 1.85 },
  { id: 'about', label: 'About Teddy', direction: 'ahead', side: -1, distance: 8.8, y: 2.65 },
].map((s) => {
  const x = entranceBasis.forward[0] * s.distance + entranceBasis.right[0] * s.side,
    z = entranceBasis.forward[2] * s.distance + entranceBasis.right[2] * s.side;
  return { ...s, x, z, ground: groundHeight(x, z), yaw: doorYaw };
});
