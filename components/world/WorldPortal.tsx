'use client';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import { useFBO } from '@react-three/drei/core/Fbo.js';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { useWorldQuality } from './WorldQuality';
import { createWorldGlow } from './WorldGlow';
import { EntranceDoor, worldViewMaterial } from './EntranceDoor';
import { doorPosition, entranceBasis, entranceView } from '@/lib/world/entrance.mjs';
import type { WorldProps } from './types';
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}
function StudioLights() {
  const quality = useWorldQuality();
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(doorPosition[0], 1.4, doorPosition[2]);
    return o;
  }, []);
  const n = entranceBasis.forward,
    r = entranceBasis.right;
  return (
    <>
      <primitive object={target} />
      <ambientLight intensity={1.1} />
      <hemisphereLight args={['#ffffff', '#c9d4e4', 1.2]} />
      <directionalLight
        position={[doorPosition[0] - n[0] * 4 - r[0] * 3, 6, doorPosition[2] - n[2] * 4 - r[2] * 3]}
        target={target}
        intensity={3.8}
        color="#ffffff"
        castShadow
        shadow-mapSize={[quality.shadowSize, quality.shadowSize]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={4}
        shadow-camera-bottom={-3}
        shadow-camera-near={0.1}
        shadow-camera-far={18}
        shadow-bias={-0.0001}
        shadow-normalBias={0.008}
        shadow-radius={3}
      />
      <directionalLight
        position={[doorPosition[0] - n[0] * 2 + r[0] * 4, 3, doorPosition[2] - n[2] * 2 + r[2] * 4]}
        target={target}
        intensity={1.3}
        color="#e9f2ff"
      />
    </>
  );
}
export function WorldPortal({
  mode,
  world,
  timeOfDay,
  onReady,
  onEnter,
  ready,
  children,
}: {
  mode: WorldProps['mode'];
  timeOfDay: WorldProps['timeOfDay'];
  world: WorldProps['world'];
  onReady: () => void;
  onEnter: () => void;
  ready: boolean;
  children: ReactNode;
}) {
  const { gl, scene, camera, size } = useThree();
  const quality = useWorldQuality();
  const landscape = useMemo(() => {
    const s = new THREE.Scene();
    s.background = new THREE.Color('#c9d7de');
    return s;
  }, []);
  const target = useFBO(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: true,
    samples: quality.samples,
  });
  const glow = useMemo(createWorldGlow, []);
  const material = useMemo(() => worldViewMaterial(target.texture), [target.texture]);
  const output = useMemo(() => {
    const s = new THREE.Scene();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    mesh.frustumCulled = false;
    s.add(mesh);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    camera.position.z = 1;
    return { scene: s, camera, mesh };
  }, [material]);
  const [assets, setAssets] = useState(false);
  const assetsReady = useCallback(() => setAssets(true), []);
  const warmed = useRef(false),
    bufferSize = useMemo(() => new THREE.Vector2(), []);
  useEffect(
    () => () => {
      material.dispose();
      glow.dispose();
      output.mesh.geometry.dispose();
    },
    [material, output],
  );
  useFrame(() => {
    gl.getDrawingBufferSize(bufferSize);
    if (target.width !== bufferSize.x || target.height !== bufferSize.y)
      target.setSize(bufferSize.x, bufferSize.y);
    material.uniforms.resolution.value.copy(bufferSize);
    const entering = mode === 'portfolio' || mode === 'entering';
    const inside =
      !entering ||
      entranceView(world.current.entrance, size.width, size.height, world.current.portal).inside;
    // Demand-rendered homepage frames also warm newly mounted geometry/maps.
    // Freezing the first buffer left their first GPU upload until the door opened.
    if (assets) {
      gl.setRenderTarget(target);
      gl.clear();
      gl.render(landscape, camera);
      if (process.env.NODE_ENV === 'development') {
        const el = document.querySelector('.world-canvas') as HTMLElement | null;
        if (el) {
          el.dataset.worldDraws = String(gl.info.render.calls);
          el.dataset.worldTriangles = String(gl.info.render.triangles);
          el.dataset.worldTextures = String(gl.info.memory.textures);
          el.dataset.renderDpr = gl.getPixelRatio().toFixed(2);
        }
      }
      if (timeOfDay === 'night') glow.render(gl, target.texture, bufferSize.x, bufferSize.y);
      material.uniforms.bloomMap.value = glow.texture;
      material.uniforms.bloomStrength.value = timeOfDay === 'night' ? 0.16 : 0;
      gl.setRenderTarget(null);
      if (!warmed.current) {
        warmed.current = true;
        onReady();
      }
    }
    // The exact same landscape buffer and output shader fill both the aperture
    // and the screen after crossing. Exposure, framing and animation never swap.
    gl.setRenderTarget(null);
    if (inside && warmed.current) gl.render(output.scene, output.camera);
    else gl.render(scene, camera);
  }, 1);
  return (
    <>
      <StudioLights />
      <EntranceDoor
        mode={mode}
        world={world}
        ready={ready}
        onEnter={onEnter}
        viewMaterial={material}
      />
      {createPortal(
        <Suspense fallback={null}>
          {children}
          <Ready onReady={assetsReady} />
        </Suspense>,
        landscape,
        {
          camera,
          events: {
            enabled: mode !== 'portfolio' && mode !== 'entering',
            priority: 0,
          },
        },
      )}
    </>
  );
}
