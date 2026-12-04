'use client';
import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TexturePool } from '@/lib/world/texture-pool.mjs';
const loader = new THREE.TextureLoader();
export const worldTextures = new TexturePool<THREE.Texture>(async (url) => {
  const t = await loader.loadAsync(url);
  t.userData.sourceURL=url;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  const image = t.image as { width: number; height: number };
  return { value: t, bytes: (image.width * image.height * 4 * 4) / 3 };
});
export function primeTexture(url: string, gl: THREE.WebGLRenderer) {
  const h = worldTextures.acquire(url);
  return h.promise
    .then((t) => {
      gl.initTexture(t);
      t.userData.gpuReady = true;
      return t;
    })
    .finally(h.release);
}
export function useWorldTexture(url: string, enabled = true) {
  const { gl } = useThree();
  const [texture, setTexture] = useState<THREE.Texture | null>(() =>
    enabled ? worldTextures.peek(url) : null,
  );
  useEffect(() => {
    if (!enabled) {
      setTexture(null);
      return;
    }
    setTexture(worldTextures.peek(url));
    let active = true;
    const h = worldTextures.acquire(url);
    h.promise.then(
      (t) => {
        if (active) {
          gl.initTexture(t);
          t.userData.gpuReady = true;
          setTexture(t);
        }
      },
      () => {
        if (active) setTexture(null);
      },
    );
    return () => {
      active = false;
      h.release();
    };
  }, [url, enabled, gl]);
  return texture;
}
