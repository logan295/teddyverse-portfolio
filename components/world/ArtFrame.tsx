'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createFrameGeometries } from '@/lib/world/frame-geometry.mjs';
import { frameBounds, frameStyle } from '@/lib/world/frame-style.mjs';
export function ArtFrame({
  width: w,
  height: h,
  identity,
  night = false,
  detailed = true,
  loaded = true,
}: {
  width: number;
  height: number;
  identity: string;
  night?: boolean;
  detailed?: boolean;
  loaded?: boolean;
}) {
  const style = useMemo(() => frameStyle(identity), [identity]),
    bounds = useMemo(() => frameBounds(w, h, identity), [w, h, identity]);
  const geometries = useMemo(() => createFrameGeometries(w, h, identity), [w, h, identity]);
  useEffect(
    () => () => {
      geometries.body.dispose();
      geometries.lip.dispose();
      geometries.back.dispose();
      geometries.decoration?.dispose();
    },
    [geometries],
  );
  return (
    <group>
      <mesh geometry={geometries.body} castShadow={detailed} receiveShadow>
        <meshPhysicalMaterial
          color={style.metal}
          metalness={style.antique ? 0.78 : 0.5}
          roughness={style.antique ? 0.32 : 0.25}
          clearcoat={0.24}
          emissive={style.metal}
          emissiveIntensity={night ? 0.06 : 0}
        />
      </mesh>
      <mesh geometry={geometries.lip} castShadow={detailed}>
        <meshStandardMaterial color={style.lip} metalness={0.8} roughness={0.27} />
      </mesh>
      {geometries.decoration && detailed && (
        <mesh geometry={geometries.decoration} castShadow={detailed}>
          <meshStandardMaterial color={style.lip} metalness={0.75} roughness={0.3} />
        </mesh>
      )}
      <mesh position={[0, 0, -0.03]} geometry={geometries.back}>
        <meshStandardMaterial
          color={loaded ? style.mat : '#2e342c'}
          roughness={0.96}
          emissive={style.mat}
          emissiveIntensity={night ? 0.12 : 0}
        />
      </mesh>
      <group position={[0, bounds.height / 2 + bounds.offsetY + 0.13, 0.1]}>
        <mesh position={[0, 0.04, -0.1]} castShadow={detailed}>
          <boxGeometry args={[0.045, 0.1, 0.34]} />
          <meshStandardMaterial color={style.metal} metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[Math.min(0.8, w * 0.28), 0.035, 0.09]} />
          <meshStandardMaterial color={style.metal} metalness={0.8} roughness={0.26} />
        </mesh>
        <mesh position={[0, -0.022, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[Math.min(0.72, w * 0.25), 0.05]} />
          <meshBasicMaterial color={night ? '#ffe1ad' : '#b8ac88'} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
