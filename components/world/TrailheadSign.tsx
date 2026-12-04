'use client';
import { useMemo, useState, useEffect } from 'react';
import { Html } from '@react-three/drei/web/Html.js';
import * as THREE from 'three';
import { streetSigns } from '@/lib/world/street-signs.mjs';
export function timberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#856949';
  g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y++) {
    const shade = Math.sin(y * 0.4) * 8 + Math.sin(y * 1.71) * 5;
    g.strokeStyle = `rgba(${shade > 0 ? '220,196,144' : '31,24,17'},${0.05 + Math.abs(shade) / 110})`;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const p = y + Math.sin(x * 0.018 + y * 0.04) * 2.5 + Math.sin(x * 0.061 + y * 0.27) * 0.55;
      if (x === 0) g.moveTo(x, p);
      else g.lineTo(x, p);
    }
    g.stroke();
  }
  for (const [x, y] of [
    [98, 63],
    [383, 194],
  ])
    for (let r = 2; r < 23; r += 2) {
      g.strokeStyle = '#30251928';
      g.beginPath();
      g.ellipse(x, y, r * 1.8, r * 0.36, 0, 0, Math.PI * 2);
      g.stroke();
    }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Pressed aluminium direction blades, with reflective faces and real mounting hardware.
function streetFace(label: string, direction: 'left' | 'right' | 'ahead') {
  const c = document.createElement('canvas');
  c.width = 1152;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#12653e';
  g.fillRect(0, 0, c.width, c.height);
  // Fine retroreflective sheeting grain, kept subtle at normal viewing distances.
  let seed = 17;
  for (let i = 0; i < 22000; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed % 1152;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const y = seed % 256;
    g.fillStyle = i % 2 ? '#ffffff09' : '#001d1309';
    g.fillRect(x, y, 1, 1);
  }
  g.strokeStyle = '#ecf3e9';
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(18, 18, 1116, 220, 19);
  g.stroke();
  g.fillStyle = '#f4f6ed';
  g.font = '500 134px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const arrowX = direction === 'left' ? 108 : 1044;
  g.fillText(label, direction === 'left' ? 660 : 500, 134, 870);
  g.save();
  g.translate(arrowX, 128);
  if (direction === 'left') g.rotate(Math.PI);
  if (direction === 'ahead') g.rotate(-Math.PI / 2);
  g.beginPath();
  g.moveTo(-48, -12);
  g.lineTo(0, -12);
  g.lineTo(0, -35);
  g.lineTo(47, 0);
  g.lineTo(0, 35);
  g.lineTo(0, 12);
  g.lineTo(-48, 12);
  g.closePath();
  g.fill();
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function StreetBlade({
  label,
  y,
  direction,
  onClick,
  interactive,
}: {
  label: string;
  y: number;
  direction: 'left' | 'right' | 'ahead';
  onClick: () => void;
  interactive: boolean;
}) {
  const [hover, setHover] = useState(false);
  const face = useMemo(() => streetFace(label, direction), [label, direction]);
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    const w = 1.175,
      h = 0.26,
      r = 0.05;
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.008,
      bevelThickness: 0.008,
    });
  }, []);
  useEffect(
    () => () => {
      face.dispose();
      geometry.dispose();
    },
    [face, geometry],
  );
  return (
    <group
      position={[0, y, 0.12]}
      rotation={[0, direction === 'left' ? -0.055 : direction === 'right' ? 0.055 : 0, 0]}
      onClick={(e) => {
        if (interactive) {
          e.stopPropagation();
          onClick();
        }
      }}
      onPointerOver={() => {
        if (interactive) {
          setHover(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = '';
      }}
    >
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color="#b5bcbb" metalness={0.85} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[2.32, 0.505]} />
        <meshStandardMaterial
          map={face}
          emissiveMap={face}
          emissive="#ffffff"
          emissiveIntensity={hover ? 0.65 : 0.24}
          metalness={0.12}
          roughness={0.52}
        />
      </mesh>
      {[-1.06, 1.06].map((x) => (
        <group key={x} position={[x, 0.17, 0.065]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.014, 6]} />
            <meshStandardMaterial color="#c3c9c5" metalness={0.9} roughness={0.35} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0, -0.07]}>
        <boxGeometry args={[0.27, 0.18, 0.13]} />
        <meshStandardMaterial color="#929c97" metalness={0.8} roughness={0.5} />
      </mesh>
      {interactive && (
        <Html center position={[0, 0, 0.07]} zIndexRange={[12, 0]}>
          <button
            className="arrival-street-choice"
            data-controls
            aria-label={'Explore ' + label}
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            <span className="sr-only">{label}</span>
          </button>
        </Html>
      )}
    </group>
  );
}
export function TrailheadSign({
  onGallery,
  onWork,
  onAbout,
  interactive = false,
}: {
  onGallery: () => void;
  onWork: () => void;
  onAbout: () => void;
  interactive?: boolean;
}) {
  const actions: Record<string, () => void> = { gallery: onGallery, work: onWork, about: onAbout };
  return (
    <group>
      {streetSigns.map((site) => {
        const height = site.y + 0.32;
        return (
          <group key={site.id} position={[site.x, site.ground, site.z]} rotation={[0, site.yaw, 0]}>
            <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.105, height, 0.065]} />
              <meshStandardMaterial color="#a0aaa4" metalness={0.86} roughness={0.54} />
            </mesh>
            {Array.from({ length: Math.floor(height / 0.17) }, (_, i) => (
              <mesh key={i} position={[0, 0.13 + i * 0.17, 0.034]}>
                <circleGeometry args={[0.014, 8]} />
                <meshStandardMaterial color="#313c36" roughness={1} />
              </mesh>
            ))}
            <mesh position={[0, 0.045, 0]} receiveShadow>
              <boxGeometry args={[0.28, 0.09, 0.28]} />
              <meshStandardMaterial color="#8b8c82" roughness={1} />
            </mesh>
            <StreetBlade
              label={site.label}
              direction={site.direction}
              y={site.y}
              onClick={actions[site.id]}
              interactive={interactive}
            />
          </group>
        );
      })}
    </group>
  );
}
