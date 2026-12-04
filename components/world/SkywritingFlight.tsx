'use client';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { flightPose } from '@/lib/world/flight.mjs';
import type { WorldProps } from './types';
/** One supplied Cessna, on its own clock. Bank is an absolute attitude, never
 * an accumulating local rotation. The first pass belongs to the door arrival. */
export function SkywritingFlight(p: WorldProps) {
  const { scene } = useGLTF('/models/cessna-172-supplied.glb?revision=flight-stand-removed');
  const group = useRef<THREE.Group>(null),
    q = useMemo(() => new THREE.Quaternion(), []);
  const model = useMemo(() => {
    const o = scene.clone(true);
    o.traverse((n) => {
      if (n instanceof THREE.Mesh) n.castShadow = false;
    });
    return o;
  }, [scene]);
  const prop = model.getObjectByName('Supplied_Propeller');
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const pose = flightPose(p.reduced ? 0 : p.world.current.flightTime),
      g = group.current;
    if (!g) return;
    g.visible = p.mode !== 'portfolio';
    g.position.fromArray(pose.position);
    q.fromArray(pose.quaternion);
    g.quaternion.slerp(q, 1 - Math.exp(-dt * 9));
    if (prop && !p.reduced && !p.paused) prop.rotation.z += dt * 155;
    if (process.env.NODE_ENV === 'development') {
      const el = document.querySelector('.world-canvas') as HTMLElement | null;
      if (el) {
        el.dataset.flightPhase = pose.phase;
        el.dataset.flightBank = pose.bank.toFixed(3);
        el.dataset.flightPosition = pose.position.map((v) => v.toFixed(1)).join(',');
      }
    }
  });
  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}
