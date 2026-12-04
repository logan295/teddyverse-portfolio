'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { entranceBasis, doorYaw, WELCOME } from '@/lib/world/entrance.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
import { Text } from '@react-three/drei/core/Text.js';
import { NeonLetters } from './NeonLetters';
import type { WorldProps } from './types';

function diamond() {
  const s = new THREE.Shape();
  s.moveTo(0, 1.55);
  s.lineTo(2.78, 0.64);
  s.bezierCurveTo(3.78, 0.31, 3.78, -0.44, 2.78, -0.78);
  s.lineTo(0, -1.75);
  s.lineTo(-2.78, -0.78);
  s.bezierCurveTo(-3.78, -0.44, -3.78, 0.31, -2.78, 0.64);
  s.closePath();
  return s;
}
function starburst() {
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 8,
      r = i % 2 ? 0.15 : i % 4 === 0 ? 1.13 : 0.67,
      x = Math.cos(a) * r * 0.9,
      y = Math.sin(a) * r * 1.16;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}
function texture(
  draw: (g: CanvasRenderingContext2D, c: HTMLCanvasElement) => void,
  w = 2048,
  h = 1024,
) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, c);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function pathTube(shape: THREE.Shape, z: number, radius: number) {
  const curve = new THREE.CatmullRomCurve3(
    shape
      .getSpacedPoints(128)
      .slice(0, -1)
      .map((p) => new THREE.Vector3(p.x, p.y, z)),
    true,
  );
  return new THREE.TubeGeometry(curve, 160, radius, 8, true);
}

/** Authored in metres: enamel cabinet, extruded star, steel supports, individual
 * letter cans and instanced marquee lamps. Lettering is extruded from the same contours as its neon tubes. */
export function WelcomeSign({ timeOfDay = 'sunset' }: Pick<WorldProps, 'timeOfDay'>) {
  const n = entranceBasis.forward;
  const resources = useMemo(() => {
    const shape = diamond(),
      star = starburst();
    const face = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.035,
      bevelThickness: 0.035,
      bevelSegments: 3,
      curveSegments: 36,
    });
    const starMesh = new THREE.ExtrudeGeometry(star, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      bevelSegments: 2,
    });
    const rim = pathTube(shape, 0.29, 0.075),
      neon = pathTube(shape, 0.355, 0.013),
      starNeon = pathTube(star, 0.17, 0.017);
    const halo = texture(
      (g, c) => {
        const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        glow.addColorStop(0, '#ffe9b8dd');
        glow.addColorStop(0.18, '#ffcc7888');
        glow.addColorStop(0.5, '#ff9e3422');
        glow.addColorStop(1, '#ff900000');
        g.fillStyle = glow;
        g.fillRect(0, 0, c.width, c.height);
      },
      128,
      128,
    );
    const bulbs = shape
      .getSpacedPoints(80)
      .slice(0, -1)
      .map((p) => new THREE.Matrix4().makeTranslation(p.x, p.y, 0.39));
    return { face, starMesh, rim, neon, starNeon, halo, bulbs };
  }, []);
  useEffect(
    () => () => {
      for (const item of [
        resources.face,
        resources.starMesh,
        resources.rim,
        resources.neon,
        resources.starNeon,
        resources.halo,
      ])
        item.dispose();
    },
    [resources],
  );
  const night = timeOfDay === 'night';
  return (
    <group
      position={[n[0] * WELCOME.distance, 0, n[2] * WELCOME.distance]}
      rotation={[0, doorYaw, 0]}
    >
      <group position={[0, WELCOME.lift, 0]}>
        <NeonLetters night={night} />
      </group>
      {[-WELCOME.supportSpan, WELCOME.supportSpan].map((x, i) => {
        const floor = groundHeight(
            n[0] * WELCOME.distance + Math.cos(doorYaw) * x,
            n[2] * WELCOME.distance - Math.sin(doorYaw) * x,
          ),
          top = (i === 0 ? 6.12 : 5.25) + WELCOME.lift;
        return (
          <group key={x}>
            <mesh position={[x, (top + floor) / 2, -0.26]} castShadow receiveShadow>
              <boxGeometry args={[0.22, top - floor, 0.28]} />
              <meshPhysicalMaterial
                color="#176a7e"
                metalness={0.7}
                roughness={0.37}
                clearcoat={0.25}
              />
            </mesh>
            <mesh position={[x, floor + 0.07, -0.26]} castShadow receiveShadow>
              <boxGeometry args={[0.65, 0.14, 0.65]} />
              <meshStandardMaterial color="#77776a" roughness={0.96} />
            </mesh>
            {[-0.22, 0.22].flatMap((dx) =>
              [-0.22, 0.22].map((dz) => (
                <mesh key={`${dx}-${dz}`} position={[x + dx, floor + 0.15, -0.26 + dz]}>
                  <cylinderGeometry args={[0.018, 0.018, 0.045, 6]} />
                  <meshStandardMaterial color="#8d8c7d" metalness={0.8} roughness={0.4} />
                </mesh>
              )),
            )}
          </group>
        );
      })}
      <mesh position={[0, 5.1 + WELCOME.lift, -0.29]} castShadow>
        <boxGeometry args={[5.7, 0.18, 0.22]} />
        <meshStandardMaterial color="#176a7e" metalness={0.65} roughness={0.4} />
      </mesh>
      <group position={[0, 3.65 + WELCOME.lift, 0]}>
        <mesh geometry={resources.face} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#f2efdf"
            metalness={0.18}
            roughness={0.34}
            clearcoat={0.5}
            emissive="#fff2d2"
            emissiveIntensity={night ? 0.16 : 0.12}
          />
        </mesh>
        <mesh geometry={resources.rim}>
          <meshStandardMaterial color="#d4a64b" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh geometry={resources.neon}>
          <meshBasicMaterial color="#ffcf70" toneMapped={false} />
        </mesh>
        <instancedMesh
          args={[undefined, undefined, 80]}
          ref={(m) => {
            if (m) {
              resources.bulbs.forEach((matrix, i) => m.setMatrixAt(i, matrix));
              m.instanceMatrix.needsUpdate = true;
            }
          }}
        >
          <sphereGeometry args={[0.047, 10, 8]} />
          <meshBasicMaterial color="#ffe1a0" toneMapped={false} />
        </instancedMesh>
        <instancedMesh
          args={[undefined, undefined, 80]}
          ref={(m) => {
            if (m) {
              resources.bulbs.forEach((matrix, i) => m.setMatrixAt(i, matrix));
              m.instanceMatrix.needsUpdate = true;
            }
          }}
        >
          <sphereGeometry args={[0.062, 10, 8]} />
          <meshPhysicalMaterial
            color="#c49a4e"
            metalness={0.6}
            roughness={0.25}
            transparent
            opacity={0.3}
          />
        </instancedMesh>
        <instancedMesh
          args={[undefined, undefined, 80]}
          ref={(m) => {
            if (m) {
              resources.bulbs.forEach((matrix, i) =>
                m.setMatrixAt(
                  i,
                  new THREE.Matrix4()
                    .copy(matrix)
                    .setPosition(
                      new THREE.Vector3()
                        .setFromMatrixPosition(matrix)
                        .add(new THREE.Vector3(0, 0, 0.06)),
                    ),
                ),
              );
              m.instanceMatrix.needsUpdate = true;
            }
          }}
        >
          <planeGeometry args={[0.32, 0.32]} />
          <meshBasicMaterial
            map={resources.halo}
            color="#ffbd65"
            transparent
            opacity={night ? 0.8 : 0.5}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </instancedMesh>
      </group>
      {
        <group position={[0, 3.65 + WELCOME.lift, 0.38]}>
          <Text
            font="/fonts/andale-mono.ttf"
            position={[0, 0.52, 0]}
            fontSize={0.26}
            color={night ? '#72dbe1' : '#167991'}
          >
            to the
          </Text>
          <Text
            font="/fonts/andale-mono.ttf"
            position={[0, -0.92, 0]}
            fontSize={0.15}
            color={night ? '#72dbe1' : '#167991'}
          >
            OUT AMONGST IT.
          </Text>
        </group>
      }
      {[...'WELCOME'].map((letter, i) => (
        <group key={i} position={[(i - 3) * 0.86, 5.04 + WELCOME.lift, 0.34]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.412, 0.412, 0.17, 48]} />
            <meshStandardMaterial color="#9c9e95" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.091]}>
            <circleGeometry args={[0.388, 48]} />
            <meshStandardMaterial
              color="#fff5dc"
              roughness={0.45}
              metalness={0.15}
              emissive="#ffeac3"
              emissiveIntensity={night ? 0.16 : 0.18}
            />
          </mesh>
          <mesh position={[0, 0, 0.105]}>
            <torusGeometry args={[0.399, 0.018, 8, 48]} />
            <meshStandardMaterial color="#e2dfce" roughness={0.25} metalness={0.9} />
          </mesh>
        </group>
      ))}
      <group position={[-1.8, 6.12 + WELCOME.lift, -0.05]}>
        <mesh
          geometry={resources.starMesh}
          scale={[1.08, 1.08, 0.8]}
          position={[0, 0, -0.045]}
          castShadow
        >
          <meshStandardMaterial color="#db9e37" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh geometry={resources.starMesh} castShadow>
          <meshStandardMaterial
            color="#d44720"
            metalness={0.35}
            roughness={0.38}
            emissive="#ff631a"
            emissiveIntensity={night ? 0.85 : 0.4}
          />
        </mesh>
        <mesh geometry={resources.starNeon}>
          <meshBasicMaterial color="#ffbd44" toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        position={[0, 3.6 + WELCOME.lift, 1.0]}
        color="#ffbb65"
        intensity={night ? 0.25 : 1.5}
        distance={9}
        decay={2}
      />
    </group>
  );
}
