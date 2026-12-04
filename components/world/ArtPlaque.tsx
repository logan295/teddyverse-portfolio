'use client';
import { useMemo, useState } from 'react';
import { Text } from '@react-three/drei/core/Text.js';
import type { ThreeElements } from '@react-three/fiber';
import { plaqueLayout } from '@/lib/world/typeset.mjs';
const measured = new Map<string, boolean>();
export function ArtPlaque({
  kicker,
  title,
  body,
  footer,
  width = 2.1,
  typeScale = 1,
  onInspect,
  onHover,
  ...props
}: ThreeElements['group'] & {
  kicker: string;
  title: string;
  body: string;
  footer?: string;
  width?: number;
  typeScale?: number;
  onInspect?: () => void;
  onHover?: (hover: boolean) => void;
}) {
  const l = useMemo(
      () => plaqueLayout({ kicker, title, body, footer, width, typeScale }),
      [kicker, title, body, footer, width, typeScale],
    ),
    [hover, setHover] = useState(false),
    base = 0.3,
    top = base + l.height;
  return (
    <group
      {...props}
      onClick={(e) => {
        if (onInspect) {
          e.stopPropagation();
          onInspect();
        }
      }}
      onPointerOver={(e) => {
        if (onInspect) {
          e.stopPropagation();
          setHover(true);
          onHover?.(true);
          document.body.style.cursor = 'zoom-in';
        }
      }}
      onPointerOut={() => {
        setHover(false);
        onHover?.(false);
        document.body.style.cursor = '';
      }}
    >
      {[-width * 0.32, width * 0.32].map((x) => (
        <mesh key={x} position={[x, base / 2, 0]} castShadow>
          <boxGeometry args={[0.055, base, 0.07]} />
          <meshStandardMaterial color="#504531" metalness={0.7} roughness={0.45} />
        </mesh>
      ))}
      <group position={[0, base + l.height / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[width + 0.05, l.height + 0.05, 0.075]} />
          <meshStandardMaterial
            color={hover ? '#dfb56d' : '#a67a3f'}
            metalness={0.8}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 0, 0.044]}>
          <planeGeometry args={[width, l.height]} />
          <meshBasicMaterial color="#18221f" toneMapped={false} />
        </mesh>
        {l.blocks.map((b) => (
          <Text
            key={b.name}
            font="/fonts/andale-mono.ttf"
            characters={
              'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,;:!?/-&()+#\'"'
            }
            position={[-width / 2 + l.padding, l.height / 2 - b.y, 0.05]}
            fontSize={b.size}
            lineHeight={b.lineHeight}
            anchorX="left"
            anchorY="top"
            whiteSpace="nowrap"
            onSync={(text) => {
              if (process.env.NODE_ENV !== 'development') return;
              const bnd = text.textRenderInfo?.blockBounds;
              if (!bnd) return;
              measured.set(
                title + '|' + b.name,
                bnd[2] - bnd[0] > width - l.padding * 2 + 0.015 ||
                  bnd[3] - bnd[1] > b.height + 0.03,
              );
              const el = document.querySelector('.world-canvas') as HTMLElement | null;
              if (el) {
                el.dataset.plaqueChecks = String(measured.size);
                el.dataset.plaqueOverflows = String([...measured.values()].filter(Boolean).length);
              }
            }}
          >
            {b.text}
            <meshBasicMaterial
              color={b.name === 'title' ? '#f3d79d' : b.name === 'body' ? '#eee9dc' : '#b7b7a7'}
              toneMapped={false}
            />
          </Text>
        ))}
      </group>
      <group position={[0, top + 0.06, 0.03]}>
        <mesh castShadow>
          <boxGeometry args={[Math.min(width * 0.7, 1.25), 0.035, 0.12]} />
          <meshStandardMaterial color="#a67a3f" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.02, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[Math.min(width * 0.66, 1.17), 0.08]} />
          <meshBasicMaterial color="#ffe1ad" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
