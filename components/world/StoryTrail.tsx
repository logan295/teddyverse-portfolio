'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei/core/Texture.js';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AboutMedia } from './AboutMedia';
import { SeaEnding } from './SeaEnding';
import { aboutMediaFrame } from '@/lib/world/layout.mjs';
import { createPhotoGeometry, coverPhotoUV } from '@/lib/world/frame-geometry.mjs';
import { ArtFrame } from './ArtFrame';
import { plaqueLayout } from '@/lib/world/typeset.mjs';
import { aboutSignSite } from '@/lib/world/layout.mjs';
import { aboutPoint } from '@/lib/world/navigation.mjs';
import { groundHeight, trailPoint } from '@/lib/world/terrain.mjs';
import { aboutStops } from '@/lib/world/about';
import { storyChapters, photoStopDistance, GALLERY_END, photoTrailOrder } from '@/lib/story';
import { FilmCamera } from './FilmCamera';
import { DirectorsChair } from './DirectorsChair';
import { TrailLectern } from './TrailLectern';
import type { WorldProps, Journey } from './types';
type StoryProps = WorldProps & {
  details?: boolean;
  onJourney: (mode: Journey) => void;
  onSign: (
    p: Omit<import('./types').WorldPresentation, 'id' | 'kind' | 'zoom' | 'panX' | 'panY'>,
  ) => void;
};

function Wayside(props: {
  kicker: string;
  title: string;
  copy: string;
  footer: string;
  width?: number;
  onInspect?: () => void;
}) {
  return (
    <TrailLectern
      kicker={props.kicker}
      title={props.title}
      body={props.copy}
      footer={props.footer}
      width={props.width}
      typeScale={1.8}
      onInspect={props.onInspect}
    />
  );
}

export function FieldPrint({ src, width, height }: { src: string; width: number; height: number }) {
  const texture = useTexture(src),
    { gl } = useThree();
  const artGeometry = useMemo(() => createPhotoGeometry(width, height, src), [width, height, src]);
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=0.0;',
      );
    };
    return m;
  }, [texture]);
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    const image = texture.image as { width: number; height: number };
    coverPhotoUV(artGeometry, width, height, image.width / image.height);
    return () => {
      material.dispose();
      artGeometry.dispose();
    };
  }, [texture, gl, material, artGeometry, width, height]);
  return (
    <group>
      <group position={[0, 0.64 + height / 2, 0]}>
        <ArtFrame width={width} height={height} identity={src} />
      </group>
      {[-width * 0.34, width * 0.34].map((x) => (
        <mesh key={x} position={[x, 0.35, -0.06]} castShadow>
          <boxGeometry args={[0.055, 0.7, 0.07]} />
          <meshStandardMaterial color="#33372f" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.64 + height / 2, 0.014]} material={material} geometry={artGeometry} />
    </group>
  );
}

function StoryPost({ index, onSign }: { index: number; onSign: StoryProps['onSign'] }) {
  const item = aboutStops[index],
    // The arrival is a viewing point, a few paces before the scene. Keeping the
    // board ahead also makes it visible in the phone's narrower horizontal view.
    site = aboutSignSite(index),
    x = site.x,
    z = site.z,
    y = site.y,
    yaw = site.yaw;
  const l = plaqueLayout({
    kicker: item.chapter,
    title: item.title,
    body: item.copy + ' ' + item.detail,
    footer: item.inscription,
    width: 2.6,
    typeScale: 1.8,
  });
  const surfaceY = (lx: number, lz: number) =>
    groundHeight(
      x + Math.cos(yaw) * lx + Math.sin(yaw) * lz,
      z - Math.sin(yaw) * lx + Math.cos(yaw) * lz,
    ) - y;
  return (
    <group
      position={[x, y, z]}
      rotation={[0, yaw, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSign({
          frame: {
            center: [x, y + 0.3 + l.height / 2, z],
            normal: [Math.sin(yaw), 0, Math.cos(yaw)],
            yaw,
            width: 2.7,
            height: l.height + 0.15,
          },
          key: 'sign:about:' + index,
          label: item.title,
          description: item.copy + ' ' + item.detail,
          credit: item.inscription,
          category: 'sign',
        });
      }}
    >
      <Wayside
        kicker={item.chapter}
        title={item.title}
        copy={item.copy + ' ' + item.detail}
        width={2.6}
        footer={item.inscription}
      />
    </group>
  );
}

function ChapterPost({
  index,
  world,
  onSign,
}: {
  index: number;
  world: WorldProps['world'];
  onSign: StoryProps['onSign'];
}) {
  const chapter = storyChapters[index],
    distance = photoStopDistance(chapter.start) + 4,
    side = chapter.start % 2 ? -1 : 1,
    p = trailPoint(distance),
    x = p.x + p.dz * 1.7 * side,
    z = p.z - p.dx * 1.7 * side,
    visitor = trailPoint(distance - 3.5),
    yaw = Math.atan2(visitor.x - x, visitor.z - z),
    group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (group.current)
      group.current.visible =
        Math.hypot(world.current.position.x - x, world.current.position.z - z) < 38;
  });
  return (
    <group ref={group} position={[x, groundHeight(x, z), z]} rotation={[0, yaw, 0]}>
      <Wayside
        kicker={`GALLERY / CHAPTER 0${index + 1}`}
        title={chapter.title}
        copy={chapter.description}
        footer={`${chapter.inscription} / ${chapter.end - chapter.start + 1} PHOTOGRAPHS`}
        width={3.1}
        onInspect={() => {
          const l = plaqueLayout({
            kicker: `GALLERY / CHAPTER 0${index + 1}`,
            title: chapter.title,
            body: chapter.description,
            footer: `${chapter.inscription} / ${chapter.end - chapter.start + 1} PHOTOGRAPHS`,
            width: 3.1,
          });
          onSign({
            key: 'chapter:' + index,
            label: chapter.title,
            description: chapter.description,
            credit: chapter.inscription,
            category: 'sign',
            frame: {
              center: [x, groundHeight(x, z) + 0.3 + l.height / 2, z],
              normal: [Math.sin(yaw), 0, Math.cos(yaw)],
              yaw,
              width: 3.3,
              height: l.height + 0.2,
            },
          });
        }}
      />
    </group>
  );
}

function TrailEnd({ onJourney }: Pick<StoryProps, 'onJourney'>) {
  const p = trailPoint(GALLERY_END - 3),
    x = p.x - p.dz * 2.7,
    z = p.z + p.dx * 2.7,
    visitor = trailPoint(GALLERY_END - 10),
    yaw = Math.atan2(visitor.x - x, visitor.z - z);
  return (
    <group
      position={[x, groundHeight(x, z), z]}
      rotation={[0, yaw, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onJourney('about');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      <Wayside
        kicker={`${photoTrailOrder.length} PHOTOGRAPHS / A DIFFERENT WAY BACK`}
        title="The person behind it."
        copy="From the water to the wall, and out after dark. Follow the About path to meet Teddy."
        footer="ABOUT TEDDY →"
      />
    </group>
  );
}

export function StoryTrail({
  world,
  onJourney,
  mode,
  onSign,
  reduced,
  timeOfDay,
  details = false,
}: StoryProps) {
  return (
    <>
      {(details || mode === 'about') && (
        <>
          {aboutStops.map((_, i) => (
            <StoryPost key={i} index={i} onSign={onSign} />
          ))}
          {[0, 1, 2].map((i) => (
            <AboutMedia key={i} index={i} world={world} timeOfDay={timeOfDay} onInspect={onSign} />
          ))}
          <SeaEnding
            world={world}
            reduced={reduced}
            timeOfDay={timeOfDay}
            onInspect={() =>
              onSign({
                frame: aboutMediaFrame(3),
                key: 'ship:ending',
                label: aboutStops[3].title,
                description: aboutStops[3].copy + ' ' + aboutStops[3].detail,
                credit: 'Made for the sea.',
                category: 'sign',
              })
            }
          />
        </>
      )}
      {mode === 'trail' && <TrailEnd onJourney={onJourney} />}
    </>
  );
}
