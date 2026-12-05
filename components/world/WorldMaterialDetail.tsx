'use client';
import { useTexture } from '@react-three/drei/core/Texture.js';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useWorldQuality } from './WorldQuality';
import detail from '@/lib/world/material-detail.json';
type Maps = Record<string, string>;
export function WorldMaterialDetail({
  scene,
  kind,
}: {
  scene: THREE.Group;
  kind: keyof typeof detail;
}) {
  const quality = useWorldQuality();
  const rows = useMemo(
      () =>
        detail[kind].map((row) => ({
          ...row,
          maps: Object.fromEntries(
            Object.entries(row.maps).map(([key, url]) => [
              key,
              quality.mobile ? url.replace('/detail/', '/detail-mobile/') : url,
            ]),
          ),
        })),
      [kind, quality.mobile],
    ),
    urls = useMemo(() => [...new Set(rows.flatMap((r) => Object.values(r.maps)))], [rows]);
  const textures = useTexture(urls);
  useEffect(() => {
    const materials = new Map<string, THREE.MeshStandardMaterial>();
    scene.traverse((n) => {
      if (n instanceof THREE.Mesh)
        for (const m of Array.isArray(n.material) ? n.material : [n.material])
          materials.set(m.name, m as THREE.MeshStandardMaterial);
    });
    for (const row of rows) {
      const m = materials.get(row.name);
      if (!m) continue;
      for (const [slot, url] of Object.entries(row.maps as Maps)) {
        const t = textures[urls.indexOf(url)];
        t.colorSpace = ['map', 'emissiveMap'].includes(slot)
          ? THREE.SRGBColorSpace
          : THREE.NoColorSpace;
        t.anisotropy = 8;
        t.flipY = false;
        t.needsUpdate = true;
        (m as unknown as Record<string, unknown>)[slot] = t;
      }
      m.needsUpdate = true;
    }
  }, [scene, rows, textures, urls]);
  return null;
}
