'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei/web/Html.js';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldTexture, primeTexture } from '@/hooks/useWorldTexture';
import { printOccludes } from '@/lib/world/occlusion.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
import { plaqueLayout } from '@/lib/world/typeset.mjs';
import { captionSite } from '@/lib/world/layout.mjs';
import { createPhotoGeometry, coverPhotoUV } from '@/lib/world/frame-geometry.mjs';
import { frameStyle } from '@/lib/world/frame-style.mjs';
import { useWorldQuality } from './WorldQuality';
import { ArtFrame } from './ArtFrame';
import { ArtPlaque } from './ArtPlaque';
import type { Frame } from '@/lib/world/stops';
import type { WorldPresentation, WorldProps } from './types';
type Slide = {
  preview: string;
  full: string;
  index: number;
  title: string;
  copy: string;
};
export function WorldPrint({
  frame,
  preview,
  full,
  label,
  world,
  onInspect,
  active = true,
  galleryIndex,
  film = false,
  caption = '',
  identity = full,
  timeOfDay = 'sunset',
  slides,
  showPlaque = true,
  onReady,
  onSign,
}: {
  frame: Frame;
  preview: string;
  full: string;
  label: string;
  world: WorldProps['world'];
  onInspect: (index?: number) => void;
  active?: boolean;
  galleryIndex?: number;
  film?: boolean;
  caption?: string;
  mounted?: boolean;
  identity?: string;
  timeOfDay?: WorldProps['timeOfDay'];
  slides?: Slide[];
  showPlaque?: boolean;
  onReady?: () => void;
  onSign?: (s: Omit<WorldPresentation, 'id' | 'kind' | 'zoom' | 'panX' | 'panY'>) => void;
}) {
  const quality = useWorldQuality();
  const { gl, camera } = useThree(),
    group = useRef<THREE.Group>(null),
    [hover, setHover] = useState(false),
    [near, setNear] = useState(false),
    [high, setHigh] = useState(false),
    [slide, setSlide] = useState(0),
    lastCycle = useRef(0),
    displayed = useRef(slides?.[0]?.index),
    style = useMemo(() => frameStyle(identity), [identity]),
    photoGeometry = useMemo(
      () => createPhotoGeometry(frame.width, frame.height, identity),
      [frame.width, frame.height, identity],
    ),
    overlayGeometry = useMemo(() => photoGeometry.clone(), [photoGeometry]);
  useEffect(
    () => () => {
      photoGeometry.dispose();
      overlayGeometry.dispose();
    },
    [photoGeometry, overlayGeometry],
  );
  const current = slides?.[slide] ?? {
      preview,
      full,
      index: galleryIndex,
      title: label,
      copy: caption,
    },
    low = useWorldTexture(current.preview, active),
    detail = useWorldTexture(current.full, active && high),
    map = detail || low;
  const next = slides?.[(slide + 1) % slides.length];
  useWorldTexture(next?.full ?? current.full, active && high && !!slides);
  const video = useRef<HTMLVideoElement | null>(null),
    [videoMap, setVideoMap] = useState<THREE.VideoTexture | null>(null),
    videoState = useRef('');
  useEffect(() => {
    if (!film || !near) return;
    const v = document.createElement('video');
    v.src = '/world/projects/leatherman.mp4';
    v.playsInline = true;
    v.muted = true;
    v.preload = 'metadata';
    video.current = v;
    const t = new THREE.VideoTexture(v);
    t.colorSpace = THREE.SRGBColorSpace;
    setVideoMap(t);
    v.onerror = () => {
      world.current.videoFailed = true;
    };
    v.onended = () => {
      if (world.current.mediaPlayback) {
        world.current.mediaPlayback.playing = false;
        world.current.mediaPlayback.ended = true;
      }
    };
    return () => {
      v.pause();
      v.removeAttribute('src');
      v.load();
      t.dispose();
      video.current = null;
      setVideoMap(null);
    };
  }, [film, near, world]);
  const base = useMemo(() => photoMaterial(), []),
    overlay = useMemo(() => photoMaterial(), []),
    baseMesh = useRef<THREE.Mesh>(null),
    overMesh = useRef<THREE.Mesh>(null),
    fade = useRef(0),
    baseMap = useRef<THREE.Texture | null>(null),
    newMap = useRef<THREE.Texture | null>(null),
    visibility = useRef(1),
    body = useMemo(() => new THREE.Vector3(), []);
  useEffect(
    () => () => {
      base.dispose();
      overlay.dispose();
    },
    [base, overlay],
  );
  useEffect(() => {
    if (
      map &&
      [current.preview, current.full].includes(map.userData.sourceURL) &&
      map !== newMap.current &&
      map !== baseMap.current
    ) {
      if (!baseMap.current) {
        baseMap.current = map;
        base.map = map;
        base.needsUpdate = true;
      } else {
        newMap.current = map;
        overlay.map = map;
        overlay.needsUpdate = true;
        fade.current = 0;
      }
      displayed.current = current.index;
    }
  }, [map, current.index, current.preview, current.full, base, overlay]);
  useFrame((_, delta) => {
    if (map?.userData.gpuReady) {
      onReady?.();
      if (world.current.guideMediaKey === current.full)
        world.current.guideMediaReady = current.full;
    }
    if (baseMesh.current) baseMesh.current.visible = !!baseMap.current;
    if (overMesh.current) overMesh.current.visible = false;
    const dt = Math.min(delta, 0.05),
      w = world.current,
      p = w.position,
      d = Math.hypot(p.x - frame.center[0], p.z - frame.center[2]),
      presented = w.presentation?.key === current.full,
      night = timeOfDay === 'night';
    const guidedSlide = slides?.findIndex((s) => s.full === w.guideMediaKey) ?? -1;
    if (guidedSlide >= 0 && guidedSlide !== slide) setSlide(guidedSlide);
    if (slides && slides.length > 1 && guidedSlide < 0) {
      const requested = slides.findIndex((s) => s.index === w.presentation?.workIndex);
      if (requested >= 0 && requested !== slide) setSlide(requested);
      if (hover || requested >= 0 || presented || !active) lastCycle.current = w.time;
      else if (w.time - lastCycle.current > 6) {
        setSlide((s) => (s + 1) % slides.length);
        lastCycle.current = w.time;
      }
    }
    if (galleryIndex !== undefined && active && d < 19) {
      w.visitedGallery ??= new Set();
      w.visitedGallery.add(galleryIndex);
    }
    const isNear = active && d < 19;
    if (isNear !== near) setNear(isNear);
    const wants = active && (presented || (!quality.mobile && d < 22));
    if (wants !== high) setHigh(wants);
    const v = video.current,
      play = w.mediaPlayback?.key === current.full ? w.mediaPlayback : null,
      state = play ? String(play.playing) + String(play.muted) : 'off';
    if (v && state !== videoState.current) {
      videoState.current = state;
      if (play?.playing) {
        v.muted = play.muted;
        v.play().catch(() => {
          v.muted = true;
          v.play().catch(() => {
            w.videoFailed = true;
          });
        });
      } else v.pause();
    }
    const movie = v && v.readyState >= 2 && v.currentTime > 0 && play ? videoMap : null;
    if (movie) {
      base.map = movie;
      base.needsUpdate = baseMap.current !== movie;
      baseMap.current = movie;
    } else if (baseMap.current === videoMap && map) {
      base.map = map;
      baseMap.current = map;
      base.needsUpdate = true;
    }
    if (newMap.current) {
      fade.current = Math.min(1, fade.current + dt * 1.5);
      if (fade.current === 1) {
        baseMap.current = newMap.current;
        base.map = newMap.current;
        base.needsUpdate = true;
        newMap.current = null;
      }
    }
    body.set(p.x, groundHeight(p.x, p.z) + 1.05, p.z);
    const occluded = !presented && printOccludes(camera.position, body, frame),
      nearLens = !!w.presentation && !presented && camera.position.distanceTo(body) < 2,
      target = occluded || nearLens ? 0 : 1;
    visibility.current = THREE.MathUtils.damp(visibility.current, target, 10, dt);
    base.opacity = visibility.current;
    overlay.opacity = 0;
    const blend = base.userData.photoBlend;
    blend.photoB.value = newMap.current ?? baseMap.current;
    blend.photoMix.value = newMap.current ? fade.current : 0;
    const bb = photoGeometry.boundingBox!,
      gw = bb.max.x - bb.min.x,
      gh = bb.max.y - bb.min.y;
    const cropA = textureCrop(baseMap.current, gw, gh),
      cropB = textureCrop(newMap.current, gw, gh);
    blend.photoCrop.value.set(cropB[0] / cropA[0], cropB[1] / cropA[1]);
    if (baseMesh.current) baseMesh.current.visible = !!baseMap.current;
    if (overMesh.current) overMesh.current.visible = false;
    fitMesh(baseMesh.current, baseMap.current, frame.width, frame.height);
    fitMesh(overMesh.current, newMap.current, frame.width, frame.height);
    if (group.current) group.current.visible = active && d < 105 && visibility.current > 0.015;
    if (process.env.NODE_ENV === 'development' && hover) {
      const el = document.querySelector('.world-canvas') as HTMLElement | null;
      if (el) {
        el.dataset.hoveredArt = identity;
        el.dataset.artSource = baseMap.current?.userData.sourceURL ?? '';
        el.dataset.artSlide = String(displayed.current ?? '');
      }
    }
  });
  useEffect(
    () => () => {
      if (world.current.hoveredArt === identity) world.current.hoveredArt = undefined;
    },
    [world, identity],
  );
  useEffect(() => {
    if (hover) primeTexture(current.full, gl).catch(() => {});
  }, [hover, current.full, gl]);
  const bounds = {
      width: frame.outerWidth ?? frame.width + 0.4,
      height: frame.outerHeight ?? frame.height + 0.4,
    },
    right = [Math.cos(frame.yaw), -Math.sin(frame.yaw)],
    plate = captionSite(frame),
    localPlate = {
      x: (plate.x - frame.center[0]) * right[0] + (plate.z - frame.center[2]) * right[1],
      z: 0.8,
      y: plate.y - frame.center[1],
    },
    legs = [-Math.min(frame.width * 0.3, 1.35), Math.min(frame.width * 0.3, 1.35)],
    inspect = () => onInspect(displayed.current);
  return (
    <group
      ref={group}
      position={frame.center}
      rotation={[0, frame.yaw, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
        world.current.hoveredArt = identity;
        document.body.style.cursor = 'zoom-in';
      }}
      onPointerOut={() => {
        setHover(false);
        if (world.current.hoveredArt === identity) world.current.hoveredArt = undefined;
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        inspect();
      }}
    >
      <ArtFrame
        width={frame.width}
        height={frame.height}
        identity={identity}
        night={timeOfDay === 'night'}
        detailed={near}
        loaded={!!map}
      />
      {legs.map((x) => {
        const wx = frame.center[0] + Math.cos(frame.yaw) * x,
          wz = frame.center[2] - Math.sin(frame.yaw) * x,
          bottom = groundHeight(wx, wz) - frame.center[1],
          top = -frame.height / 2 + 0.15;
        return (
          <group key={x}>
            <mesh position={[x, (bottom + top) / 2, -0.11]} castShadow>
              <boxGeometry args={[0.065, top - bottom, 0.1]} />
              <meshStandardMaterial color="#3f4037" metalness={0.7} roughness={0.55} />
            </mesh>
            <mesh position={[x, bottom + 0.025, -0.11]} receiveShadow>
              <boxGeometry args={[0.3, 0.05, 0.42]} />
              <meshStandardMaterial color="#504e3f" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
      <mesh ref={baseMesh} position={[0, 0, 0.014]} material={base} geometry={photoGeometry} />
      <mesh ref={overMesh} position={[0, 0, 0.016]} material={overlay} geometry={overlayGeometry} />
      {showPlaque && (
        <ArtPlaque
          position={[localPlate.x, localPlate.y, localPlate.z]}
          width={2.7}
          typeScale={1.8}
          visible={near}
          onHover={(value) => {
            world.current.hoveredArt = value ? identity : undefined;
          }}
          kicker="TEDDY BANKER / PHOTOGRAPHY"
          title={current.title}
          body={current.copy}
          footer="LOOK CLOSER / INSPECT THE FRAME"
          onInspect={() => {
            if (!onSign) {
              inspect();
              return;
            }
            const l = plaqueLayout({
              kicker: 'TEDDY BANKER / PHOTOGRAPHY',
              title: current.title,
              body: current.copy,
              footer: 'LOOK CLOSER / INSPECT THE FRAME',
              width: 2.7,
              typeScale: 1.8,
            });
            onSign({
              key: 'caption:' + identity,
              label: current.title,
              category: 'sign',
              frame: {
                center: [plate.x, plate.y + 0.3 + l.height / 2, plate.z],
                normal: frame.normal,
                yaw: frame.yaw,
                width: 2.9,
                height: l.height + 0.1,
              },
            });
          }}
        />
      )}
      {near && !world.current.presentation && (
        <Html position={[0, 0, 0.18]} center zIndexRange={[7, 0]}>
          <button
            className={`art-inspect ${hover ? 'is-hovered' : ''}`}
            data-controls
            onMouseEnter={() => {
              setHover(true);
              world.current.hoveredArt = identity;
            }}
            onMouseLeave={() => {
              setHover(false);
              world.current.hoveredArt = undefined;
            }}
            onFocus={() => {
              setHover(true);
              world.current.hoveredArt = identity;
            }}
            onBlur={() => {
              setHover(false);
              world.current.hoveredArt = undefined;
            }}
            onClick={(e) => {
              e.stopPropagation();
              inspect();
            }}
            aria-label={`Inspect ${current.title}`}
          >
            <span aria-hidden="true">↗</span> <span className="inspect-label">Inspect</span>
          </button>
        </Html>
      )}
    </group>
  );
}
function photoMaterial() {
  const m = new THREE.MeshBasicMaterial({ alphaHash: true, toneMapped: false });
  const blend = {
    photoB: { value: null as THREE.Texture | null },
    photoMix: { value: 0 },
    photoCrop: { value: new THREE.Vector2(1, 1) },
  };
  m.userData.photoBlend = blend;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, blend);
    s.fragmentShader =
      'uniform sampler2D photoB;uniform float photoMix;uniform vec2 photoCrop;\n' +
      s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
      vec4 sampleA=texture2D(map,vMapUv);
      #ifdef DECODE_VIDEO_TEXTURE
        sampleA=sRGBTransferEOTF(sampleA);
      #endif
      vec4 sampleB=texture2D(photoB,(vMapUv-.5)*photoCrop+.5);
      diffuseColor*=mix(sampleA,sampleB,photoMix);
    #endif`,
    );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\ngl_FragColor.a=0.0;',
    );
  };
  return m;
}
function textureCrop(map: THREE.Texture | null, w: number, h: number) {
  if (!map) return [1, 1];
  const im = map.image as {
      width?: number;
      height?: number;
      videoWidth?: number;
      videoHeight?: number;
    },
    a = (im.videoWidth || im.width || 1) / (im.videoHeight || im.height || 1);
  return [Math.min(1, w / h / a), Math.min(1, a / (w / h))];
}
function fitMesh(mesh: THREE.Mesh | null, map: THREE.Texture | null, w: number, h: number) {
  if (!mesh || !map) return;
  const image = map.image as {
      width?: number;
      height?: number;
      videoWidth?: number;
      videoHeight?: number;
    },
    aspect = (image.videoWidth || image.width || 1) / (image.videoHeight || image.height || 1);
  if (mesh.userData.map !== map || mesh.userData.aspect !== aspect) {
    coverPhotoUV(mesh.geometry, w, h, aspect);
    mesh.userData.map = map;
    mesh.userData.aspect = aspect;
  }
}
