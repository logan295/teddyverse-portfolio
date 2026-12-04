// Every work has a stable, individually proportioned frame. Gold dominates the
// salon; quieter walnut, lacquer and brushed-metal pieces give it breathing room.
export function hashFrame(key) {
  let n = 2166136261;
  for (const c of key) {
    n ^= c.charCodeAt(0);
    n = Math.imul(n, 16777619);
  }
  return n >>> 0;
}
export function frameStyle(key) {
  const n = hashFrame(key),
    r = ((n >>> 8) % 1000) / 1000;
  const families = ['gilded', 'oval', 'arch', 'scallop', 'walnut', 'octagon', 'modern', 'gilded'];
  const shape = families[n % families.length];
  return {
    id: key,
    shape,
    antique: !['modern', 'walnut'].includes(shape),
    border: 0.1 + r * 0.14,
    depth: 0.13 + ((n >>> 18) % 9) * 0.008,
    mat: ['#d9ccb3', '#e4ddcd', '#24272a', '#d2c7b7'][n % 4],
    metal:
      shape === 'modern'
        ? '#a5a8a2'
        : shape === 'walnut'
          ? '#513427'
          : ['#ae7530', '#c99a4f', '#9d6b2f', '#b98a3e'][(n >>> 4) % 4],
    lip: shape === 'modern' ? '#2b3234' : '#e1b763',
    accent: ['#ce8c50', '#8270bd', '#5d9caa', '#bb795d'][(n >>> 6) % 4],
    ornaments: !['modern', 'walnut', 'octagon'].includes(shape),
    size: 0.78 + r * 0.35,
    variant: r,
  };
}
export function frameBounds(w, h, key) {
  const s = frameStyle(key);
  return { width: w + s.border * 2 + 0.18, height: h + s.border * 2 + 0.18, offsetY: 0 };
}
