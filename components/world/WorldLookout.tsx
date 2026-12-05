'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useTexture } from '@react-three/drei/core/Texture.js';
import { aboutPoint, lookoutPoint, LOOKOUT_DISTANCE } from '@/lib/world/navigation.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
import { useWorldQuality } from './WorldQuality';
import { FieldPrint } from './StoryTrail';
import { timberTexture } from './TrailheadSign';

function words(lines: string[]) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f0e4c8';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '42px Andale,monospace';
  g.fillText(lines[0], 512, 78);
  g.font = '56px Andale,monospace';
  g.fillText(lines[1], 512, 174);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function WorldLookout({
  onExplore,
  onDiscovery,
}: {
  onExplore: () => void;
  onDiscovery: () => void;
}) {
  const quality = useWorldQuality();
  const p = lookoutPoint(),
    start = aboutPoint(LOOKOUT_DISTANCE),
    yaw = Math.atan2(start.x - p.x, start.z - p.z),
    wood = useMemo(timberTexture, []),
    label = useMemo(() => words(['OFF THE PATH', 'TAKE THE LONG WAY']), []),
    arrow = useMemo(() => words(['A LITTLE FURTHER', 'LOOKOUT →']), []);
  useEffect(
    () => () => {
      label.dispose();
      arrow.dispose();
    },
    [label, arrow],
  );
  const height = (x: number, z: number) =>
    groundHeight(
      p.x + Math.cos(yaw) * x + Math.sin(yaw) * z,
      p.z - Math.sin(yaw) * x + Math.cos(yaw) * z,
    );
  const maps = useTexture([
    '/world/rocky-trail-v2-color' + (quality.mobile ? '-mobile' : '') + '.webp',
    '/world/rocky-trail-v2-normal' + (quality.mobile ? '-mobile' : '') + '.webp',
  ]);
  const gravel = useMemo(
    () =>
      maps.map((source, i) => {
        const t = source.clone();
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
        if (i === 0) t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        return t;
      }),
    [maps],
  );
  useEffect(() => () => gravel.forEach((t) => t.dispose()), [gravel]);
  const strip = useMemo(() => {
    const positions: number[] = [],
      uv: number[] = [],
      indices: number[] = [],
      dx = p.x - start.x,
      dz = p.z - start.z,
      len = Math.hypot(dx, dz);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      for (const side of [-1, 1]) {
        const x = start.x + dx * t - (dz / len) * 0.62 * side,
          z = start.z + dz * t + (dx / len) * 0.62 * side;
        positions.push(x, groundHeight(x, z) + 0.009, z);
        uv.push((side + 1) / 2, t * 5);
      }
      if (i < 24) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [p.x, p.z, start.x, start.z]);
  useEffect(() => () => strip.dispose(), [strip]);
  const { scene } = useGLTF('/world/boulder-fast.glb');
  const stone = useMemo(() => {
    let m: THREE.Mesh | undefined;
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) m = o;
    });
    return m!;
  }, [scene]);
  const marker = aboutPoint(24),
    mx = marker.x + marker.dz * 1.8,
    mz = marker.z - marker.dx * 1.8,
    my = groundHeight(mx, mz),
    markerYaw = Math.atan2(aboutPoint(20).x - mx, aboutPoint(20).z - mz);
  return (
    <>
      <mesh geometry={strip} receiveShadow>
        <meshStandardMaterial
          map={gravel[0]}
          normalMap={gravel[1]}
          normalScale={new THREE.Vector2(0.2, 0.2)}
          color="#d5bf9c"
          roughness={1}
          transparent
          opacity={0.4}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
      <group
        position={[mx, my, mz]}
        rotation={[0, markerYaw, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onExplore();
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <mesh position={[0, 0.43, 0]} castShadow>
          <boxGeometry args={[0.08, 0.86, 0.08]} />
          <meshStandardMaterial map={wood} roughness={1} />
        </mesh>
        <mesh position={[0, 0.81, 0]} castShadow>
          <boxGeometry args={[1.04, 0.27, 0.055]} />
          <meshStandardMaterial map={wood} color="#69634a" roughness={1} />
        </mesh>
        <mesh position={[0, 0.81, 0.031]}>
          <planeGeometry args={[1, 0.25]} />
          <meshStandardMaterial
            map={arrow}
            emissiveMap={arrow}
            emissive="#fff3d7"
            emissiveIntensity={0.35}
            transparent
            depthWrite={false}
          />
        </mesh>
      </group>
      <group position={[p.x, 0, p.z]} rotation={[0, yaw, 0]}>
        <group
          position={[0, height(0, -3), -3]}
          onClick={(e) => {
            e.stopPropagation();
            onDiscovery();
          }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <FieldPrint
            src="/world/photography/clean/teddy-34.webp"
            width={2.2}
            height={(2.2 * 1667) / 2500}
          />
          <mesh position={[0, 0.35, 0.03]} castShadow>
            <boxGeometry args={[1.45, 0.36, 0.06]} />
            <meshStandardMaterial map={wood} color="#514d39" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.35, 0.065]}>
            <planeGeometry args={[1.4, 0.35]} />
            <meshStandardMaterial
              map={label}
              emissiveMap={label}
              emissive="#fff3dc"
              emissiveIntensity={0.3}
              transparent
              depthWrite={false}
            />
          </mesh>
        </group>
        <group position={[-1.8, height(-1.8, -1.5), -1.5]} rotation={[0, -0.2, 0]}>
          {[-0.52, 0.52].map((x) => (
            <mesh
              key={x}
              geometry={stone.geometry}
              material={stone.material}
              scale={[0.3, 0.47, 0.45]}
              position={[x, 0, 0]}
              castShadow
              receiveShadow
            />
          ))}
          <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.75, 0.13, 0.4]} />
            <meshStandardMaterial map={wood} color="#9c8a68" roughness={0.94} />
          </mesh>
        </group>
        <group position={[2.05, height(2.05, -0.5), -0.5]}>
          {[
            { s: 0.3, y: 0 },
            { s: 0.22, y: 0.22 },
            { s: 0.14, y: 0.38 },
          ].map(({ s, y }, i) => (
            <mesh
              key={i}
              geometry={stone.geometry}
              material={stone.material}
              scale={[s, s * 0.8, s]}
              position={[0, y, 0]}
              rotation={[0, i * 1.5, 0]}
              castShadow
              receiveShadow
            />
          ))}
        </group>
      </group>
    </>
  );
}
