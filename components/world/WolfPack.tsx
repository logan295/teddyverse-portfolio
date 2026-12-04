'use client';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useFrame } from '@react-three/fiber';
import { useMemo, useEffect, useRef } from 'react';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { wolfPose, WOLF_COUNT } from '@/lib/world/ambient-routes.mjs';
import { groundHeight } from '@/lib/world/terrain.mjs';
import type { WorldProps } from './types';
function Wolf({ index, ...p }: WorldProps & { index: number }) {
  const { scene, animations } = useGLTF('/models/wolf-supplied.glb'),
    root = useRef<THREE.Group>(null),
    clock = useRef(0),
    walking = useRef(true);
  const model = useMemo(() => {
    const model = clone(scene);
    model.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    return model;
  }, [scene]);
  const runtime = useRef<{
    mixer: THREE.AnimationMixer;
    walk: THREE.AnimationAction;
    idle: THREE.AnimationAction;
  } | null>(null);
  useEffect(() => {
    const mixer = new THREE.AnimationMixer(model),
      walk = mixer.clipAction(animations.find((a) => a.name === 'Walk')!),
      idle = mixer.clipAction(animations.find((a) => a.name === 'Idle')!);
    walk.play();
    walk.time = index * 0.31;
    idle.play();
    idle.setEffectiveWeight(0);
    const rig = { mixer, walk, idle };
    runtime.current = rig;
    walking.current = true;
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      if (runtime.current === rig) runtime.current = null;
    };
  }, [model, animations, index]);
  useFrame((_, delta) => {
    const rig = runtime.current;
    if (!rig) return;
    const dt = Math.min(delta, 0.05),
      pose = wolfPose(clock.current, index),
      visitor = p.world.current.position,
      moving =
        !p.reduced &&
        !p.paused &&
        !document.hidden &&
        p.mode !== 'portfolio' &&
        Math.hypot(pose.x - visitor.x, pose.z - visitor.z) > 3.5;
    if (moving) clock.current += dt;
    if (walking.current !== moving) {
      walking.current = moving;
      rig.walk.fadeOut(0.4);
      rig.idle.fadeOut(0.4);
      (moving ? rig.walk : rig.idle).reset().setEffectiveWeight(1).fadeIn(0.4).play();
    }
    if (!p.reduced) rig.mixer.update(dt);
    const next = wolfPose(clock.current, index),
      g = root.current;
    if (!g) return;
    g.visible = p.mode !== 'portfolio' && p.mode !== 'entering';
    g.position.set(next.x, groundHeight(next.x, next.z) + 0.018, next.z);
    g.rotation.y = next.yaw;
    const scale = 1.6 * [1, 0.96, 1.04, 0.93][index];
    g.scale.setScalar(scale);
    rig.walk.setEffectiveTimeScale(0.88 + (index % 2) * 0.025);
  });
  return (
    <group ref={root}>
      <primitive object={model} />
    </group>
  );
}
export function WolfPack(p: WorldProps) {
  return (
    <>
      {Array.from({ length: WOLF_COUNT }, (_, i) => (
        <Wolf key={i} {...p} index={i} />
      ))}
    </>
  );
}
