'use client';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GEAR, TRACK_PITCH, trackLinkPose } from '@/lib/world/tank-running-gear.mjs';

function painted(g: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color),
    colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}
function combine(parts: THREE.BufferGeometry[]) {
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return g;
}
function cylinder(
  radius: number,
  depth: number,
  x = 0,
  y = 0,
  z = 0,
  color = '#656756',
  segments = 36,
) {
  const g = new THREE.CylinderGeometry(radius, radius, depth, segments);
  g.rotateZ(Math.PI / 2);
  g.translate(x, y, z);
  return painted(g, color);
}
function wheelGeometry(sprocket = false) {
  const r = sprocket ? 0.431 : GEAR.wheelRadius,
    parts = [
      cylinder(r, 0.115, 0, 0, 0, sprocket ? '#494940' : '#252622'),
      cylinder(r * 0.865, 0.136),
      cylinder(0.115, 0.175),
    ];
  if (!sprocket)
    for (const side of [-1, 1]) {
      const rim = new THREE.TorusGeometry(0.352, 0.012, 6, 40);
      rim.rotateY(Math.PI / 2);
      rim.translate(side * 0.073, 0, 0);
      parts.push(painted(rim, '#a19d86'));
      const dish = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.115, -0.086),
          new THREE.Vector2(0.13, -0.076),
          new THREE.Vector2(0.29, -0.054),
          new THREE.Vector2(0.335, -0.067),
          new THREE.Vector2(0.35, -0.06),
        ],
        40,
      );
      dish.rotateZ(Math.PI / 2);
      if (side < 0) dish.rotateY(Math.PI);
      parts.push(painted(dish, '#6d705e'));
    }
  for (const side of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10,
        y = Math.cos(a) * r * 0.65,
        z = Math.sin(a) * r * 0.65;
      parts.push(cylinder(0.037, 0.008, side * 0.072, y, z, '#242720', 12));
      const b = a + 0.08;
      parts.push(
        cylinder(0.013, 0.014, side * 0.093, Math.cos(b) * 0.17, Math.sin(b) * 0.17, '#9a9985', 6),
      );
    }
  if (sprocket)
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI * 2) / 20,
        g = new THREE.BoxGeometry(0.12, 0.065, 0.055);
      g.rotateX(a);
      g.translate(0, Math.cos(a) * 0.44, Math.sin(a) * 0.44);
      parts.push(painted(g, '#868475'));
    }
  return combine(parts);
}
function linkGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    parts.push(painted(g, color));
  };
  box(0.57, 0.04, TRACK_PITCH * 0.94, 0, 0, 0, '#57584c');
  // Transverse grouser, polished hinge ends and inner guide tooth.
  box(0.54, 0.025, 0.026, 0, -0.032, 0, '#888573');
  box(0.055, 0.08, 0.041, 0, 0.052, 0, '#5d5e50');
  parts.push(cylinder(0.021, 0.61, 0, 0, -TRACK_PITCH * 0.47, '#9d9784', 8));
  for (const side of [-1, 1])
    box(0.06, 0.025, 0.05, side * 0.23, 0.03, TRACK_PITCH * 0.22, '#6b6b5b');
  return combine(parts);
}
export function tankGrain() {
  const size = 128,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let hash = Math.imul(x + 17, 374761393) + Math.imul(y + 31, 668265263);
      hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
      const n = ((hash ^ (hash >>> 16)) >>> 0) % 24;
      const v = Math.round(
          (222 + n - (x % 43 === 0 && y % 17 < 7 ? 14 : 0)) *
            (0.98 + 0.02 * Math.sin(x * 0.075) * Math.sin(y * 0.1)),
        ),
        i = (y * size + x) * 4;
      data.set([v, v, v, 255], i);
    }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
/** Separate mechanically moving geometry. Both belt phase and wheel angle are
 * integrated from actual left/right travel, including differential turns. */
export function TankRunningGear({
  travel,
  opacity,
}: {
  travel: RefObject<number[]>;
  opacity: RefObject<number>;
}) {
  const links = useRef<THREE.InstancedMesh>(null),
    wheels = useRef<THREE.InstancedMesh>(null),
    ends = useRef<THREE.InstancedMesh>(null);
  const resources = useMemo(() => {
    const texture = tankGrain(),
      mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.77,
        metalness: 0.52,
        map: texture,
        bumpMap: texture,
        bumpScale: 0.003,
        roughnessMap: texture,
        alphaHash: true,
      });
    return {
      texture,
      mat,
      link: linkGeometry(),
      wheel: wheelGeometry(),
      end: wheelGeometry(true),
      dummy: new THREE.Object3D(),
    };
  }, []);
  useEffect(
    () => () => {
      resources.texture.dispose();
      resources.mat.dispose();
      resources.link.dispose();
      resources.wheel.dispose();
      resources.end.dispose();
    },
    [resources],
  );
  useFrame(() => {
    if (!links.current || !wheels.current || !ends.current) return;
    const d = resources.dummy;
    resources.mat.opacity = opacity.current;
    for (let side = 0; side < 2; side++) {
      const sign = side ? 1 : -1,
        distance = travel.current[side];
      for (let i = 0; i < GEAR.links; i++) {
        const p = trackLinkPose(i * TRACK_PITCH + distance);
        d.position.set(sign * GEAR.halfGauge, p.y, p.z);
        d.rotation.set(p.angle, 0, 0);
        d.updateMatrix();
        links.current.setMatrixAt(side * GEAR.links + i, d.matrix);
      }
      for (let i = 0; i < 8; i++) {
        d.position.set(sign * (i % 2 ? 1.17 : 1.41), 0.482, -1.77 + i * 0.505);
        d.rotation.set(-distance / GEAR.wheelRadius, 0, 0);
        d.updateMatrix();
        wheels.current.setMatrixAt(side * 8 + i, d.matrix);
      }
      for (let i = 0; i < 2; i++) {
        d.position.set(sign * GEAR.halfGauge, GEAR.y, i ? GEAR.rear : GEAR.front);
        d.rotation.set(-distance / 0.45, 0, 0);
        d.updateMatrix();
        ends.current.setMatrixAt(side * 2 + i, d.matrix);
      }
    }
    links.current.instanceMatrix.needsUpdate = true;
    wheels.current.instanceMatrix.needsUpdate = true;
    ends.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <mesh position={[0, 1.025, 0.06]} castShadow receiveShadow>
        <boxGeometry args={[1.98, 0.18, 5.19]} />
        <meshStandardMaterial color="#41483c" roughness={0.9} />
      </mesh>
      <instancedMesh
        ref={links}
        args={[resources.link, resources.mat, GEAR.links * 2]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={wheels}
        args={[resources.wheel, resources.mat, 16]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={ends}
        args={[resources.end, resources.mat, 4]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
    </>
  );
}
