'use client';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { airlinerPose } from '@/lib/world/ambient-routes.mjs';
import type { WorldProps } from './types';
export function HighAirliner(p: WorldProps) {
  const { scene } = useGLTF('/models/a380-supplied.glb'),
    root = useRef<THREE.Group>(null),
    clock = useRef(0),
    beacon = useRef<THREE.Mesh>(null);
  const model = useMemo(() => {
    const o = scene.clone(true);
    o.traverse((n) => {
      if (n instanceof THREE.Mesh) n.castShadow = false;
    });
    return o;
  }, [scene]);
  useFrame((_, delta) => {
    if (!p.reduced && !p.paused && !document.hidden && p.mode !== 'portfolio')
      clock.current += Math.min(delta, 0.05);
    const pose = airlinerPose(clock.current),
      g = root.current;
    if (!g) return;
    g.visible = p.mode !== 'portfolio';
    g.position.set(pose.x, pose.y, pose.z);
    g.rotation.order = 'YXZ';
    g.rotation.set(pose.pitch, pose.yaw, pose.bank);
    if (beacon.current)
      beacon.current.visible = p.timeOfDay === 'night' && Math.sin(clock.current * 6.3) > 0.87;
    if (process.env.NODE_ENV === 'development') {
      const e = document.querySelector('.world-canvas') as HTMLElement | null;
      if (e) e.dataset.airlinerAltitude = pose.y.toFixed(1);
    }
  });
  const night = p.timeOfDay === 'night';
  return (
    <group ref={root}>
      <primitive object={model} />
      <mesh position={[-39.7, 1, 6]} visible={night}>
        <sphereGeometry args={[0.4, 8, 6]} />
        <meshBasicMaterial color={new THREE.Color(4, 0.015, 0.01)} toneMapped={false} />
      </mesh>
      <mesh position={[39.7, 1, 6]} visible={night}>
        <sphereGeometry args={[0.4, 8, 6]} />
        <meshBasicMaterial color={new THREE.Color(0.01, 3.3, 0.3)} toneMapped={false} />
      </mesh>
      <mesh ref={beacon} position={[0, 4.5, 0]}>
        <sphereGeometry args={[0.42, 8, 6]} />
        <meshBasicMaterial color={new THREE.Color(4, 0.01, 0.01)} toneMapped={false} />
      </mesh>
    </group>
  );
}
