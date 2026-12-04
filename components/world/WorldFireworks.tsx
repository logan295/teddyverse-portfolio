'use client';
import { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorldProps } from './types';
const SHELLS = 15,
  SPARKS = 224,
  TAILS = 4,
  N = 4 * SHELLS * SPARKS * TAILS;
const DELAYS = [0, 0.5, 1, 1.7, 2.4, 3.1, 4.2, 4.8, 5.4, 6.1, 6.25, 6.45, 6.6, 6.8, 7];
const PALETTE = [
  '#ffcb64',
  '#51aeff',
  '#ff6589',
  '#d9c6ff',
  '#72f3cc',
  '#ffcb64',
  '#f6f2e6',
  '#ffae4b',
  '#ffd991',
];
export function WorldFireworks({ world, timeOfDay, reduced }: WorldProps) {
  const { camera } = useThree(),
    direction = useMemo(() => new THREE.Vector3(), []),
    locations = useRef(
      new Map<number, { x: number; y: number; z: number; rx: number; rz: number }>(),
    );
  const lights = useRef<(THREE.PointLight | null)[]>([]),
    points = useRef<THREE.Points>(null),
    streakLines = useRef<THREE.LineSegments>(null);
  const resources = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geometry.setAttribute('life', new THREE.BufferAttribute(new Float32Array(N), 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      toneMapped: false,
      vertexShader:
        'attribute float life;varying vec3 glow;varying float alpha;void main(){glow=color;alpha=life;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(210./max(1.,-p.z),1.2,11.);gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec3 glow;varying float alpha;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float core=exp(-d*11.);gl_FragColor=vec4(glow*(1.3+core*4.),(pow(1.-d,1.7)+core)*alpha);}',
    });
    const streaks = new THREE.BufferGeometry();
    streaks.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array((N / TAILS) * 2 * 3), 3),
    );
    streaks.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array((N / TAILS) * 2 * 3), 3),
    );
    streaks.setAttribute('life', new THREE.BufferAttribute(new Float32Array((N / TAILS) * 2), 1));
    const streakMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      toneMapped: false,
      vertexShader:
        'attribute float life;varying vec3 glow;varying float alpha;void main(){glow=color;alpha=life;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 glow;varying float alpha;void main(){gl_FragColor=vec4(glow*2.8,alpha*.75);}',
    });
    return {
      geometry,
      material,
      streaks,
      streakMaterial,
      colors: PALETTE.map((c) => new THREE.Color(c)),
      gold: new THREE.Color('#f4b85f'),
    };
  }, []);
  useEffect(
    () => () => {
      resources.geometry.dispose();
      resources.material.dispose();
      resources.streaks.dispose();
      resources.streakMaterial.dispose();
    },
    [resources],
  );
  useFrame(() => {
    const g = resources.geometry,
      pos = g.attributes.position,
      col = g.attributes.color,
      life = g.attributes.life,
      now = performance.now() / 1000,
      shows = world.current.fireworks ?? [];
    let count = 0,
      lineCount = 0,
      hx = 0,
      hy = 0,
      hz = 0,
      ha = 0;
    const linePos = resources.streaks.attributes.position,
      lineCol = resources.streaks.attributes.color,
      lineLife = resources.streaks.attributes.life;
    for (const id of locations.current.keys())
      if (!shows.some((b) => b.id === id)) locations.current.delete(id);
    lights.current.forEach((l) => {
      if (l) l.intensity = 0;
    });
    for (const [showIndex, b] of shows.entries()) {
      const age = now - b.time;
      if (age < 0 || age > 18) continue;
      let site = locations.current.get(b.id);
      if (!site) {
        camera.getWorldDirection(direction);
        const d = Math.hypot(direction.x, direction.z) || 1;
        site = {
          x: camera.position.x + (direction.x / d) * 48,
          y: Math.max(10, camera.position.y + direction.y * 48 + 3.5),
          z: camera.position.z + (direction.z / d) * 48,
          rx: direction.z / d,
          rz: -direction.x / d,
        };
        locations.current.set(b.id, site);
      }
      for (let shell = 0; shell < (reduced ? 1 : SHELLS); shell++) {
        const ageShell = age - DELAYS[shell];
        if (ageShell < 0 || ageShell > 8.5) continue;
        const spread = (shell < 9 ? (shell - 4) * 3 : (shell - 11.5) * 4.1) + (shell % 2 ? 1 : -1),
          bx = site.x + site.rx * spread,
          bz = site.z + site.rz * spread,
          peak = site.y + (shell % 3) * 2.0;
        const color = resources.colors[(shell + b.id) % resources.colors.length],
          launch = 1.4,
          t = ageShell - launch;
        const flash = t >= 0 ? Math.exp(-t * 11) : 0;
        const light = lights.current[0];
        if (light && flash > 0.02) {
          light.position.set(bx, peak * 0.45, bz);
          light.color.copy(color);
          light.intensity = reduced ? 0 : Math.max(light.intensity, flash * 175);
        }
        for (let j = 0; j < SPARKS && count < N; j++)
          for (let tail = 0; tail < TAILS && count < N; tail++) {
            let x = bx,
              y = 0.5,
              z = bz,
              opacity = 1;
            const a = j * 2.399963,
              vertical = 1 - (2 * (j + 0.5)) / SPARKS,
              radial = Math.sqrt(1 - vertical * vertical),
              rand = ((j * 71 + shell * 13) % 157) / 157;
            if (reduced) {
              x += Math.cos(a) * radial * 6;
              y = peak + vertical * 6;
              z += Math.sin(a) * radial * 6;
              opacity = Math.max(0, 1 - ageShell / 1.7) * 0.5;
            } else if (t < 0) {
              const u = Math.max(0, ageShell - (j / SPARKS) * 0.26 - tail * 0.013) / launch;
              y = 0.5 + (peak - 0.5) * (1 - (1 - u) ** 2);
              x += Math.sin(u * 8 + shell) * 0.17;
              opacity = (1 - j / SPARKS) ** 2 * (1 - tail * 0.17);
            } else {
              const q = Math.max(0, t - tail * 0.045),
                willow = shell % 3 === 2 || shell > 10,
                speed = (willow ? 8 : 10) + rand * 6,
                drag = willow ? 0.35 : 0.62,
                travel = (1 - Math.exp(-q * drag)) / drag;
              let vx = Math.cos(a) * radial,
                vy = vertical,
                vz = Math.sin(a) * radial;
              if (shell === 3 || shell === 7) {
                vx = Math.cos((j / SPARKS) * Math.PI * 2);
                vy = Math.sin((j / SPARKS) * Math.PI * 2) * 0.8;
                vz = Math.sin((j / SPARKS) * Math.PI * 2) * 0.38;
              }
              // Palm spokes and a secondary star split make the finale build in layers.
              if (shell === 7) {
                const spoke = (Math.floor(j / 28) * Math.PI) / 4;
                vx = Math.cos(spoke) * radial;
                vz = Math.sin(spoke) * radial;
                vy = Math.abs(vertical) * 0.8 - 0.1;
              }
              if (shell % 5 === 4 && q > 1.05) {
                const split = (q - 1.05) * 2.8;
                x += Math.cos(a * 5) * split;
                y += Math.sin(a * 5) * split;
              }
              x += vx * speed * travel;
              z += vz * speed * travel;
              y = peak + vy * speed * travel - (willow ? 0.75 : 1.25) * q * q;
              if (shell % 5 === 4 && q > 1.05) y += Math.sin(a * 5) * (q - 1.05) * 2.8;
              // Fine gold embers remain after the coloured shell opens.
              opacity = Math.max(0, 1 - q / (willow ? 6.5 : 4.8)) ** 1.4 * (1 - tail * 0.17);
              if (q > 1.5) opacity *= 0.55 + 0.45 * Math.sin(j * 19 + q * 31) ** 2;
            }
            const ember = Math.max(0, Math.min(1, (t - 1.3) / 3)),
              gold = resources.gold;
            pos.setXYZ(count, x, y, z);
            col.setXYZ(
              count,
              color.r * (1 - ember) + gold.r * ember,
              color.g * (1 - ember) + gold.g * ember,
              color.b * (1 - ember) + gold.b * ember,
            );
            life.setX(count, opacity);
            if (tail === 0) {
              hx = x;
              hy = y;
              hz = z;
              ha = opacity;
            }
            if (tail === TAILS - 1) {
              linePos.setXYZ(lineCount, hx, hy, hz);
              linePos.setXYZ(lineCount + 1, x, y, z);
              for (let e = 0; e < 2; e++) {
                lineCol.setXYZ(
                  lineCount + e,
                  color.r * (1 - ember) + gold.r * ember,
                  color.g * (1 - ember) + gold.g * ember,
                  color.b * (1 - ember) + gold.b * ember,
                );
                lineLife.setX(lineCount + e, reduced ? 0 : e === 0 ? ha : opacity * 0.12);
              }
              lineCount += 2;
            }
            count++;
          }
      }
    }
    g.setDrawRange(0, count);
    resources.streaks.setDrawRange(0, lineCount);
    linePos.needsUpdate = lineCol.needsUpdate = lineLife.needsUpdate = true;
    pos.needsUpdate = col.needsUpdate = life.needsUpdate = true;
    if (points.current) points.current.visible = timeOfDay === 'night' && count > 0;
    if (streakLines.current) streakLines.current.visible = timeOfDay === 'night' && lineCount > 0;
  });
  return (
    <group>
      <points
        ref={points}
        geometry={resources.geometry}
        material={resources.material}
        frustumCulled={false}
      />
      <lineSegments
        ref={streakLines}
        geometry={resources.streaks}
        material={resources.streakMaterial}
        frustumCulled={false}
        visible={timeOfDay === 'night'}
      />
      {[0].map((i) => (
        <pointLight
          key={i}
          ref={(n) => {
            lights.current[i] = n;
          }}
          intensity={0}
          distance={65}
          decay={2}
        />
      ))}
    </group>
  );
}
