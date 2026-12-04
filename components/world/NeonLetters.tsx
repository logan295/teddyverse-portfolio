'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import paths from '@/lib/world/neon-paths.json';
/** Enamel and neon share the exact same glyph contours, including counters. */
export function NeonLetters({ night }: { night: boolean }) {
  const geometry = useMemo(() => {
    const tubes: THREE.BufferGeometry[] = [],
      faces: THREE.BufferGeometry[] = [];
    const add = (lines: number[][][], x: number, y: number, z: number) => {
      const path = new THREE.ShapePath();
      for (const line of lines) {
        const pts = line.map((p) => new THREE.Vector3(p[0] + x, p[1] + y, z));
        if (pts.length < 2) continue;
        path.moveTo(pts[0].x, pts[0].y);
        for (const p of pts.slice(1)) path.lineTo(p.x, p.y);
        path.currentPath?.closePath();
        const curve = new THREE.CurvePath<THREE.Vector3>();
        for (let i = 1; i < pts.length; i++) curve.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
        tubes.push(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 2), 0.012, 6, false));
      }
      const g = new THREE.ExtrudeGeometry(path.toShapes(false), {
        depth: 0.018,
        bevelEnabled: false,
        curveSegments: 10,
      });
      g.translate(0, 0, z - 0.018);
      faces.push(g);
    };
    add(paths.main, 0, 3.47, 0.37);
    paths.letters.forEach((p, i) => {
      const ys = p.flat().map((v) => v[1]),
        k = 0.38 / (Math.max(...ys) - Math.min(...ys));
      add(
        p.map((l) => l.map((v) => [v[0] * k, v[1] * k])),
        (i - 3) * 0.86,
        5.04,
        0.477,
      );
    });
    const tubesGeometry = mergeGeometries(tubes),
      faceGeometry = mergeGeometries(faces);
    [...tubes, ...faces].forEach((g) => g.dispose());
    return { tubes: tubesGeometry, faces: faceGeometry };
  }, []);
  useEffect(
    () => () => {
      geometry.tubes.dispose();
      geometry.faces.dispose();
    },
    [geometry],
  );
  return (
    <group>
      <mesh geometry={geometry.faces} castShadow>
        <meshStandardMaterial
          color="#bd402b"
          emissive="#f34520"
          emissiveIntensity={night ? 0.3 : 0}
          roughness={0.3}
          metalness={0.28}
        />
      </mesh>
      <mesh geometry={geometry.tubes} visible={night}>
        <meshStandardMaterial
          color="#ff9b69"
          emissive="#ff471b"
          emissiveIntensity={2.2}
          roughness={0.16}
        />
      </mesh>
    </group>
  );
}
