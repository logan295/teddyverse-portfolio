'use client';
import { WorldQualityContext, useDeviceQuality, useWorldQuality } from './WorldQuality';
import { worldTextures } from '@/hooks/useWorldTexture';
import { useWorldStages } from '@/hooks/useWorldStages';
import { broncoSite } from '@/lib/world/layout.mjs';
import { guidedStories } from '@/lib/world/guided-story.mjs';
import { guidedView } from '@/lib/world/guided-camera.mjs';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei/core/Environment.js';
import { useTexture } from '@react-three/drei/core/Texture.js';
import { Cloud, Clouds } from '@react-three/drei/core/Cloud.js';
import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor.js';
import { useProgress } from '@react-three/drei/core/Progress.js';
import {
  Component,
  Suspense,
  useRef,
  useState,
  useEffect,
  useMemo,
  type ReactNode,
  type RefObject,
} from 'react';
import * as THREE from 'three';
import { WorldFireworks } from './WorldFireworks';
import { WorldMediaWarmup } from './WorldMediaWarmup';
import { BackgroundTractor } from './BackgroundTractor';
import { WolfPack } from './WolfPack';
import { HighAirliner } from './HighAirliner';
import { BackgroundTank } from './BackgroundTank';
import { BroncoSet } from './BroncoSet';
import { ArtLights } from './ArtLights';
import { WorldPortal } from './WorldPortal';
import { TrailheadSign } from './TrailheadSign';
import { WelcomeSign } from './WelcomeSign';
import { WorldLookout } from './WorldLookout';
import { workTrail } from '@/lib/world/work-story.mjs';
import { ENTRANCE_DURATION, entranceView, hubView } from '@/lib/world/entrance.mjs';
import { arrivalView } from '@/lib/world/arrival-shot.mjs';
import { DesertTerrain } from './DesertTerrain';
import { WorldCharacter } from './WorldCharacter';
import { WorldExhibition } from './WorldExhibition';
import { ParkSigns } from './ParkSigns';
import { StoryTrail } from './StoryTrail';
import { SkywritingFlight } from './SkywritingFlight';
import { nearestWorkScene } from '@/lib/world/work-story.mjs';
import { nearestPhotoStop, photoTrailOrder } from '@/lib/story';
import { photoFrame, workFrame } from '@/lib/world/stops';
import { clearCameraEye } from '@/lib/world/camera-collision.mjs';
import { groundHeight, trailPoint } from '@/lib/world/terrain.mjs';
import type { WorldProps, Journey } from './types';

function WorldClock(
  p: WorldProps & {
    stage: RefObject<HTMLDivElement | null>;
    onEntered: () => void;
    ready: boolean;
  },
) {
  const finished = useRef(false);
  const samples = useRef({ time: 0, frames: 0 });
  useFrame((_, delta) => {
    if (p.mode === 'portfolio') {
      p.world.current.entrance = 0;
      p.world.current.flightTime = 0;
      finished.current = false;
    }

    if (
      p.ready &&
      !p.paused &&
      !p.reduced &&
      !document.hidden &&
      p.mode !== 'portfolio' &&
      (p.mode !== 'entering' || p.world.current.entrance > 1.4)
    )
      p.world.current.flightTime += Math.min(delta, 0.05);
    if (p.mode === 'entering') {
      p.world.current.entrance = Math.min(
        ENTRANCE_DURATION,
        p.world.current.entrance + Math.min(delta, 0.05),
      );
      if (p.world.current.entrance >= ENTRANCE_DURATION && !finished.current) {
        finished.current = true;
        p.onEntered();
      }
    }

    if (!p.reduced && !p.paused) p.world.current.time += Math.min(delta, 0.1);
    if (process.env.NODE_ENV === 'development' && p.stage.current) {
      const d = p.stage.current.dataset;
      if (!d.firstCanvasMs) d.firstCanvasMs = String(Math.round(performance.now()));
      if (p.ready && !d.firstWorldMs) {
        d.firstWorldMs = String(Math.round(performance.now()));
        const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
        d.startupResourceCount = String(resources.length);
        d.startupAssetBytes = String(
          resources
            .filter((r) => /\/(world|models)\//.test(r.name))
            .reduce((n, r) => n + r.decodedBodySize, 0),
        );
      }
    }
    const sample = samples.current;
    sample.time += delta;
    sample.frames++;
    if (sample.time > 0.7) {
      p.world.current.frameRate = Math.round(sample.frames / sample.time);
      sample.time = 0;
      sample.frames = 0;
      if (process.env.NODE_ENV === 'development' && p.stage.current) {
        const d = p.stage.current.dataset;
        d.model = p.outfit === 'cowboy' ? 'teddy-cowboy' : 'teddy-realism-v3';
        d.mode = p.mode;
        d.entrance = p.world.current.entrance.toFixed(3);
        d.clip = p.world.current.clip;
        d.worldX = p.world.current.playerX.toFixed(3);
        d.groundY = '0';
        d.lookYaw = p.world.current.cameraYaw.toFixed(3);
        d.gazeYaw = p.world.current.heading.toFixed(3);
        d.fps = String(p.world.current.frameRate);
        d.flightTime = p.world.current.flightTime.toFixed(2);
        d.arrivalShot =
          p.world.current.flightTime < 3.8
            ? 'approach'
            : p.world.current.flightTime < 4.6
              ? 'flyover'
              : p.world.current.flightTime < 15.5
                ? 'tank'
                : 'settled';
        d.position = `${p.world.current.position.x.toFixed(2)},${p.world.current.position.z.toFixed(2)}`;
        d.timeOfDay = p.timeOfDay || 'sunset';
        d.tourPhase = p.world.current.tourPhase ?? '';
        d.inspect = p.world.current.presentation?.kind ?? '';
        d.fireworks = String(p.world.current.fireworkCount ?? 0);
        const latestShow = p.world.current.fireworks?.at(-1);
        const showAge = latestShow ? performance.now() / 1000 - latestShow.time : 99;
        d.fireworkPhase =
          showAge < 1.4 ? 'launch' : showAge < 8.3 ? 'burst' : showAge < 12.5 ? 'finale' : 'rest';
        d.outfit = p.outfit || 'casual';
        d.cameraEquipped = String(p.cameraEquipped || false);
      }
    }
  }, -3);
  return null;
}
function FollowCamera({ world, reduced, mode, focus, onArrive }: WorldProps) {
  const { camera, size } = useThree(),
    init = useRef(false);
  const transition = useRef({
    id: -1,
    time: 0,
    from: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
    done: false,
  });
  const look = useRef(new THREE.PerspectiveCamera());
  const previousMode = useRef(mode);
  const relocation = useRef({
    reset: world.current.navigationReset,
    ...world.current.position,
  });
  const returning = useRef({
    active: false,
    time: 0,
    from: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
  });

  const visualDirection = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    camera.getWorldDirection(visualDirection);
    world.current.visualYaw = Math.atan2(visualDirection.x, visualDirection.z);
  }, 0.5);
  const headLook = useMemo(() => new THREE.Quaternion(), []);
  const applyLook = () => {
    headLook.setFromEuler(
      new THREE.Euler(world.current.lookPitch || 0, world.current.lookYaw || 0, 0, 'YXZ'),
    );
    look.current.quaternion.multiply(headLook);
  };
  useFrame((_, delta) => {
    const previous = relocation.current,
      state = world.current;
    const relocated =
      previous.reset !== state.navigationReset && mode !== 'portfolio' && mode !== 'entering';
    relocation.current = { reset: state.navigationReset, ...state.position };
    if (previousMode.current !== mode) {
      if (['trail', 'work', 'about'].includes(mode))
        returning.current = {
          active: true,
          time: 0,
          from: camera.position.clone(),
          rotation: camera.quaternion.clone(),
        };
      previousMode.current = mode;
    }
    if (relocated) {
      // Path shortcuts place Teddy and the camera in one coherent view.
      returning.current.active = false;
      transition.current.id = -1;
      init.current = false;
    }
    if (mode === 'portfolio' || mode === 'entering') {
      const view = entranceView(
        mode === 'portfolio' ? 0 : world.current.entrance,
        size.width,
        size.height,
        world.current.portal,
      );
      camera.position.fromArray(view.position);
      camera.lookAt(new THREE.Vector3().fromArray(view.target));
      const c = camera as THREE.PerspectiveCamera;
      c.fov = view.fov;
      c.setViewOffset(
        size.width,
        size.height,
        view.offset[0],
        view.offset[1],
        size.width,
        size.height,
      );
      c.updateProjectionMatrix();
      init.current = true;
      return;
    }
    const c = camera as THREE.PerspectiveCamera;
    if (c.view?.enabled) c.clearViewOffset();
    if (mode === 'landing') {
      const view = hubView(size.width, size.height);
      camera.position.fromArray(view.position);
      camera.lookAt(new THREE.Vector3().fromArray(view.target));
      c.fov = view.fov;
      c.updateProjectionMatrix();
      init.current = true;
      return;
    }
    const presentation = world.current.presentation;
    if (presentation?.kind === 'tour') {
      const body = world.current.position;
      const view = guidedView(
        presentation.frame,
        { ...body, y: groundHeight(body.x, body.z) },
        size.width,
        size.height,
        world.current.hudTop,
      );
      const eye = new THREE.Vector3(...view.position),
        aim = new THREE.Vector3(...view.target);
      // An over-the-shoulder view always includes Teddy, the image and its sign.
      // No close-up shot, POV cut or separate text-reading camera.
      look.current.position.copy(eye);
      look.current.lookAt(aim);
      applyLook();
      c.fov = view.fov;
      c.updateProjectionMatrix();
      const damp =
        reduced || world.current.guideSeek ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 2.5);
      camera.position.lerp(eye, damp);
      camera.quaternion.slerp(look.current.quaternion, damp);
      world.current.guideSeek = false;
      transition.current.id = -1;
      returning.current.active = false;
      return;
    }
    if (presentation) {
      const frame = presentation.frame,
        t = transition.current,
        mobile = size.width < 700,
        fov = mobile ? 60 : 54,
        aspect = size.width / size.height;
      if (t.id !== presentation.id) {
        t.id = presentation.id;
        t.time = 0;
        t.from.copy(camera.position);
        t.rotation.copy(camera.quaternion);
        t.done = false;
      }
      t.time += Math.min(delta, 0.05);
      c.fov = fov;
      c.updateProjectionMatrix();
      const photoTop = 0.12,
        photoBottom = Math.max(0.35, Math.min(0.82, (world.current.hudTop ?? 0.64) - 0.045)),
        photoHeight = photoBottom - photoTop,
        photoCentre = (photoTop + photoBottom) / 2;
      const tangent = Math.tan((fov * Math.PI) / 360),
        fit = Math.max(
          frame.height / (2 * tangent * photoHeight),
          frame.width / (2 * tangent * aspect * 0.84),
        ),
        distance = fit / presentation.zoom;
      const normal = new THREE.Vector3(...frame.normal),
        right = new THREE.Vector3(Math.cos(frame.yaw), 0, -Math.sin(frame.yaw)),
        centre = new THREE.Vector3(...frame.center).addScaledVector(right, presentation.panX);
      centre.y += presentation.panY;
      const eye = centre
        .clone()
        .addScaledVector(normal, distance)
        .addScaledVector(right, distance * 0.13);
      eye.y += mode === 'about' && presentation.key === 'ship:ending' ? distance * 0.22 : 0.25;
      const aim = centre.clone();
      aim.y -= distance * tangent * (1 - 2 * photoCentre);
      look.current.position.copy(eye);
      look.current.lookAt(aim);

      const u = reduced || world.current.guideSeek ? 1 : Math.min(1, t.time / 0.85),
        ease = u * u * (3 - 2 * u);
      if (!t.done) {
        camera.position.lerpVectors(t.from, eye, ease);
        camera.position.y += Math.sin(Math.PI * u) * 0.65;
        camera.quaternion.slerpQuaternions(t.rotation, look.current.quaternion, ease);
        if (u === 1) {
          t.done = true;
          world.current.guideSeek = false;
        }
      } else {
        camera.position.lerp(eye, reduced ? 1 : 1 - Math.exp(-delta * 9));
        camera.quaternion.slerp(look.current.quaternion, reduced ? 1 : 1 - Math.exp(-delta * 9));
      }
      return;
    }
    if (focus) {
      const frame = focus.type === 'photo' ? photoFrame(focus.index) : workFrame(focus.index),
        t = transition.current;
      if (t.id !== focus.id) {
        t.id = focus.id;
        t.time = 0;
        t.from.copy(camera.position);
        t.rotation.copy(camera.quaternion);
        t.done = false;
      }
      t.time += Math.min(delta, 0.05);
      const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180,
        aspect = size.width / size.height;
      const distance =
        Math.max(
          frame.height / (2 * Math.tan(fov / 2)),
          frame.width / (2 * Math.tan(fov / 2) * aspect),
        ) / 0.86;
      const centre = new THREE.Vector3(...frame.center),
        eye = centre.clone().addScaledVector(new THREE.Vector3(...frame.normal), distance);
      look.current.position.copy(eye);
      look.current.lookAt(centre);
      const u = reduced ? 1 : Math.min(1, t.time / 1.15),
        ease = u * u * (3 - 2 * u);
      camera.position.lerpVectors(t.from, eye, ease);
      camera.quaternion.slerpQuaternions(t.rotation, look.current.quaternion, ease);
      if (u === 1 && !t.done) {
        t.done = true;
        onArrive?.();
      }
      return;
    }
    if (transition.current.id !== -1) {
      returning.current = {
        active: true,
        time: 0,
        from: camera.position.clone(),
        rotation: camera.quaternion.clone(),
      };
    }
    transition.current.id = -1;

    c.fov = THREE.MathUtils.damp(c.fov, size.width < 700 ? 58 : 54, 7, delta);
    c.updateProjectionMatrix();
    const mobile = size.width < 700,
      position = world.current.position,
      yaw = world.current.cameraYaw,
      distance = world.current.cameraDistance,
      ground = groundHeight(position.x, position.z);
    const eye = new THREE.Vector3(
        position.x - Math.sin(yaw) * distance,
        ground + 2.65,
        position.z - Math.cos(yaw) * distance,
      ),
      target = new THREE.Vector3(
        position.x + Math.sin(yaw) * 1.3,
        ground + 1.3 + world.current.cameraPitch * 5,
        position.z + Math.cos(yaw) * 1.3,
      );
    if (world.current.autowalk && (mode === 'work' || mode === 'trail')) {
      const f =
          mode === 'work'
            ? workFrame(nearestWorkScene(world.current.playerX))
            : photoFrame(photoTrailOrder[nearestPhotoStop(world.current.playerX)]),
        d = Math.hypot(f.center[0] - position.x, f.center[2] - position.z);
      world.current.guideLook = {
        point: [...f.center],
        influence:
          Math.max(0, 1 - d / (mode === 'work' ? 35 : 24)) * (mode === 'work' ? 0.94 : 0.42),
      };
    }
    if (world.current.autowalk && mode === 'about') {
      const f =
        guidedStories.about[world.current.guideStopIndex || 0].shots[
          world.current.guideShotIndex || 0
        ].frame;
      const d = Math.hypot(f.center[0] - position.x, f.center[2] - position.z);
      world.current.guideLook = {
        point: [...f.center],
        influence: Math.max(0, 1 - d / 24) * 0.55,
      };
    }
    if (world.current.guideLook) {
      target.lerp(
        new THREE.Vector3(...world.current.guideLook.point),
        world.current.guideLook.influence,
      );
      eye.y += world.current.guideLook.influence * 0.7;
    }
    eye.y = Math.max(eye.y, groundHeight(eye.x, eye.z) + 0.5);
    // Cast from Teddy, not the forward look point, which can sit inside a rock
    // while Teddy is standing safely beside it.
    const bodyAnchor = { x: position.x, y: ground + 1.05, z: position.z };
    const safeEye = clearCameraEye(eye, bodyAnchor);
    eye.set(safeEye.x, safeEye.y, safeEye.z);
    const ret = returning.current;
    if (ret.active && !reduced) {
      ret.time += Math.min(delta, 0.05);
      const u = Math.min(1, ret.time / (world.current.freeRoam ? 0.35 : 0.95)),
        e = u * u * u * (u * (u * 6 - 15) + 10);
      camera.position.lerpVectors(ret.from, eye, e);
      camera.position.y += Math.sin(Math.PI * u) * 0.5;
      look.current.position.copy(eye);
      look.current.lookAt(target);
      if (world.current.freeRoam === false) applyLook();
      camera.quaternion.slerpQuaternions(ret.rotation, look.current.quaternion, e);
      if (u === 1) ret.active = false;
      return;
    }
    if (!init.current || reduced) {
      camera.position.copy(eye);
      init.current = true;
    } else camera.position.lerp(eye, 1 - Math.exp(-delta * (world.current.freeRoam ? 12 : 5)));
    const clearEye = clearCameraEye(camera.position, bodyAnchor);
    camera.position.set(clearEye.x, clearEye.y, clearEye.z);
    look.current.position.copy(camera.position);
    look.current.lookAt(target);
    if (world.current.freeRoam === false) applyLook();
    if (relocated) camera.quaternion.copy(look.current.quaternion);
    else
      camera.quaternion.slerp(
        look.current.quaternion,
        1 - Math.exp(-delta * (world.current.freeRoam ? 14 : 6)),
      );
    const visual = camera.getWorldDirection(new THREE.Vector3());
    world.current.visualYaw = Math.atan2(visual.x, visual.z);
    if (camera instanceof THREE.PerspectiveCamera) {
      if (process.env.NODE_ENV === 'development') {
        const e = document.querySelector('.world-canvas');
        e?.setAttribute(
          'data-camera',
          camera.position
            .toArray()
            .map((v) => v.toFixed(2))
            .join(','),
        );
      }
      const fov = mobile ? 62 : 54;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  }, -2);
  return null;
}
function Sun({ world, timeOfDay }: Pick<WorldProps, 'world' | 'timeOfDay'>) {
  const quality = useWorldQuality();
  const light = useRef<THREE.DirectionalLight>(null),
    target = useRef<THREE.Object3D>(null);
  useFrame(() => {
    if (light.current && target.current) {
      const point = world.current.position;
      light.current.position.set(point.x + 35.4, timeOfDay === 'day' ? 32 : 10, point.z + 25.9);
      light.current.intensity = THREE.MathUtils.damp(
        light.current.intensity,
        timeOfDay === 'night' ? 0.32 : timeOfDay === 'day' ? 2.4 : 1.9,
        4,
        0.016,
      );
      light.current.color.set(
        timeOfDay === 'night' ? '#8ca8dc' : timeOfDay === 'day' ? '#fff9ea' : '#ffb66f',
      );
      target.current.position.set(point.x, 0, point.z);
      target.current.updateMatrixWorld();
      light.current.target = target.current;
    }
  });
  return (
    <>
      <object3D ref={target} />
      <directionalLight
        ref={light}
        castShadow
        intensity={2.5}
        color="#fff3dc"
        shadow-mapSize={[quality.shadowSize, quality.shadowSize]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={25}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.00012}
        shadow-normalBias={0.008}
        shadow-radius={3}
      />
    </>
  );
}
function SkyDetail({
  timeOfDay,
  material,
}: {
  timeOfDay: WorldProps['timeOfDay'];
  material: THREE.ShaderMaterial;
}) {
  const quality = useWorldQuality();
  const source = {
    day: '/world/rogland-desert-v2-4k.webp',
    sunset: '/world/rogland-sunset-rich-v3-4k.webp',
    night: '/world/rogland-clear-night-v3-4k.webp',
  }[timeOfDay ?? 'sunset'];
  const texture = useTexture(quality.mobile ? source.replace('-4k.webp', '-mobile.webp') : source);
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    material.uniforms[timeOfDay + 'Map'].value = texture;
    if (process.env.NODE_ENV === 'development')
      document
        .querySelector('.world-canvas')
        ?.setAttribute('data-sky-quality', 'full-' + timeOfDay);
  }, [texture, material, timeOfDay]);
  return null;
}
function Atmosphere({ timeOfDay, details }: Pick<WorldProps, 'timeOfDay'> & { details: boolean }) {
  const { size, scene } = useThree();
  const textures = useTexture([
    '/world/rogland-desert-v2-4k-fast.webp',
    '/world/rogland-sunset-rich-v3-4k-fast.webp',
    '/world/rogland-clear-night-v3-4k-fast.webp',
  ]);
  const sky = useRef<THREE.Mesh>(null),
    hemisphere = useRef<THREE.HemisphereLight>(null);
  const material = useMemo(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
    });
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: {
        dayMap: { value: textures[0] },
        sunsetMap: { value: textures[1] },
        nightMap: { value: textures[2] },
        sunset: { value: timeOfDay === 'sunset' ? 1 : 0 },
        night: { value: timeOfDay === 'night' ? 1 : 0 },
      },
      vertexShader:
        'varying vec2 skyUv;void main(){skyUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform sampler2D dayMap;uniform sampler2D sunsetMap;uniform sampler2D nightMap;uniform float sunset;uniform float night;varying vec2 skyUv;void main(){vec2 uv=vec2(1.-skyUv.x,skyUv.y);vec3 d=texture2D(dayMap,uv).rgb,s=texture2D(sunsetMap,uv).rgb,n=texture2D(nightMap,uv).rgb;gl_FragColor=vec4(mix(mix(d,s,sunset),n,night),0.);}',
    });
  }, [textures]);
  useFrame(({ camera }, dt) => {
    sky.current?.position.copy(camera.position);
    material.uniforms.sunset.value = THREE.MathUtils.damp(
      material.uniforms.sunset.value,
      timeOfDay === 'sunset' ? 1 : 0,
      4,
      dt,
    );
    material.uniforms.night.value = THREE.MathUtils.damp(
      material.uniforms.night.value,
      timeOfDay === 'night' ? 1 : 0,
      4,
      dt,
    );
    scene.environmentIntensity = THREE.MathUtils.damp(
      scene.environmentIntensity,
      timeOfDay === 'night' ? 0.16 : timeOfDay === 'day' ? 0.8 : 0.48,
      4,
      dt,
    );
    if (hemisphere.current) {
      hemisphere.current.intensity = THREE.MathUtils.damp(
        hemisphere.current.intensity,
        timeOfDay === 'night' ? 0.34 : timeOfDay === 'day' ? 0.7 : 0.4,
        4,
        dt,
      );
      hemisphere.current.color.set(timeOfDay === 'night' ? '#8396c7' : '#c8d8f5');
    }
    if (scene.fog instanceof THREE.FogExp2)
      scene.fog.color.set(
        timeOfDay === 'night' ? '#101827' : timeOfDay === 'sunset' ? '#917a78' : '#9c9687',
      );
  });
  return (
    <>
      {details && (
        <Suspense fallback={null}>
          <Environment
            files="/world/rogland-desert-v2-light.hdr"
            resolution={128}
            environmentIntensity={0.48}
          />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <SkyDetail material={material} timeOfDay={timeOfDay} />
      </Suspense>
      <hemisphereLight ref={hemisphere} args={['#c8d8f5', '#62533e', 0.4]} />
      <fogExp2 attach="fog" args={['#917a78', 0.0006]} />
      <mesh ref={sky} material={material} renderOrder={-1000}>
        <sphereGeometry args={[450, 64, 32]} />
      </mesh>
    </>
  );
}
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="world-error">
        The 3D world couldn’t load.{' '}
        <button onClick={() => location.reload()}>Reload the world</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function Loading() {
  const { active, progress } = useProgress();
  return (
    <div className="world-loading" role="status">
      <span>OUT AMONGST IT.</span>
      <span>
        {active ? `Loading the landscape · ${Math.round(progress)}%` : 'Preparing the world…'}
      </span>
    </div>
  );
}
const worldCamera = {
  position: [-5.6, 2.85, -2.3] as [number, number, number],
  fov: 48,
  near: 0.1,
  far: 800,
};
export default function JoshuaTreeWorld(
  p: WorldProps & {
    onPhoto: (i: number) => void;
    onWork: (i: number) => void;
    onInfo: () => void;
    onEnter: () => void;
    onEntered: () => void;
    onReady: () => void;
    ready: boolean;
    onJourney: (mode: Journey) => void;
    onSign: (
      s: Omit<import('./types').WorldPresentation, 'id' | 'kind' | 'zoom' | 'panX' | 'panY'>,
    ) => void;
    onWorkInspect: (i: number) => void;
    onExplore: () => void;
    onDiscovery: () => void;
  },
) {
  const quality = useDeviceQuality();
  const stage = useRef<HTMLDivElement>(null),
    [dpr, setDpr] = useState(quality.dpr);
  useEffect(() => {
    setDpr(quality.dpr);
    worldTextures.setBudget(quality.photoBudget);
  }, [quality]);
  const stageLevel = useWorldStages(p.ready, p.mode === 'entering');
  return (
    <WorldQualityContext.Provider value={quality}>
      <div
        className="world-canvas"
        data-device-quality={quality.mobile ? 'mobile' : 'desktop'}
        style={{ touchAction: p.mode === 'portfolio' ? 'auto' : 'none' }}
        tabIndex={0}
        ref={stage}
        aria-label="Teddy’s interactive Joshua Tree portfolio"
        aria-description="Use the joystick to move. Drag the world to look around. Pinch to zoom."
      >
        <SceneBoundary>
          <Canvas
            shadows
            frameloop={p.mode === 'portfolio' ? 'demand' : 'always'}
            dpr={dpr}
            camera={worldCamera}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
            onCreated={({ gl }) => {
              gl.toneMappingExposure = 1;
              gl.setClearColor(0x000000, 0);
              gl.shadowMap.type = THREE.PCFSoftShadowMap;
            }}
          >
            {p.mode !== 'portfolio' && p.mode !== 'entering' && (
              <PerformanceMonitor
                onDecline={() => setDpr((v) => Math.max(quality.minDpr, v - 0.25))}
                onIncline={() => setDpr((v) => Math.min(quality.maxDpr, v + 0.25))}
                flipflops={6}
                onFallback={() => setDpr(quality.minDpr)}
              />
            )}
            <WorldClock {...p} stage={stage} />
            <FollowCamera {...p} />
            <WorldPortal
              mode={p.mode}
              timeOfDay={p.timeOfDay}
              world={p.world}
              ready={p.ready}
              onReady={p.onReady}
              onEnter={p.onEnter}
            >
              {p.ready && <WorldMediaWarmup world={p.world} mode={p.mode} />}
              <WorldFireworks {...p} />
              {stageLevel >= 2 && (
                <Suspense fallback={null}>
                  <BroncoSet
                    interactive={p.mode !== 'portfolio' && p.mode !== 'entering'}
                    onInspect={() =>
                      p.onSign({
                        key: 'bronco:shoot',
                        label: 'Ford x Google / Bronco',
                        category: 'photo',
                        frame: {
                          center: [
                            broncoSite.x,
                            groundHeight(broncoSite.x, broncoSite.z) + 1.1,
                            broncoSite.z,
                          ],
                          normal: [Math.cos(broncoSite.yaw), 0, -Math.sin(broncoSite.yaw)],
                          yaw: broncoSite.yaw + Math.PI / 2,
                          width: 4.6,
                          height: 2.6,
                        },
                      })
                    }
                  />
                </Suspense>
              )}
              {stageLevel >= 1 && (
                <Suspense fallback={null}>
                  <BackgroundTank {...p} />
                </Suspense>
              )}
              {stageLevel >= 3 && (
                <Suspense fallback={null}>
                  <BackgroundTractor {...p} onInspect={p.onSign} />
                </Suspense>
              )}
              {stageLevel >= 3 && (
                <Suspense fallback={null}>
                  <WolfPack {...p} />
                </Suspense>
              )}
              {stageLevel >= 3 && (
                <Suspense fallback={null}>
                  <HighAirliner {...p} />
                </Suspense>
              )}
              <ArtLights {...p} />
              <Sun {...p} />
              <Atmosphere timeOfDay={p.timeOfDay} details={stageLevel >= 1} />
              <DesertTerrain {...p} details={stageLevel >= 1} />
              <Suspense fallback={null}>
                {(stageLevel >= 1 || p.mode !== 'portfolio') && <WorldCharacter {...p} />}
              </Suspense>
              {(p.mode === 'trail' || stageLevel >= 2) && (
                <Suspense fallback={null}>
                  <WorldExhibition
                    onSign={p.onSign}
                    world={p.world}
                    mode={p.mode}
                    timeOfDay={p.timeOfDay}
                    onOpen={p.onPhoto}
                  />
                </Suspense>
              )}
              {(stageLevel >= 2 || p.mode === 'work') && (
                <Suspense fallback={null}>
                  <ParkSigns
                    world={p.world}
                    mode={p.mode}
                    onInfo={p.onInfo}
                    onWork={p.onWork}
                    onInspect={p.onWorkInspect}
                    onSign={p.onSign}
                    timeOfDay={p.timeOfDay}
                  />
                </Suspense>
              )}
              <TrailheadSign
                interactive={p.mode === 'landing'}
                onGallery={() => p.onJourney('trail')}
                onWork={() => p.onJourney('work')}
                onAbout={() => p.onJourney('about')}
              />
              <WelcomeSign timeOfDay={p.timeOfDay} />
              {(stageLevel >= 2 || p.mode === 'about') && (
                <Suspense fallback={null}>
                  <WorldLookout onExplore={p.onExplore} onDiscovery={p.onDiscovery} />
                </Suspense>
              )}
              <Suspense fallback={null}>
                <StoryTrail {...p} details={stageLevel >= 2} />
              </Suspense>
              {stageLevel >= 1 && (
                <Suspense fallback={null}>
                  <SkywritingFlight {...p} />
                </Suspense>
              )}
            </WorldPortal>
          </Canvas>
        </SceneBoundary>
        {!p.ready && p.mode !== 'portfolio' && <Loading />}
      </div>
    </WorldQualityContext.Provider>
  );
}
