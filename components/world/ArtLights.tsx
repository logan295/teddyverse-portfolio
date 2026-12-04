'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { exhibitionPanels, projectFrame } from '@/lib/world/layout.mjs';
import { frameStyle } from '@/lib/world/frame-style.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
import type { WorldProps } from './types';
export function ArtLights({ world, timeOfDay, mode }: WorldProps) {
  const lights = useRef<THREE.SpotLight[]>([]),
    targets = useMemo(() => Array.from({ length: 3 }, () => new THREE.Object3D()), []),
    pool = useMemo(() => {
      const g = new THREE.PlaneGeometry(1, 1);
      g.rotateX(-Math.PI / 2);
      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { tint: { value: new THREE.Color('#9a663c') }, strength: { value: 0 } },
        vertexShader:
          'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 uv0;uniform vec3 tint;uniform float strength;void main(){float r=length((uv0-.5)*2.);float a=pow(max(0.,1.-r),2.)*strength;gl_FragColor=vec4(tint,a);}',
      });
      return { g, m, materials: Array.from({ length: 3 }, () => m.clone()) };
    }, []),
    meshes = useRef<THREE.Mesh[]>([]),
    last = useRef(''),
    chosen = useRef(exhibitionPanels.slice(0, 3));
  useEffect(
    () => () => {
      pool.g.dispose();
      pool.m.dispose();
      pool.materials.forEach((m) => m.dispose());
    },
    [pool],
  );
  useFrame((_, dt) => {
    const p = world.current.position,
      key = mode + Math.floor(p.x / 5) + Math.floor(p.z / 5);
    if (key !== last.current) {
      last.current = key;
      const list = exhibitionPanels;
      chosen.current = [...list]
        .sort(
          (a, b) =>
            Math.hypot(a.center[0] - p.x, a.center[2] - p.z) -
            Math.hypot(b.center[0] - p.x, b.center[2] - p.z),
        )
        .slice(0, 3);
    }
    chosen.current.forEach((f, i) => {
      const l = lights.current[i],
        m = meshes.current[i];
      if (!l || !m) return;
      const style = frameStyle(f.key ?? ''),
        d = Math.hypot(p.x - f.center[0], p.z - f.center[2]),
        active = mode !== 'portfolio' && d < 38,
        target = timeOfDay === 'night' && active ? 1 : 0;
      l.intensity = THREE.MathUtils.damp(l.intensity, target * 45, 3, dt);
      l.position.set(
        f.center[0] + f.normal[0] * 1.4,
        f.center[1] + (f.outerHeight ?? f.height) / 2 + 0.6,
        f.center[2] + f.normal[2] * 1.4,
      );
      targets[i].position.set(f.center[0], f.center[1] - f.height * 0.2, f.center[2]);
      targets[i].updateMatrixWorld();
      l.target = targets[i];
      m.position.set(
        f.center[0] + f.normal[0] * 1.2,
        groundHeight(f.center[0], f.center[2]) + 0.015,
        f.center[2] + f.normal[2] * 1.2,
      );
      m.scale.set(8, 1, 8);
      const mat = m.material as THREE.ShaderMaterial;
      mat.uniforms.tint.value.set(style.accent);
      mat.uniforms.strength.value = THREE.MathUtils.damp(
        mat.uniforms.strength.value,
        target * 0.24,
        3,
        dt,
      );
    });
  });
  return (
    <>
      {targets.map((t, i) => (
        <group key={i}>
          <primitive object={t} />
          <spotLight
            ref={(v) => {
              if (v) lights.current[i] = v;
            }}
            color="#ffe5bd"
            intensity={0}
            angle={0.8}
            penumbra={0.9}
            decay={2}
            distance={18}
          />
          <mesh
            ref={(v) => {
              if (v) meshes.current[i] = v;
            }}
            geometry={pool.g}
            material={pool.materials[i]}
            renderOrder={1}
          />
        </group>
      ))}
    </>
  );
}
