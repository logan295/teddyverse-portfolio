'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei/core/RoundedBox.js';
import type { ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';

type GroupProps = ThreeElements['group'];
type V3 = [number, number, number];

function canvasMap(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function weaveMap(label?: string) {
  return canvasMap(512, 256, (g) => {
    g.fillStyle = '#202729';
    g.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 3) {
      g.fillStyle = y % 2 ? '#252d2e' : '#1c2325';
      g.fillRect(0, y, 512, 1);
    }
    for (let x = 0; x < 512; x += 3) {
      g.fillStyle = x % 2 ? '#31373855' : '#0c171955';
      g.fillRect(x, 0, 1, 256);
    }
    if (label) {
      g.fillStyle = '#eee8d9';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '31px Andale, "Andale Mono", monospace';
      g.fillText(label.slice(0, 32), 256, 127, 430);
      g.strokeStyle = '#b7b29f88';
      g.lineWidth = 1;
      g.strokeRect(13, 12, 486, 232);
    }
  });
}

function useMaterials(label?: string) {
  const assets = useMemo(() => {
    const canvas = weaveMap();
    const name = weaveMap(label);
    const lensScale = canvasMap(512, 64, (g) => {
      g.fillStyle = '#1a1e20';
      g.fillRect(0, 0, 512, 64);
      g.fillStyle = '#ece6d8';
      g.strokeStyle = '#ece6d8';
      g.font = '17px monospace';
      g.textAlign = 'center';
      for (let i = 0; i < 32; i++) {
        const x = i * 16;
        g.beginPath();
        g.moveTo(x, 3);
        g.lineTo(x, i % 4 ? 12 : 21);
        g.stroke();
        if (i % 4 === 0) g.fillText(String(2 + i / 2), x + 17, 47);
      }
    });
    const materials = {
      body: new THREE.MeshStandardMaterial({ color: '#242b2d', metalness: 0.65, roughness: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: '#0e1417', metalness: 0.22, roughness: 0.62 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#15191b', roughness: 0.94 }),
      metal: new THREE.MeshStandardMaterial({ color: '#a9b0b0', metalness: 0.95, roughness: 0.3 }),
      brass: new THREE.MeshStandardMaterial({ color: '#baad83', metalness: 0.8, roughness: 0.38 }),
      wood: new THREE.MeshStandardMaterial({ color: '#92714a', roughness: 0.57 }),
      fabric: new THREE.MeshStandardMaterial({
        color: '#c9cfca',
        ...(canvas ? { map: canvas } : {}),
        roughness: 1,
        side: THREE.DoubleSide,
      }),
      name: new THREE.MeshStandardMaterial({
        ...(name ? { map: name } : {}),
        roughness: 1,
        side: THREE.DoubleSide,
      }),
      marks: new THREE.MeshStandardMaterial({
        ...(lensScale ? { map: lensScale } : {}),
        metalness: 0.3,
        roughness: 0.5,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#162c42',
        metalness: 0.08,
        roughness: 0.055,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        iridescence: 0.55,
        iridescenceIOR: 1.3,
        iridescenceThicknessRange: [180, 340],
      }),
      red: new THREE.MeshStandardMaterial({
        color: '#b74734',
        emissive: '#8a1d09',
        emissiveIntensity: 0.25,
        roughness: 0.35,
      }),
      screen: new THREE.MeshStandardMaterial({
        color: '#7496a0',
        emissive: '#35545b',
        emissiveIntensity: 0.2,
        roughness: 0.25,
      }),
    };
    return { materials, textures: [canvas, name, lensScale] };
  }, [label]);
  useEffect(
    () => () => {
      Object.values(assets.materials).forEach((material) => material.dispose());
      assets.textures.forEach((texture) => texture?.dispose());
    },
    [assets],
  );
  return assets.materials;
}

function Block({
  size,
  at,
  material,
  radius = 0.006,
  rotation,
}: {
  size: V3;
  at: V3;
  material: THREE.Material;
  radius?: number;
  rotation?: V3;
}) {
  return (
    <RoundedBox
      args={size}
      position={at}
      rotation={rotation}
      radius={radius}
      smoothness={2}
      bevelSegments={1}
      material={material}
      castShadow
      receiveShadow
    />
  );
}

function Tube({
  at,
  radius,
  length,
  material,
  axis = 'z',
  segments = 24,
}: {
  at: V3;
  radius: number;
  length: number;
  material: THREE.Material;
  axis?: 'x' | 'y' | 'z';
  segments?: number;
}) {
  return (
    <mesh
      position={at}
      rotation={axis === 'z' ? [Math.PI / 2, 0, 0] : axis === 'x' ? [0, 0, Math.PI / 2] : undefined}
      material={material}
      castShadow
      receiveShadow
    >
      <cylinderGeometry args={[radius, radius, length, segments]} />
    </mesh>
  );
}

function Strut({
  from,
  to,
  width,
  material,
  depth = width,
}: {
  from: V3;
  to: V3;
  width: number;
  depth?: number;
  material: THREE.Material;
}) {
  const transform = useMemo(() => {
    const a = new THREE.Vector3(...from),
      b = new THREE.Vector3(...to),
      direction = b.clone().sub(a);
    return {
      center: a.add(b).multiplyScalar(0.5),
      length: direction.length(),
      quaternion: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.normalize(),
      ),
    };
  }, [from[0], from[1], from[2], to[0], to[1], to[2]]);
  return (
    <group position={transform.center} quaternion={transform.quaternion}>
      <Block
        size={[width, transform.length, depth]}
        at={[0, 0, 0]}
        radius={0.004}
        material={material}
      />
    </group>
  );
}

function LensGearTeeth({ material }: { material: THREE.Material }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.BoxGeometry(0.004, 0.004, 0.027), []);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const transform = new THREE.Object3D();
    let index = 0;
    for (const z of [-0.133, -0.193, -0.26])
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        transform.position.set(Math.sin(angle) * 0.064, 0.161 + Math.cos(angle) * 0.064, z);
        transform.rotation.set(0, 0, -angle);
        transform.updateMatrix();
        mesh.current.setMatrixAt(index++, transform.matrix);
      }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <instancedMesh ref={mesh} args={[geometry, material, 72]} castShadow receiveShadow />;
}

/** Unbranded 35mm cinema rig. Optical axis is +Z; origin is mounting-plate underside. */
export function FilmCamera(props: GroupProps) {
  const m = useMaterials();
  return (
    <group {...props} name={props.name ?? 'film-camera'}>
      <group rotation={[0, Math.PI, 0]}>
        <Block size={[0.18, 0.022, 0.23]} at={[0, 0.011, 0.035]} material={m.metal} />
        <Block
          size={[0.215, 0.235, 0.25]}
          at={[0, 0.151, 0.055]}
          material={m.body}
          radius={0.014}
        />
        <Block
          size={[0.224, 0.165, 0.185]}
          at={[0, 0.148, 0.074]}
          material={m.dark}
          radius={0.012}
        />
        <Block
          size={[0.009, 0.124, 0.152]}
          at={[0.117, 0.148, 0.067]}
          material={m.body}
          radius={0.003}
        />
        <Block
          size={[0.008, 0.096, 0.065]}
          at={[0.124, 0.16, 0.095]}
          material={m.screen}
          radius={0.003}
        />
        {/* Film magazine: twin rounded chambers with a connecting light-tight cassette. */}
        <Block size={[0.15, 0.135, 0.18]} at={[0, 0.316, 0.112]} material={m.body} radius={0.026} />
        {[-0.005, 0.157].map((z, i) => (
          <group key={z}>
            <Tube
              at={[0, 0.35, z]}
              axis="x"
              radius={0.092}
              length={0.157}
              material={m.body}
              segments={32}
            />
            {[-1, 1].map((side) => (
              <group key={side}>
                <Tube
                  at={[side * 0.081, 0.35, z]}
                  axis="x"
                  radius={0.073}
                  length={0.008}
                  material={m.dark}
                  segments={32}
                />
                <Tube
                  at={[side * 0.087, 0.35, z]}
                  axis="x"
                  radius={0.021}
                  length={0.007}
                  material={m.metal}
                  segments={16}
                />
              </group>
            ))}
            <Block
              size={[0.026, 0.013, 0.036]}
              at={[0.089, 0.31, z + 0.026 * (i ? -1 : 1)]}
              material={m.brass}
              radius={0.002}
            />
          </group>
        ))}
        {/* PL mount, lens barrel, geared focus/iris rings, and coated front element. */}
        <Tube
          at={[0, 0.161, -0.088]}
          radius={0.075}
          length={0.035}
          material={m.metal}
          segments={32}
        />
        <Tube
          at={[0, 0.161, -0.207]}
          radius={0.061}
          length={0.22}
          material={m.dark}
          segments={40}
        />
        {[-0.133, -0.193, -0.26].map((z, ring) => (
          <group key={z}>
            <Tube
              at={[0, 0.161, z]}
              radius={ring === 1 ? 0.067 : 0.065}
              length={0.025}
              material={ring === 2 ? m.marks : m.rubber}
              segments={40}
            />
          </group>
        ))}
        <LensGearTeeth material={m.dark} />
        <Tube
          at={[0, 0.161, -0.323]}
          radius={0.067}
          length={0.021}
          material={m.body}
          segments={40}
        />
        <Tube
          at={[0, 0.161, -0.335]}
          radius={0.055}
          length={0.003}
          material={m.glass}
          segments={40}
        />
        <Tube
          at={[0, 0.161, -0.338]}
          radius={0.016}
          length={0.002}
          material={m.dark}
          segments={24}
        />
        {/* Open matte box, separate flags and 15mm support rails. */}
        <group position={[0, 0.161, -0.369]}>
          <Block size={[0.227, 0.018, 0.07]} at={[0, 0.093, 0]} material={m.dark} radius={0.003} />
          <Block size={[0.227, 0.018, 0.07]} at={[0, -0.093, 0]} material={m.dark} radius={0.003} />
          {[-1, 1].map((side) => (
            <Block
              key={side}
              size={[0.018, 0.17, 0.07]}
              at={[side * 0.105, 0, 0]}
              material={m.dark}
              radius={0.003}
            />
          ))}
          <Block
            size={[0.249, 0.004, 0.113]}
            at={[0, 0.115, -0.026]}
            rotation={[-0.28, 0, 0]}
            material={m.body}
            radius={0.001}
          />
          {[-1, 1].map((side) => (
            <Block
              key={side}
              size={[0.004, 0.19, 0.087]}
              at={[side * 0.132, 0, -0.024]}
              rotation={[0, side * 0.35, 0]}
              material={m.body}
              radius={0.001}
            />
          ))}
        </group>
        {[-1, 1].map((side) => (
          <group key={side}>
            <Tube
              at={[side * 0.055, 0.043, -0.136]}
              radius={0.0075}
              length={0.56}
              material={m.metal}
            />
            <Tube
              at={[side * 0.055, 0.043, -0.419]}
              radius={0.009}
              length={0.008}
              material={m.dark}
            />
            <Block
              size={[0.027, 0.027, 0.026]}
              at={[side * 0.055, 0.052, -0.29]}
              material={m.body}
              radius={0.003}
            />
          </group>
        ))}
        <Block
          size={[0.158, 0.021, 0.045]}
          at={[0, 0.061, -0.29]}
          material={m.body}
          radius={0.004}
        />
        {/* Follow-focus wheel and arm. */}
        <Block
          size={[0.075, 0.021, 0.024]}
          at={[-0.091, 0.088, -0.188]}
          rotation={[0, 0, -0.6]}
          material={m.body}
          radius={0.003}
        />
        <Tube
          at={[-0.146, 0.111, -0.188]}
          axis="x"
          radius={0.034}
          length={0.018}
          material={m.rubber}
        />
        <Tube
          at={[-0.158, 0.111, -0.188]}
          axis="x"
          radius={0.029}
          length={0.008}
          material={m.metal}
        />
        <Block
          size={[0.005, 0.016, 0.004]}
          at={[-0.164, 0.124, -0.188]}
          material={m.red}
          radius={0.001}
        />
        {/* Handle sits forward of the magazine; articulated optical viewfinder at camera right. */}
        {[-0.054, 0.07].map((z) => (
          <Block
            key={z}
            size={[0.031, 0.065, 0.025]}
            at={[0, 0.302, z]}
            material={m.metal}
            radius={0.004}
          />
        ))}
        <Block
          size={[0.035, 0.025, 0.196]}
          at={[0, 0.342, -0.002]}
          material={m.rubber}
          radius={0.009}
        />
        <Block
          size={[0.1, 0.022, 0.03]}
          at={[0.155, 0.271, 0.032]}
          material={m.metal}
          radius={0.004}
        />
        <Block
          size={[0.056, 0.052, 0.137]}
          at={[0.196, 0.293, 0.061]}
          material={m.body}
          radius={0.009}
        />
        <Tube at={[0.196, 0.293, 0.146]} radius={0.034} length={0.043} material={m.rubber} />
        <Tube at={[0.196, 0.293, 0.17]} radius={0.024} length={0.004} material={m.glass} />
        <Tube
          at={[0.128, 0.214, -0.004]}
          axis="x"
          radius={0.011}
          length={0.008}
          material={m.red}
          segments={16}
        />
        {[-1, 1].flatMap((side) =>
          [-0.012, 0.13].flatMap((z) =>
            [0.078, 0.225].map((y) => (
              <Tube
                key={`${side}-${z}-${y}`}
                at={[side * 0.117, y, z]}
                axis="x"
                radius={0.0045}
                length={0.006}
                material={m.metal}
                segments={8}
              />
            )),
          ),
        )}
        {[0, 1, 2, 3, 4].map((i) => (
          <Block
            key={i}
            size={[0.005, 0.052, 0.005]}
            at={[-0.115, 0.15, 0.005 + i * 0.021]}
            material={m.rubber}
            radius={0.001}
          />
        ))}
      </group>
    </group>
  );
}

// Shared static prop construction; both instances own and dispose their materials.
export { Block, Tube, Strut, useMaterials };
