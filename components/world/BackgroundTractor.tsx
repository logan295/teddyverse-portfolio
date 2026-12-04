'use client';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { Html } from '@react-three/drei/web/Html.js';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import rig from '@/lib/world/tractor-rig.json';
import { tractorPose, TRACTOR_SPEED } from '@/lib/world/ambient-routes.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
import type { WorldProps, WorldPresentation } from './types';
type Props = WorldProps & {
  onInspect: (p: Omit<WorldPresentation, 'id' | 'kind' | 'zoom' | 'panX' | 'panY'>) => void;
};
export function BackgroundTractor(p: Props) {
  const { scene } = useGLTF('/models/tractor-supplied.glb'),
    root = useRef<THREE.Group>(null),
    clock = useRef(0),
    speed = useRef(TRACTOR_SPEED),
    [hover, setHover] = useState(false);
  const model = useMemo(() => {
    const o = scene.clone(true);
    o.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.castShadow = n.receiveShadow = true;
      }
    });
    return o;
  }, [scene]);
  const wheels = useMemo(
    () => rig.wheels.map((w) => ({ ...w, node: model.getObjectByName(w.name) })),
    [model],
  );
  const targets = useMemo(
    () =>
      [-1, 1].map((side) => {
        const o = new THREE.Object3D();
        o.position.set(side * 0.8, -0.1, -17);
        return o;
      }),
    [],
  );
  const frame = useRef({
    center: [31, 2, 48] as [number, number, number],
    normal: [1, 0, 0] as [number, number, number],
    width: 6.7,
    height: 4.3,
    yaw: Math.PI / 2,
  });
  const lastYaw = useRef(tractorPose(0).yaw),
    steer = useRef(0);
  useEffect(
    () => () => {
      p.world.current.backgroundTractor = undefined;
    },
    [p.world],
  );
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05),
      current = tractorPose(clock.current),
      visitor = p.world.current.position;
    const clear = Math.hypot(current.x - visitor.x, current.z - visitor.z) > 5.8;
    speed.current = THREE.MathUtils.damp(speed.current, clear ? TRACTOR_SPEED : 0, 5, dt);
    if (!p.reduced && !p.paused && !document.hidden && p.mode !== 'portfolio')
      clock.current += (dt * speed.current) / TRACTOR_SPEED;
    const pose = tractorPose(clock.current),
      g = root.current;
    if (!g) return;
    g.visible = p.mode !== 'portfolio' && p.mode !== 'entering';
    p.world.current.backgroundTractor = pose;
    const c = Math.cos(pose.yaw),
      s = Math.sin(pose.yaw),
      terrain = (x: number, z: number) =>
        groundHeight(pose.x + x * c + z * s, pose.z - x * s + z * c);
    const front = (terrain(-1.1, -1.4) + terrain(1.1, -1.4)) / 2,
      rear = (terrain(-1.1, 1.4) + terrain(1.1, 1.4)) / 2,
      left = (terrain(-1.1, -1.4) + terrain(-1.1, 1.4)) / 2,
      rightH = (terrain(1.1, -1.4) + terrain(1.1, 1.4)) / 2,
      sx = (rightH - left) / 2.2,
      sz = (rear - front) / 2.8;
    let y = (front + rear) / 2;
    for (const w of rig.wheels)
      y = Math.max(y, terrain(w.center[0], w.center[2]) - sx * w.center[0] - sz * w.center[2]);
    const normal = new THREE.Vector3(-sx * c - sz * s, 1, sx * s - sz * c).normalize(),
      forward = new THREE.Vector3(-s, 0, -c),
      right = new THREE.Vector3().crossVectors(forward, normal).normalize(),
      back = forward.negate(),
      up = new THREE.Vector3().crossVectors(back, right).normalize();
    g.position.set(pose.x, y + 0.015, pose.z);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back));
    const turn = Math.atan2(
      Math.sin(pose.yaw - lastYaw.current),
      Math.cos(pose.yaw - lastYaw.current),
    );
    lastYaw.current = pose.yaw;
    steer.current = THREE.MathUtils.damp(
      steer.current,
      THREE.MathUtils.clamp((turn / Math.max(0.01, dt * speed.current)) * 2.7, -0.4, 0.4),
      5,
      dt,
    );
    for (const w of wheels)
      if (w.node) {
        w.node.rotation.order = 'YXZ';
        w.node.rotation.x = (-clock.current * TRACTOR_SPEED) / w.radius;
        w.node.rotation.y = w.front ? steer.current : 0;
      }
    frame.current = {
      center: [pose.x, y + 1.7, pose.z],
      normal: [c, 0, -s],
      yaw: pose.yaw + Math.PI / 2,
      width: 6.7,
      height: 4.3,
    };
    if (p.world.current.presentation?.key === 'tractor:ambient')
      p.world.current.presentation.frame = frame.current;
    if (process.env.NODE_ENV === 'development') {
      const e = document.querySelector('.world-canvas') as HTMLElement | null;
      if (e) {
        e.dataset.tractorPosition = `${pose.x.toFixed(2)},${pose.z.toFixed(2)}`;
        e.dataset.tractorLights = String(p.timeOfDay === 'night');
      }
    }
  });
  const night = p.timeOfDay === 'night';
  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        p.onInspect({
          key: 'tractor:ambient',
          label: 'Tractor',
          category: 'photo',
          frame: frame.current,
        });
      }}
      onPointerOver={() => {
        setHover(true);
        document.body.style.cursor = 'zoom-in';
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = '';
      }}
    >
      <primitive object={model} />
      {[-1, 1].map((side, i) => (
        <group key={side}>
          <primitive object={targets[i]} />
          <spotLight
            position={[side * 0.63, 1.18, -2.3]}
            target={targets[i]}
            color="#fff0cf"
            intensity={night ? 95 : 0}
            angle={0.42}
            penumbra={0.6}
            distance={34}
            decay={2}
          />
          {[0.38, 0.78].map((x) => (
            <mesh key={x} position={[side * x, 1.19, -2.42]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.09, 16]} />
              <meshBasicMaterial
                color={night ? new THREE.Color(3.5, 3, 2.1) : '#a7a394'}
                toneMapped={false}
              />
            </mesh>
          ))}
          <mesh position={[side * 0.96, 1.3, 2.08]}>
            <boxGeometry args={[0.18, 0.12, 0.035]} />
            <meshBasicMaterial
              color={night ? new THREE.Color(2.8, 0.025, 0.008) : '#7c2119'}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[side * 0.89, 3.03, 0.39]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.075, 16]} />
            <meshBasicMaterial
              color={night ? new THREE.Color(3.5, 3.1, 2.5) : '#888b83'}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0.92, 3.29, 0.83]}>
        <cylinderGeometry args={[0.105, 0.12, 0.15, 16]} />
        <meshBasicMaterial
          color={night ? new THREE.Color(3, 1.2, 0.025) : '#df931b'}
          toneMapped={false}
        />
      </mesh>
      {!['portfolio', 'entering'].includes(p.mode) && (
        <Html center position={[0, 2.1, 0]} zIndexRange={[6, 0]}>
          <button
            className="bronco-inspect"
            style={{ opacity: hover ? 1 : 0 }}
            data-controls
            aria-label="Inspect tractor"
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            onClick={(e) => {
              e.stopPropagation();
              p.onInspect({
                key: 'tractor:ambient',
                label: 'Tractor',
                category: 'photo',
                frame: frame.current,
              });
            }}
          >
            Look at tractor
          </button>
        </Html>
      )}
    </group>
  );
}
