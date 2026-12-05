'use client';
import { Suspense, useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useTexture } from '@react-three/drei/core/Texture.js';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  groundHeight,
  seeded,
  WORLD_PERIOD,
  wrap,
  trailPoint,
  pathZ,
} from '@/lib/world/terrain.mjs';
import { useWorldQuality } from './WorldQuality';
import { WorldMaterialDetail } from './WorldMaterialDetail';
import { siteClear } from '@/lib/world/layout.mjs';
import { trailRocks, aboutRocks, fixedRocks } from '@/lib/world/navigation.mjs';
import type { WorldProps } from './types';

function makeTerrain(offset = 0) {
  const g = new THREE.PlaneGeometry(144, 360, 96, 180);
  g.rotateX(-Math.PI / 2);
  g.translate(72 + offset, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundHeight(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}
function GroundDetail({ material }: { material: THREE.MeshStandardMaterial }) {
  const quality = useWorldQuality();
  const maps = useTexture([
    ...['color', 'normal', 'roughness'].map(
      (kind) => '/world/rocky-trail-v2-' + kind + (quality.mobile ? '-mobile' : '') + '.webp',
    ),
  ]);
  useEffect(() => {
    maps.forEach((t, i) => {
      t.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(72, 180);
      t.anisotropy = 8;
      t.needsUpdate = true;
    });
    [material.map, material.normalMap, material.roughnessMap] = maps;
    material.needsUpdate = true;
  }, [maps, material]);
  return null;
}
function Ground({ world, details }: Pick<WorldProps, 'world'> & { details: boolean }) {
  const tiles = useRef<THREE.Group>(null);
  const tileMeshes = useRef<THREE.Mesh[]>([]),
    chunkRef = useRef(Infinity);
  const maps = useTexture([
    '/world/rocky-trail-v2-color-fast.webp',
    '/world/rocky-trail-v2-normal-fast.webp',
    '/world/rocky-trail-v2-roughness-fast.webp',
  ]);
  const geometries = useMemo(() => [-144, 0, 144].map(makeTerrain), []);
  const periodic = useMemo(() => makeTerrain(144), []);
  useFrame(() => {
    const x = world.current.position.x,
      chunk = x > -95 && x < 100 ? Infinity : Math.floor(x / 144);
    if (chunk === chunkRef.current) return;
    chunkRef.current = chunk;
    tileMeshes.current.forEach((mesh, i) => {
      mesh.geometry = chunk === Infinity ? geometries[i] : periodic;
      mesh.position.x = chunk === Infinity ? 0 : (chunk - 2 + i) * 144;
    });
  });
  const material = useMemo(() => {
    const textures = maps.map((t) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(72, 180);
      c.anisotropy = 8;
      c.needsUpdate = true;
      return c;
    });
    textures[0].colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({
      transparent: true,
      map: textures[0],
      normalMap: textures[1],
      roughnessMap: textures[2],
      roughness: 0.96,
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: '#ffffff',
    });
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 groundPosition;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\ngroundPosition=(modelMatrix*vec4(transformed,1.)).xyz;',
        );
      shader.fragmentShader =
        'varying vec3 groundPosition;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    float track=1.-smoothstep(.9,2.7,abs(groundPosition.z-5.*sin(groundPosition.x*6.283185/144.*2.)-3.*sin(groundPosition.x*6.283185/144.*3.)));
    float aboutS=groundPosition.x*${-trailPoint(0).dz}+groundPosition.z*${trailPoint(0).dx};
    float aboutSide=groundPosition.x*${trailPoint(0).dx}+groundPosition.z*${trailPoint(0).dz}-sin(aboutS*.11)*2.5;
    track=max(track,(1.-smoothstep(.8,1.7,abs(aboutSide)))*smoothstep(7.,11.,aboutS)*(1.-smoothstep(49.,53.,aboutS)));
    float grain=sin(groundPosition.x*.13+sin(groundPosition.z*.16))*.5+.5;
    diffuseColor.rgb*=mix(.88+grain*.08,1.08,track);
   `,
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=max(.93,roughnessFactor);',
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a *= 1.0-smoothstep(55.0,115.0,distance(groundPosition.xz,cameraPosition.xz));',
      );
    };
    return m;
  }, [maps]);
  return (
    <group ref={tiles}>
      {details && (
        <Suspense fallback={null}>
          <GroundDetail material={material} />
        </Suspense>
      )}
      {geometries.map((geometry, k) => (
        <mesh
          key={k}
          ref={(mesh) => {
            if (mesh) tileMeshes.current[k] = mesh;
          }}
          position={[0, -0.001, 0]}
          geometry={geometry}
          material={material}
          receiveShadow
        />
      ))}
    </group>
  );
}

type Item = {
  x: number;
  z: number;
  scale: number;
  yaw: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  sink?: number;
};
function Instances({
  geometry,
  material,
  items,
  world,
  shadow = true,
  fixed = false,
  viewDistance = 100,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  items: Item[];
  world: WorldProps['world'];
  shadow?: boolean;
  fixed?: boolean;
  viewDistance?: number;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const last = useRef({ x: Infinity, z: Infinity });
  useLayoutEffect(() => {
    mesh.current?.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }, []);
  useFrame(() => {
    const { x, z } = world.current.position;
    if (Math.hypot(x - last.current.x, z - last.current.z) < 0.1) return;
    last.current = { x, z };
    let count = 0;
    items.forEach((p) => {
      const px = fixed ? p.x : x + wrap(p.x - x);
      if (Math.hypot(px - x, p.z - z) > viewDistance) return;
      if (!fixed && !siteClear(px, p.z, Math.min(1.1, p.scale * 1.4))) return;
      dummy.position.set(px, groundHeight(px, p.z) - (p.sink ?? 0.05) * p.scale, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(
        p.scale * (p.scaleX ?? 1),
        p.scale * (p.scaleY ?? 1),
        p.scale * (p.scaleZ ?? 1),
      );
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(count++, dummy.matrix);
    });
    if (mesh.current) {
      mesh.current.count = count;
      mesh.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, items.length]}
      castShadow={shadow}
      receiveShadow
      frustumCulled={false}
    />
  );
}
function Vegetation({ world }: Pick<WorldProps, 'world'>) {
  const { scene } = useGLTF('/world/vegetation-fast.glb');
  const wind = useRef<THREE.IUniform[]>([]);
  useFrame(() => {
    for (const u of wind.current) u.value = world.current.time;
  });
  const entries = useMemo(() => {
    const output: { mesh: THREE.Mesh; items: Item[] }[] = [];
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const name = o.name.split('_')[0],
        rand = seeded(name === 'joshua-tree' ? 73 : name === 'sagebrush' ? 29 : 34 + o.name.length);
      const count =
        name === 'joshua-tree' ? 23 : name === 'sagebrush' ? 48 : name === 'saguaro' ? 0 : 18;
      const items = Array.from({ length: count }, (_, i) => ({
        x: rand() * 144,
        z: i % 3 === 0 ? 5 + rand() * 65 : -5.5 - rand() * 65,
        scale: name === 'joshua-tree' ? 0.65 + rand() * 0.5 : 0.35 + rand() * 0.65,
        yaw: rand() * Math.PI * 2,
      }));
      for (const item of items) {
        if (Math.abs(item.z - pathZ(item.x)) < 3.2)
          item.z = pathZ(item.x) + (item.z >= 0 ? 3.5 : -3.5);
      }
      for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
        const m = material as THREE.MeshStandardMaterial;
        if (m.alphaTest > 0) {
          m.emissive.set('#52613c');
          m.emissiveIntensity = 0.025;
          m.onBeforeCompile = (shader) => {
            const u = { value: 0 };
            wind.current.push(u);
            shader.uniforms.windTime = u;
            shader.vertexShader =
              'uniform float windTime;\n' +
              shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\n transformed.x += sin(windTime*1.4+transformed.y*2.2)*.018*smoothstep(.15,2.0,transformed.y);',
              );
          };
        }
      }
      output.push({ mesh: o, items });
    });
    return output;
  }, [scene]);
  return (
    <>
      <Suspense fallback={null}>
        <WorldMaterialDetail scene={scene} kind="vegetation" />
      </Suspense>
      {entries.map(({ mesh, items }) => (
        <Instances
          key={mesh.uuid}
          geometry={mesh.geometry}
          material={mesh.material}
          items={items}
          world={world}
          shadow={mesh.name.startsWith('joshua')}
        />
      ))}
    </>
  );
}
function Boulders({ world }: Pick<WorldProps, 'world'>) {
  const { scene } = useGLTF('/world/boulder-fast.glb');
  const mesh = useMemo(() => {
    let m: THREE.Mesh | undefined;
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) m = o;
    });
    return m!;
  }, [scene]);
  const { scene: lowScene } = useGLTF('/world/boulder-small-lod.glb');
  const low = useMemo(() => {
    let geometry: THREE.BufferGeometry | undefined;
    lowScene.traverse((o) => {
      if (o instanceof THREE.Mesh) geometry = o.geometry;
    });
    return geometry!;
  }, [lowScene]);
  const items = trailRocks;
  return (
    <>
      <Suspense fallback={null}>
        <WorldMaterialDetail scene={scene} kind="boulder" />
      </Suspense>
      <Instances geometry={low} material={mesh.material} items={items} world={world} />
      <Instances
        geometry={mesh.geometry}
        material={mesh.material}
        items={fixedRocks}
        world={world}
        fixed
        viewDistance={72}
      />
    </>
  );
}
function Cliffs({ world }: Pick<WorldProps, 'world'>) {
  const groups = useRef<THREE.Group[]>([]),
    lastX = useRef(Infinity);
  const { scene } = useGLTF('/world/cliff-fast.glb');
  const formations = useMemo(
    () =>
      [
        { x: -20, z: -30, scale: 1.15 },
        { x: -36, z: 18, scale: 0.8 },
        { x: -43, z: 42, scale: 0.85 },
        { x: 18, z: -39, scale: 1.4 },
        { x: 63, z: -29, scale: 1 },
        { x: 102, z: -48, scale: 1.6 },
        { x: 38, z: 34, scale: 1.25 },
        { x: 100, z: 29, scale: 0.9 },
      ].map((p) => {
        const object = scene.clone(true);
        object.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        const bounds = new THREE.Box3().setFromObject(object),
          extent = bounds.getSize(new THREE.Vector3());
        return {
          ...p,
          object,
          radius: (Math.hypot(extent.x, extent.z) * p.scale) / 2,
          yaw: Math.atan2(0, pathZ(p.x) - p.z),
        };
      }),
    [scene],
  );
  useFrame(() => {
    const x = world.current.position.x;
    if (Math.abs(x - lastX.current) < 2) return;
    lastX.current = x;
    formations.forEach((p, i) => {
      const px = x + wrap(p.x - x);
      let z = p.z;
      for (let j = 0; j < 45 && !siteClear(px, z, p.radius); j++) z += Math.sign(p.z || 1) * 4;
      groups.current[i]?.position.set(px, groundHeight(px, z) - 4.8 * p.scale, z);
    });
  });
  return (
    <>
      <Suspense fallback={null}>
        <WorldMaterialDetail scene={scene} kind="cliff" />
      </Suspense>
      {formations.map((p, i) => (
        <primitive
          key={p.x}
          object={p.object}
          ref={(o: THREE.Group) => {
            if (o) groups.current[i] = o;
          }}
          position={[p.x, groundHeight(p.x, p.z) - 4.8 * p.scale, p.z]}
          rotation={[0, p.yaw, 0]}
          scale={p.scale}
        />
      ))}
    </>
  );
}
function TrailEdges({ world }: Pick<WorldProps, 'world'>) {
  const { scene } = useGLTF('/world/boulder-fast.glb');
  const material = useMemo(() => {
    let m: THREE.Material | THREE.Material[] | undefined;
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) m = o.material;
    });
    return m!;
  }, [scene]);
  const geometry = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) * 1.1, p.getY(i) * 0.55, p.getZ(i) * 0.85);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const items = useMemo(() => {
    const r = seeded(93),
      result: Item[] = [];
    for (let s = -44; s < 152; s += 0.75) {
      const p = trailPoint(s);
      for (const side of [-1, 1]) {
        if (r() < 0.18) continue;
        const offset = side * (1.45 + r() * 0.7);
        result.push({
          x: p.x - p.dz * offset,
          z: p.z + p.dx * offset,
          scale: 0.035 + r() * 0.08,
          yaw: r() * 6.28,
        });
      }
    }
    return result;
  }, []);
  return (
    <Instances geometry={geometry} material={material} items={items} world={world} shadow={false} />
  );
}
export function DesertTerrain(p: WorldProps & { details: boolean }) {
  return (
    <>
      <Ground world={p.world} details={p.details} />
      {p.details && (
        <>
          <Suspense fallback={null}>
            <TrailEdges world={p.world} />
            <Boulders world={p.world} />
          </Suspense>
          <Suspense fallback={null}>
            <Cliffs world={p.world} />
          </Suspense>
          <Suspense fallback={null}>
            <Vegetation world={p.world} />
          </Suspense>
        </>
      )}
    </>
  );
}
