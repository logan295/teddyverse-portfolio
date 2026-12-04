'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { aboutPoint } from '@/lib/world/navigation.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
import { SHIP_SITE } from '@/lib/world/ship-site.mjs';
import type { WorldProps } from './types';

type Props = Pick<WorldProps, 'world' | 'reduced' | 'timeOfDay'> & { onInspect: () => void };
export function SeaEnding({ world, reduced, timeOfDay, onInspect }: Props) {
  const { scene } = useGLTF('/models/teddy-story-ship.glb?v=2'),
    ship = useMemo(() => scene.clone(true), [scene]),
    group = useRef<THREE.Group>(null);
  const water = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 }, night: { value: 0 } },
        transparent: false,
        depthWrite: true,
        vertexShader: `varying vec2 vUv;uniform float time;void main(){vUv=uv;vec3 p=position;p.z+=sin(p.x*.65+time*.7)*.025+cos(p.y*.8-time*.5)*.018;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec2 vUv;uniform float time;uniform float night;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
void main(){vec2 p=vUv*vec2(38.,27.);float a=noise(p+vec2(time*.025,0.));float b=noise(p*2.7+vec2(-time*.04,time*.015));float ripple=pow(max(0.,sin(p.x*9.+p.y*2.+a*12.+b*3.-time*.7)),12.);vec3 deep=mix(vec3(.018,.037,.044),vec3(.006,.014,.023),night);vec3 reflection=mix(vec3(.04,.058,.061),vec3(.012,.023,.038),night);vec3 colour=mix(deep,reflection,a*.4+b*.16);colour+=vec3(.012,.014,.013)*ripple*(.3+.7*b);gl_FragColor=vec4(colour,1.);}`,
      }),
    [],
  );
  useEffect(() => {
    ship.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    world.current.shipReady = true;
    return () => {
      world.current.shipReady = false;
    };
  }, [ship, world, water]);
  useEffect(() => () => water.dispose(), [water]);
  useFrame(() => {
    water.uniforms.time.value = reduced ? 0 : world.current.time;
    water.uniforms.night.value = timeOfDay === 'night' ? 1 : 0;
    if (group.current) {
      group.current.position.y =
        SHIP_SITE.y - 0.45 + (reduced ? 0 : Math.sin(world.current.time * 0.48) * 0.035);
      group.current.rotation.z = reduced ? 0 : Math.sin(world.current.time * 0.36) * 0.009;
    }
  });
  const lookout = aboutPoint(42),
    shoreYaw = Math.atan2(SHIP_SITE.x - lookout.x, SHIP_SITE.z - lookout.z);
  return (
    <group>
      <group
        position={[lookout.x, groundHeight(lookout.x, lookout.z) - 0.024, lookout.z]}
        rotation={[0, shoreYaw, 0]}
      >
        {Array.from({ length: 18 }, (_, i) => (
          <mesh key={i} position={[(i - 8.5) * 0.24, 0, 0]} receiveShadow>
            <boxGeometry args={[0.225, 0.06, 2.8]} />
            <meshStandardMaterial color={i % 3 === 0 ? '#77766a' : '#8b8877'} roughness={0.91} />
          </mesh>
        ))}
        <mesh position={[0, -0.11, 1.2]}>
          <boxGeometry args={[4.5, 0.18, 0.16]} />
          <meshStandardMaterial color="#555b52" roughness={0.85} />
        </mesh>
      </group>
      {/* The ellipse follows the same authored basin used by terrain/collision. */}
      <mesh
        position={[SHIP_SITE.x, SHIP_SITE.y + 0.008, SHIP_SITE.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[SHIP_SITE.waterX * 1.06, SHIP_SITE.waterZ * 1.06, 1]}
        material={water}
      >
        <circleGeometry args={[1, 96]} />
      </mesh>
      <group position={[SHIP_SITE.x, 0, SHIP_SITE.z]} rotation={[0, SHIP_SITE.yaw, 0]}>
        <group
          ref={group}
          onClick={(e) => {
            e.stopPropagation();
            onInspect();
          }}
          onPointerOver={() => (document.body.style.cursor = 'zoom-in')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <primitive object={ship} />
        </group>
      </group>
    </group>
  );
}
