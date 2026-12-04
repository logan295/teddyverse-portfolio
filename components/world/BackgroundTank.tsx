'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tankPose, tankOccludes } from '@/lib/world/tank-path.mjs';
import {
  TANK_ENTRY_START,
  TANK_ENTRY_LENGTH,
  tankEntryPose,
  tankEntrySpeed,
} from '@/lib/world/tank-entry.mjs';
import { differentialTravel, TRACK_PITCH } from '@/lib/world/tank-running-gear.mjs';
import { TankRunningGear, tankGrain } from './TankRunningGear';
import { groundHeight } from '@/lib/world/terrain.mjs';
import type { WorldProps } from './types';
const CAPACITY = 720,
  STRIDE = TRACK_PITCH;
/** Bounded paired impressions: a shallow dark tread bed and raised sand edges.
 * Marks are seated individually on the height field and fade before reuse. */
export function BackgroundTank(p: WorldProps) {
  const { camera } = useThree();
  const opacity = useRef(1);
  const { scene } = useGLTF('/models/tiger-1-running-hull.glb?revision=creased-v2');
  const grain = useMemo(tankGrain, []);
  const model = useMemo(() => {
    const o = scene.clone(true);
    o.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.castShadow = true;
        n.receiveShadow = true;
        n.material = Array.isArray(n.material)
          ? n.material.map((m) => m.clone())
          : n.material.clone();
        for (const m of Array.isArray(n.material) ? n.material : [n.material]) {
          m.alphaHash = true;
          if (m instanceof THREE.MeshStandardMaterial) {
            m.map = grain;
            m.bumpMap = grain;
            m.bumpScale = 0.006;
            m.roughnessMap = grain;
          }
        }
      }
    });
    return o;
  }, [scene, grain]);
  const entranceRun = useRef(['portfolio', 'entering', 'landing'].includes(p.mode));
  const distance = useRef(0),
    belts = useRef([0, 0]);
  const atDistance = (d: number) =>
    entranceRun.current && d < TANK_ENTRY_LENGTH
      ? tankEntryPose(d)
      : tankPose(Math.max(0, d - (entranceRun.current ? TANK_ENTRY_LENGTH : 0)) / 1.65);
  const root = useRef<THREE.Group>(null),
    marks = useRef<THREE.InstancedMesh>(null),
    clock = useRef(0),
    last = useRef<ReturnType<typeof tankPose> | null>(null),
    cursor = useRef(0),
    travel = useRef(0),
    stamps = useRef<{ x: number; z: number; yaw: number; time: number; y: number }[]>([]),
    dummy = useMemo(() => new THREE.Object3D(), []),
    fadeAt = useRef(0);
  useEffect(
    () => () => {
      model.traverse((n) => {
        if (n instanceof THREE.Mesh)
          for (const m of Array.isArray(n.material) ? n.material : [n.material]) m.dispose();
      });
      grain.dispose();
    },
    [model, grain],
  );
  const resources = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const base = new THREE.BoxGeometry(0.54, 0.004, TRACK_PITCH * 1.04);
    base.translate(0, 0.003, 0);
    parts.push(base);
    for (const side of [-1, 1]) {
      const edge = new THREE.BoxGeometry(0.025, 0.015, TRACK_PITCH * 1.04);
      edge.translate(side * 0.266, 0.01, 0);
      parts.push(edge);
    }
    for (const side of [-1, 1]) {
      const rib = new THREE.BoxGeometry(0.25, 0.018, 0.035);
      rib.rotateY(side * 0.25);
      rib.translate(side * 0.12, 0.013, 0);
      parts.push(rib);
    }
    const g = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    return {
      g,
      material: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 }),
    };
  }, []);
  useEffect(
    () => () => {
      resources.g.dispose();
      resources.material.dispose();
    },
    [resources],
  );
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const inspecting = p.world.current.presentation?.key === 'vehicle:tiger';
    if (p.mode === 'portfolio') {
      entranceRun.current = true;
      distance.current = 0;
      clock.current = 0;
      belts.current = [0, 0];
      last.current = null;
      cursor.current = 0;
      stamps.current = [];
      travel.current = 0;
    }
    const inEntry = entranceRun.current && distance.current < TANK_ENTRY_LENGTH;
    const speed = inEntry ? tankEntrySpeed(distance.current) : 1.65;
    const candidate = atDistance(distance.current + speed * dt);
    const waiting = entranceRun.current && p.world.current.flightTime < TANK_ENTRY_START;
    const safe =
      Math.hypot(
        candidate.x - p.world.current.position.x,
        candidate.z - p.world.current.position.z,
      ) > (inEntry ? 2.65 : 7.6);
    if (!inspecting && !p.paused && !p.reduced && p.mode !== 'portfolio' && !waiting && safe) {
      clock.current += dt;
      distance.current += speed * dt;
    }
    const pose = atDistance(distance.current),
      g = root.current,
      m = marks.current;
    if (!g || !m) return;
    g.visible = p.mode !== 'portfolio' && (!waiting || inspecting || p.reduced);
    m.visible = p.mode !== 'portfolio';
    const c = Math.cos(pose.yaw),
      s = Math.sin(pose.yaw);
    const terrain = (x: number, z: number) =>
      groundHeight(pose.x + x * c + z * s, pose.z - x * s + z * c);
    const front = (terrain(-1.3, -2.4) + terrain(1.3, -2.4)) / 2,
      rear = (terrain(-1.3, 2.4) + terrain(1.3, 2.4)) / 2;
    const left = (terrain(-1.3, -2.4) + terrain(-1.3, 2.4)) / 2,
      rightH = (terrain(1.3, -2.4) + terrain(1.3, 2.4)) / 2;
    const sx = (rightH - left) / 2.6,
      sz = (rear - front) / 4.8;
    let h = (front + rear) / 2;
    // Fit the whole footprint, then raise the support plane only enough to
    // clear intermediate ground. A centre-only slope buried the front wheels.
    for (const x of [-1.3, 1.3])
      for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) h = Math.max(h, terrain(x, z) - sx * x - sz * z);
    const normal = new THREE.Vector3(-sx * c - sz * s, 1, sx * s - sz * c).normalize(),
      forward = new THREE.Vector3(-Math.sin(pose.yaw), 0, -Math.cos(pose.yaw)),
      right = new THREE.Vector3().crossVectors(forward, normal).normalize(),
      back = forward.negate(),
      up = new THREE.Vector3().crossVectors(back, right).normalize();
    g.position.set(pose.x, h + 0.025, pose.z);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back));
    p.world.current.backgroundTank = pose;
    const visitor = p.world.current.position,
      blocked =
        !inspecting &&
        tankOccludes(
          pose,
          camera.position,
          { ...visitor, y: groundHeight(visitor.x, visitor.z) + 1.1 },
          h,
        );
    opacity.current = THREE.MathUtils.damp(opacity.current, blocked ? 0.12 : 1, 8, dt);
    model.traverse((n) => {
      if (n instanceof THREE.Mesh)
        for (const mat of Array.isArray(n.material) ? n.material : [n.material])
          mat.opacity = opacity.current;
    });
    if (last.current) {
      const step = Math.hypot(pose.x - last.current.x, pose.z - last.current.z);
      travel.current += step;
      const wheelTravel = differentialTravel(step, pose.yaw - last.current.yaw);
      belts.current = belts.current.map((v, i) => v + wheelTravel[i]);
    }
    last.current = pose;
    let dirty = false;
    if (travel.current >= STRIDE && !p.reduced) {
      travel.current %= STRIDE;
      for (const side of [-1, 1]) {
        const x = pose.x + Math.cos(pose.yaw) * side * 1.32 + Math.sin(pose.yaw) * 2.7,
          z = pose.z - Math.sin(pose.yaw) * side * 1.32 + Math.cos(pose.yaw) * 2.7,
          y = groundHeight(x, z) + 0.009,
          i = cursor.current;
        stamps.current[i] = { x, z, y, yaw: pose.yaw, time: clock.current };
        dummy.position.set(x, y, z);
        const normal = new THREE.Vector3(
          groundHeight(x - 0.3, z) - groundHeight(x + 0.3, z),
          0.6,
          groundHeight(x, z - 0.3) - groundHeight(x, z + 0.3),
        ).normalize();
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
        dummy.rotateY(pose.yaw);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
        m.setColorAt(i, new THREE.Color('#856d50'));
        cursor.current = (i + 1) % CAPACITY;
        dirty = true;
      }
    }
    if (clock.current - fadeAt.current > 0.3) {
      fadeAt.current = clock.current;
      const color = new THREE.Color(),
        sand = new THREE.Color('#a88a67'),
        dark = new THREE.Color('#856d50');
      stamps.current.forEach((s, i) => {
        const life = Math.max(0, 1 - (clock.current - s.time) / 40);
        color.copy(sand).lerp(dark, life * 0.9);
        m.setColorAt(i, color);
        if (life === 0) {
          dummy.position.set(s.x, s.y, s.z);
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
          dirty = true;
        }
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    m.count = stamps.current.length;
    if (dirty) m.instanceMatrix.needsUpdate = true;
    if (dirty && m.instanceColor) m.instanceColor.needsUpdate = true;
    if (process.env.NODE_ENV === 'development') {
      const el = document.querySelector('.world-canvas') as HTMLElement | null;
      if (el) {
        el.dataset.tankPosition = `${pose.x.toFixed(2)},${pose.z.toFixed(2)}`;
        el.dataset.tankMarks = String(stamps.current.length);
        el.dataset.tankStopped = String(!safe || inspecting || p.reduced || waiting);
        el.dataset.tankPhase = inEntry
          ? waiting
            ? 'waiting'
            : 'entrance-crossing'
          : 'background-loop';
        el.dataset.tankBeltTravel = belts.current.map((v) => v.toFixed(2)).join(',');
      }
    }
  });
  return (
    <>
      <group ref={root}>
        <primitive object={model} />
        <TankRunningGear travel={belts} opacity={opacity} />
      </group>
      <instancedMesh
        ref={marks}
        args={[resources.g, resources.material, CAPACITY]}
        count={0}
        frustumCulled={false}
        receiveShadow
      />
    </>
  );
}
