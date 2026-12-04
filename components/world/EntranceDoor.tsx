'use client';
import { RoundedBox } from '@react-three/drei/core/RoundedBox.js';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DOOR, doorPosition, doorYaw, entranceState } from '@/lib/world/entrance.mjs';
import type { WorldProps } from './types';

export const portalVertex = `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const portalFragment = `uniform sampler2D worldMap;uniform sampler2D bloomMap;uniform float bloomStrength;uniform vec2 resolution;
void main(){vec4 sampleColor=texture2D(worldMap,gl_FragCoord.xy/resolution);
gl_FragColor=vec4(sampleColor.rgb,1.);vec3 unlit=sampleColor.rgb;
#include <tonemapping_fragment>
gl_FragColor.rgb=mix(unlit,gl_FragColor.rgb,clamp(sampleColor.a,0.,1.));
gl_FragColor.rgb+=texture2D(bloomMap,gl_FragCoord.xy/resolution).rgb*bloomStrength;
#include <colorspace_fragment>
}`;
export function worldViewMaterial(texture: THREE.Texture) {
  return new THREE.ShaderMaterial({
    vertexShader: portalVertex,
    fragmentShader: portalFragment,
    uniforms: {
      bloomMap: { value: texture },
      bloomStrength: { value: 0 },
      worldMap: { value: texture },
      resolution: { value: new THREE.Vector2(1, 1) },
    },
    side: THREE.DoubleSide,
    depthWrite: true,
    toneMapped: true,
  });
}
function Moulding({ width, height }: { width: number; height: number }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, -height / 2);
    shape.lineTo(width / 2, -height / 2);
    shape.lineTo(width / 2, height / 2);
    shape.lineTo(-width / 2, height / 2);
    shape.closePath();
    const inset = 0.035,
      hole = new THREE.Path();
    hole.moveTo(-width / 2 + inset, -height / 2 + inset);
    hole.lineTo(-width / 2 + inset, height / 2 - inset);
    hole.lineTo(width / 2 - inset, height / 2 - inset);
    hole.lineTo(width / 2 - inset, -height / 2 + inset);
    hole.closePath();
    shape.holes.push(hole);
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.005,
    });
  }, [width, height]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshPhysicalMaterial
        color="#ffffff"
        roughness={0.34}
        clearcoat={0.18}
        emissive="#e7edf5"
        emissiveIntensity={0.15}
      />
    </mesh>
  );
}
export function EntranceDoor({
  mode,
  world,
  ready,
  onEnter,
  viewMaterial,
}: {
  mode: WorldProps['mode'];
  world: WorldProps['world'];
  ready: boolean;
  onEnter: () => void;
  viewMaterial: THREE.ShaderMaterial;
}) {
  const hinge = useRef<THREE.Group>(null),
    handle = useRef<THREE.Group>(null);
  useFrame(() => {
    const state = entranceState(mode === 'portfolio' ? 0 : world.current.entrance);
    if (hinge.current) hinge.current.rotation.y = state.door * 1.88;
    if (handle.current) handle.current.rotation.z = -state.handle;
  });
  const w = DOOR.width,
    h = DOOR.height;
  return (
    <group
      position={doorPosition as [number, number, number]}
      rotation={[0, doorYaw, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (mode === 'portfolio' && ready) onEnter();
      }}
      onPointerOver={() => {
        if (mode === 'portfolio' && ready) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {/* The landscape exists only inside this opening. There is no studio floor. */}
      <mesh position={[0, h / 2, -0.105]} material={viewMaterial}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <RoundedBox
            args={[DOOR.frame, h + DOOR.frame, 0.24]}
            position={[side * (w / 2 + DOOR.frame / 2), h / 2, 0]}
            radius={0.012}
            smoothness={4}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#ffffff"
              roughness={0.32}
              clearcoat={0.2}
              emissive="#e8efff"
              emissiveIntensity={0.2}
            />
          </RoundedBox>
          <RoundedBox
            args={[0.026, h - 0.018, 0.045]}
            position={[side * (w / 2 - 0.005), h / 2, 0.115]}
            radius={0.006}
            smoothness={3}
            castShadow
          >
            <meshStandardMaterial color="#fdfefe" roughness={0.42} />
          </RoundedBox>
        </group>
      ))}
      <RoundedBox
        args={[w + DOOR.frame * 2, DOOR.frame, 0.24]}
        position={[0, h + DOOR.frame / 2, 0]}
        radius={0.012}
        smoothness={4}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.32}
          clearcoat={0.2}
          emissive="#e8efff"
          emissiveIntensity={0.2}
        />
      </RoundedBox>
      <mesh position={[0, 0.006, 0.015]}>
        <boxGeometry args={[w, 0.012, 0.18]} />
        <meshStandardMaterial color="#dce3eb" roughness={0.3} metalness={0.15} />
      </mesh>
      <group ref={hinge} position={[-w / 2 + 0.012, 0.012, 0.035]}>
        <RoundedBox
          args={[w - 0.024, h - 0.028, 0.095]}
          position={[(w - 0.024) / 2, (h - 0.028) / 2, 0]}
          radius={0.012}
          smoothness={5}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#fcfdfd"
            roughness={0.38}
            clearcoat={0.22}
            emissive="#e7edf4"
            emissiveIntensity={0.17}
          />
        </RoundedBox>
        {[0.37, 1.1].map((x, i) => (
          <group key={i} position={[x, 1.36, 0.049]}>
            <Moulding width={0.54} height={2.28} />
            <mesh position={[0, 0, 0.001]} receiveShadow>
              <planeGeometry args={[0.463, 2.203]} />
              <meshStandardMaterial color="#edf0f2" roughness={0.46} />
            </mesh>
          </group>
        ))}
        {[0.3, 1.35, 2.4].map((y) => (
          <mesh key={y} position={[0, y, 0.02]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.1, 20]} />
            <meshStandardMaterial
              color="#cbd3df"
              roughness={0.26}
              metalness={0.65}
              emissive="#5d6370"
              emissiveIntensity={0.2}
            />
          </mesh>
        ))}
        <mesh position={[w - 0.19, 1.29, 0.085]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.038, 0.038, 0.032, 32]} />
          <meshStandardMaterial
            color="#c6d0dc"
            roughness={0.24}
            metalness={0.7}
            emissive="#5d6370"
            emissiveIntensity={0.2}
          />
        </mesh>
        <group ref={handle} position={[w - 0.19, 1.29, 0.125]}>
          <RoundedBox
            args={[0.23, 0.032, 0.041]}
            position={[-0.095, 0, 0]}
            radius={0.014}
            smoothness={5}
            castShadow
          >
            <meshStandardMaterial
              color="#dce3eb"
              roughness={0.22}
              metalness={0.7}
              emissive="#677181"
              emissiveIntensity={0.2}
            />
          </RoundedBox>
        </group>
        <mesh position={[w - 0.19, 1.19, 0.052]}>
          <circleGeometry args={[0.012, 24]} />
          <meshStandardMaterial color="#647080" roughness={0.4} metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
