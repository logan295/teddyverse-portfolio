'use client';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { Html } from '@react-three/drei/web/Html.js';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { BroncoWheels } from './BroncoWheels';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { broncoSite } from '@/lib/world/layout.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
function shootDecal() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 768;
  const g = c.getContext('2d')!;
  g.fillStyle = '#073367';
  g.beginPath();
  g.ellipse(512, 190, 245, 105, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#f5f5ec';
  g.lineWidth = 9;
  g.stroke();
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = 'italic 600 154px "Snell Roundhand", "Apple Chancery", cursive';
  g.fillText('Ford', 512, 237);
  g.font = '500 110px Arial, sans-serif';
  g.fillText('Google Maps', 512, 465);
  g.font = '34px Arial, sans-serif';
  g.fillText('TAKING STREET VIEW', 512, 582);
  g.fillText('OFF-ROAD', 512, 629);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function pegmanDecal() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffcb38';
  g.beginPath();
  g.arc(128, 73, 48, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.roundRect(89, 136, 78, 155, 25);
  g.fill();
  g.strokeStyle = '#ffcb38';
  g.lineWidth = 29;
  g.lineCap = 'round';
  for (const [a, b, c, d] of [
    [95, 163, 57, 294],
    [161, 163, 199, 294],
    [108, 279, 99, 436],
    [148, 279, 157, 436],
  ]) {
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function BroncoSet({
  onInspect,
  interactive = true,
}: {
  onInspect?: () => void;
  interactive?: boolean;
}) {
  const { scene } = useGLTF('/models/ford-bronco-shoot-body.glb?v=4');
  const [hover, setHover] = useState(false);
  const resources = useMemo(() => {
    const object = scene.clone(true),
      paint: THREE.Mesh[] = [],
      materials: THREE.Material[] = [];
    object.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.castShadow = n.receiveShadow = true;
        const source = n.material as THREE.MeshStandardMaterial;
        if (/enamel/i.test(source.name)) {
          const m = new THREE.MeshPhysicalMaterial({
            color: '#9e1824',
            metalness: 0.22,
            roughness: 0.38,
            clearcoat: 0.48,
            clearcoatRoughness: 0.32,
          });
          m.onBeforeCompile = (shader) => {
            shader.vertexShader = shader.vertexShader
              .replace('#include <common>', '#include <common>\nvarying vec3 bodyLocal;')
              .replace('#include <begin_vertex>', '#include <begin_vertex>\nbodyLocal=position;');
            shader.fragmentShader = shader.fragmentShader
              .replace('#include <common>', '#include <common>\nvarying vec3 bodyLocal;')
              .replace(
                '#include <color_fragment>',
                '#include <color_fragment>\nfloat dust=(1.-smoothstep(.2,1.1,bodyLocal.y))*.34;dust*=.7+.3*sin(bodyLocal.z*19.+bodyLocal.y*37.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.23,.14),dust);',
              );
          };
          n.material = m;
          paint.push(n);
          materials.push(m);
        } else {
          const m = source.clone();
          if (/rubber/i.test(source.name)) {
            m.color.set('#141719');
            m.roughness = 0.9;
            m.metalness = 0;
          }
          if (/aluminium/i.test(source.name)) {
            m.color.set('#b6bbbc');
            m.metalness = 0.96;
            m.roughness = 0.23;
          }
          if (/frame/i.test(source.name)) {
            m.color.set('#202728');
            m.roughness = 0.57;
          }
          if (/glass/i.test(source.name)) {
            m.color.set('#263b42');
            m.metalness = 0.5;
            m.roughness = 0.12;
          }
          n.material = m;
          materials.push(m);
        }
      }
    });
    object.updateMatrixWorld(true);
    const texture = shootDecal(),
      pegman = pegmanDecal(),
      geometries: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1])
      for (const mesh of paint) {
        geometries.push(
          new DecalGeometry(
            mesh,
            new THREE.Vector3(side * 0.99, 0.93, 0.03),
            new THREE.Euler(0, (side * Math.PI) / 2, 0),
            new THREE.Vector3(1.02, 0.76, 0.45),
          ),
        );
        geometries.push(
          new DecalGeometry(
            mesh,
            new THREE.Vector3(side * 0.99, 1.04, -0.75),
            new THREE.Euler(0, (side * Math.PI) / 2, 0),
            new THREE.Vector3(0.25, 0.6, 0.45),
          ),
        );
      }
    return { object, texture, pegman, geometries, materials };
  }, [scene]);
  useEffect(
    () => () => {
      resources.texture.dispose();
      resources.pegman.dispose();
      resources.geometries.forEach((g) => g.dispose());
      resources.materials.forEach((m) => m.dispose());
    },
    [resources],
  );
  const { x, z, yaw } = broncoSite;
  return (
    <group
      position={[x, groundHeight(x, z) + 0.02, z]}
      rotation={[0, yaw, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onInspect?.();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'zoom-in';
        setHover(true);
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
        setHover(false);
      }}
    >
      <primitive object={resources.object} />
      <BroncoWheels />
      {interactive && (
        <Html center position={[0, 1.5, 0]} zIndexRange={[6, 0]}>
          <button
            className="bronco-inspect"
            data-controls
            style={{ opacity: hover ? 1 : 0 }}
            aria-label="Inspect shoot Bronco"
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            onClick={(e) => {
              e.stopPropagation();
              onInspect?.();
            }}
          >
            Look at Bronco
          </button>
        </Html>
      )}
      {resources.geometries.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial
            map={i % 2 ? resources.pegman : resources.texture}
            transparent
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-4}
            roughness={0.42}
            metalness={0.05}
          />
        </mesh>
      ))}
    </group>
  );
}
