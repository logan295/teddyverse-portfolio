'use client';
import { useEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei/core/Texture.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { galleryFrame } from '@/lib/world/layout.mjs';
import { frameAperture, createPhotoGeometry } from '@/lib/world/frame-geometry.mjs';
import { frameStyle } from '@/lib/world/frame-style.mjs';
import { photoTrailOrder } from '@/lib/story';

/** All 101 photographs remain physically present. Two merged low-detail draws
 * use a small atlas; nearby displays replace their own proxy with full detail. */
export function DistantGallery({ start, end }: { start: number; end: number }) {
  const texture = useTexture('/world/gallery-distance-atlas.webp');
  const resources = useMemo(() => {
    const pictures: THREE.BufferGeometry[] = [],
      frames: THREE.BufferGeometry[] = [];
    for (let stop = 0; stop < photoTrailOrder.length; stop++) {
      const index = photoTrailOrder[stop],
        f = galleryFrame(index),
        key = 'gallery:' + index,
        style = frameStyle(key);
      const art = createPhotoGeometry(f.width, f.height, key),
        uv = art.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          ((index % 11) * 100 + 2 + uv.getX(i) * 96) / 1100,
          1 - (Math.floor(index / 11) * 100 + 2 + (1 - uv.getY(i)) * 96) / 1000,
        );
      const outer = frameAperture(f.width + style.border * 2, f.height + style.border * 2, key);
      outer.holes.push(new THREE.Path(frameAperture(f.width, f.height, key).getPoints().reverse()));
      const rim = new THREE.ShapeGeometry(outer, 24),
        color = new THREE.Color(style.metal),
        colors = new Float32Array(rim.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) colors.set([color.r, color.g, color.b], i);
      rim.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      for (const g of [art, rim]) {
        g.setAttribute(
          'printStop',
          new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(stop), 1),
        );
        g.translate(0, 0, g === art ? 0.014 : 0.045);
        g.rotateY(f.yaw);
        g.translate(...f.center);
      }
      pictures.push(art);
      frames.push(rim);
    }
    const image = mergeGeometries(pictures),
      frame = mergeGeometries(frames);
    [...pictures, ...frames].forEach((g) => g.dispose());
    const range = { value: new THREE.Vector2(start, end) };
    const hook = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.residentRange = range;
      shader.vertexShader =
        'attribute float printStop; varying float stopID;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nstopID=printStop;',
        );
      shader.fragmentShader =
        'uniform vec2 residentRange; varying float stopID;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif(stopID>=residentRange.x&&stopID<residentRange.y)discard;',
        );
    };
    const artMat = new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    artMat.onBeforeCompile = (s) => {
      hook(s);
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=0.;',
      );
    };
    const rimMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.55,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    rimMat.onBeforeCompile = hook;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return { image, frame, artMat, rimMat, range };
  }, [texture]);
  resources.range.value.set(start, end);
  useEffect(
    () => () => {
      resources.image.dispose();
      resources.frame.dispose();
      resources.artMat.dispose();
      resources.rimMat.dispose();
    },
    [resources],
  );
  return (
    <>
      <mesh geometry={resources.image} material={resources.artMat} />
      <mesh geometry={resources.frame} material={resources.rimMat} />
    </>
  );
}
