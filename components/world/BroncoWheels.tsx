'use client';
import { useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { BRONCO_WHEELS as w } from '@/lib/world/bronco-rig.mjs';
function Wheel({ side, z }: { side: number; z: number }) {
  const tread = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    const profile = [
      [0.29, -0.135],
      [0.4, -0.15],
      [0.47, -0.12],
      [0.5, -0.085],
      [0.505, 0],
      [0.5, 0.085],
      [0.47, 0.12],
      [0.4, 0.15],
      [0.29, 0.135],
    ].map(([r, a]) => new THREE.Vector2(r, a));
    const tyre = new THREE.LatheGeometry(profile, 64);
    tyre.rotateX(Math.PI / 2);
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.285, 0, Math.PI * 2, false);
    const centre = new THREE.Path();
    centre.absarc(0, 0, 0.075, 0, Math.PI * 2, true);
    shape.holes.push(centre);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        hole = new THREE.Path();
      hole.absarc(Math.cos(a) * 0.208, Math.sin(a) * 0.208, 0.036, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const face = new THREE.ExtrudeGeometry(shape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      curveSegments: 12,
    });
    return { tyre, face };
  }, []);
  useEffect(
    () => () => {
      geometry.tyre.dispose();
      geometry.face.dispose();
    },
    [geometry],
  );
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < 56; i++)
      for (let row = -1; row <= 1; row++) {
        const a = (i / 56) * Math.PI * 2 + (row === 0 ? 0 : 0.028);
        o.position.set(Math.cos(a) * 0.507, Math.sin(a) * 0.507, row * 0.084);
        o.rotation.set(0, row * 0.12, a - Math.PI / 2);
        o.updateMatrix();
        tread.current?.setMatrixAt(k++, o.matrix);
      }
    if (tread.current) tread.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group position={[side * w.track, w.height, z]} rotation={[0, (side * Math.PI) / 2, 0]}>
      <mesh geometry={geometry.tyre} castShadow receiveShadow>
        <meshStandardMaterial color="#202223" roughness={0.88} metalness={0} />
      </mesh>
      <instancedMesh ref={tread} args={[undefined, undefined, 168]} castShadow receiveShadow>
        <boxGeometry args={[0.046, 0.019, 0.07]} />
        <meshStandardMaterial color="#181b1c" roughness={0.95} />
      </instancedMesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.292, 0.292, 0.24, 48]} />
        <meshStandardMaterial color="#858b8b" metalness={0.83} roughness={0.39} />
      </mesh>
      <mesh position={[0, 0, 0.139]}>
        <circleGeometry args={[0.279, 48]} />
        <meshStandardMaterial color="#242a2b" metalness={0.5} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.145]} geometry={geometry.face} castShadow>
        <meshStandardMaterial color="#b3b9b8" metalness={0.88} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0, 0.18]}>
        <torusGeometry args={[0.287, 0.012, 8, 64]} />
        <meshStandardMaterial color="#c2c6c5" metalness={0.94} roughness={0.27} />
      </mesh>
      <mesh position={[0, 0, 0.203]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.083, 0.095, 0.086, 32]} />
        <meshStandardMaterial color="#a4aaa9" metalness={0.9} roughness={0.31} />
      </mesh>
      <mesh position={[0, 0, 0.25]}>
        <circleGeometry args={[0.05, 32]} />
        <meshStandardMaterial color="#263335" metalness={0.65} roughness={0.45} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.19]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.015, 0.015, 0.027, 6]} />
            <meshStandardMaterial color="#c0c6c6" metalness={0.9} roughness={0.3} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, -0.13]}>
        <torusGeometry args={[0.552, 0.029, 8, 48, Math.PI]} />
        <meshStandardMaterial color="#23282a" roughness={0.81} />
      </mesh>
    </group>
  );
}
export function BroncoWheels() {
  return (
    <group>
      {w.axles.flatMap((z) =>
        [-1, 1].map((side) => <Wheel key={z + ':' + side} side={side} z={z} />),
      )}
    </group>
  );
}
