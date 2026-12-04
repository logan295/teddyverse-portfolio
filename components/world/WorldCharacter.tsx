'use client';
import { useGLTF } from '@react-three/drei/core/Gltf.js';
import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { groundHeight, WALK_METRES_PER_SECOND, trailPoint } from '@/lib/world/terrain.mjs';
import { locomotionForSpeed, JOG_METRES_PER_SECOND } from '@/lib/world/locomotion.mjs';
import { CharacterAccessories, prepareFieldOutfit } from './CharacterAccessories';
import type { WorldProps } from './types';

function ActionClips({ onLoad }: { onLoad: (clips: THREE.AnimationClip[]) => void }) {
  const { animations } = useGLTF('/models/teddy-world-actions.glb');
  useEffect(() => onLoad(animations), [animations, onLoad]);
  return null;
}
export function WorldCharacter(p: WorldProps) {
  const { scene, animations } = useGLTF(
    p.outfit === 'cowboy' ? '/models/teddy-cowboy-start.glb?fit=2' : '/models/teddy-world-start.glb',
  );
  const [extra, setExtra] = useState<THREE.AnimationClip[]>([]);
  const clips = useMemo(() => [...animations, ...extra], [animations, extra]);
  return (
    <>
      {p.action && !extra.length && (
        <Suspense fallback={null}>
          <ActionClips onLoad={setExtra} />
        </Suspense>
      )}
      <CharacterRuntime {...p} scene={scene} animations={clips} />
    </>
  );
}
function CharacterRuntime({
  world,
  reduced,
  paused,
  timeOfDay,
  outfit,
  cameraEquipped,
  action: requestedAction,
  onActionComplete,
  scene,
  animations,
}: WorldProps & { scene: THREE.Group; animations: THREE.AnimationClip[] }) {
  const chosen = scene;
  const prepared = useMemo(() => {
    const root = clone(chosen);
    root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { model: root, fieldUniforms: prepareFieldOutfit(root) };
  }, [chosen]);
  const { model, fieldUniforms } = prepared;
  useEffect(() => {
    fieldUniforms.forEach((u) => (u.value = outfit === 'field' ? 1 : 0));
  }, [fieldUniforms, outfit]);
  const finishedAction = useRef(0);
  const group = useRef<THREE.Group>(null);
  const runtime = useRef<{
    mixer: THREE.AnimationMixer;
    actions: Record<string, THREE.AnimationAction>;
    current: string;
  } | null>(null);
  const resetVersion = useRef(world.current.navigationReset);
  const facing = useRef(world.current.heading),
    started = useRef(false);
  useEffect(() => {
    const mixer = new THREE.AnimationMixer(model);
    const active = {
      mixer,
      actions: Object.fromEntries(animations.map((c) => [c.name, mixer.clipAction(c)])),
      current: '',
    };
    runtime.current = active;
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      if (runtime.current === active) runtime.current = null;
    };
  }, [model]);
  useEffect(() => {
    const active = runtime.current;
    if (active)
      for (const clip of animations)
        if (!active.actions[clip.name]) active.actions[clip.name] = active.mixer.clipAction(clip);
  }, [model, animations]);
  useFrame((_, delta) => {
    if (resetVersion.current !== world.current.navigationReset) {
      resetVersion.current = world.current.navigationReset;
      facing.current = world.current.heading;
    }
    const active = runtime.current;
    if (!active) return;
    const dt = Math.min(delta, 0.05),
      speed = world.current.speed,
      v = Math.abs(speed),
      moving = v > 0.1 && !paused && !reduced;
    const name: string = reduced
      ? 'pose'
      : paused
        ? 'idle'
        : requestedAction && active.actions[requestedAction.clip] && !moving
          ? requestedAction.clip
          : locomotionForSpeed(speed, active.current);
    if (active.current !== name) {
      const next = active.actions[name] || active.actions.idle;
      const previous = active.actions[active.current];
      const phase =
        previous && ['walk', 'jog'].includes(active.current) && ['walk', 'jog'].includes(name)
          ? previous.time / previous.getClip().duration
          : 0;
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
      next.time = phase * next.getClip().duration;
      next.setLoop(
        requestedAction && name === requestedAction.clip ? THREE.LoopOnce : THREE.LoopRepeat,
        requestedAction && name === requestedAction.clip ? 1 : Infinity,
      );
      next.clampWhenFinished = !!requestedAction;
      if (reduced) {
        active.mixer.stopAllAction();
        next.reset().play();
        next.paused = true;
      } else {
        next.paused = false;
        next.fadeIn(0.3);
        previous?.fadeOut(0.3);
      }
      active.current = name;
    }
    if (moving) started.current = true;
    const point = world.current.position;
    const target = moving || world.current.presentation ? world.current.heading : facing.current;
    const difference = Math.atan2(
      Math.sin(target - facing.current),
      Math.cos(target - facing.current),
    );
    facing.current += difference * (1 - Math.exp(-dt * 9));
    const action = active.actions[active.current];
    if (action && !reduced)
      action.setEffectiveTimeScale(
        moving
          ? THREE.MathUtils.clamp(
              v / (name === 'walk' ? WALK_METRES_PER_SECOND : JOG_METRES_PER_SECOND),
              0.1,
              1.7,
            )
          : 1,
      );
    active.mixer.update(reduced || paused ? 0 : dt);
    if (group.current) {
      group.current.position.set(point.x, groundHeight(point.x, point.z), point.z);
      group.current.rotation.y = facing.current;
    }
    world.current.clip = active.current;
    if (
      requestedAction &&
      active.current === requestedAction.clip &&
      action &&
      action.time >= action.getClip().duration - 0.01 &&
      finishedAction.current !== requestedAction.id
    ) {
      finishedAction.current = requestedAction.id;
      onActionComplete?.();
    }
    if (process.env.NODE_ENV === 'development') {
      const e = document.querySelector('.world-canvas');
      e?.setAttribute('data-heading', facing.current.toFixed(2));
      e?.setAttribute('data-clip', active.current);
      e?.setAttribute('data-speed', speed.toFixed(3));
    }
  }, -1);
  return (
    <group ref={group}>
      <primitive object={model} />
      <CharacterAccessories
        model={model}
        night={timeOfDay === 'night'}
        cameraEquipped={!!cameraEquipped}
      />
    </group>
  );
}
