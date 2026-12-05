'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { PortfolioDialog, type View } from './interface/PortfolioDialog';
import { PortfolioFront } from './interface/PortfolioFront';
import { WorldHud } from './world/WorldHud';
import type {
  Journey,
  WorldState,
  WorldFocus,
  WorldDestination,
  WorldPresentation,
} from './world/types';
import type { RadioTrackId } from '@/lib/world/radio.mjs';
import { WorldSound } from '@/lib/world/sound';
import captions from '@/lib/world/gallery-captions.json';
import { inspectFrame } from '@/lib/world/layout.mjs';
import { photoFrame, workStoryFrame } from '@/lib/world/stops';
import {
  nearestWorkStop,
  nearestWorkScene,
  workChapters,
  workTrail,
} from '@/lib/world/work-story.mjs';
import { nearestPhotoStop, GALLERY_START } from '@/lib/story';
import { WORLD_MOVEMENT } from '@/lib/world/locomotion.mjs';
import { useWorldNavigation } from '@/hooks/useWorldNavigation';
import { routePoint, aboutPoint, lookoutPoint, LOOKOUT_DISTANCE } from '@/lib/world/navigation.mjs';
import { entranceBasis } from '@/lib/world/entrance.mjs';
import { aboutStops } from '@/lib/world/about';
import { photographs } from '@/lib/photographs';
import { trailPoint, groundHeight } from '@/lib/world/terrain.mjs';
import { tankViewFrame } from '@/lib/world/tank-path.mjs';
const World = dynamic(() => import('./world/JoshuaTreeWorld'), { ssr: false });
export default function PortfolioExperience({
  initialMode = 'portfolio',
  initialPosition = 0,
}: {
  initialMode?: Journey;
  initialPosition?: number;
}) {
  const [mode, setMode] = useState<Journey>(initialMode),
    [reduced, setReduced] = useState(false),
    [view, setView] = useState<View>(null);
  const [timeOfDay, setTimeOfDay] = useState<'day' | 'sunset' | 'night'>('sunset');
  const [outfit, setOutfit] = useState<'casual' | 'field' | 'cowboy'>('cowboy');
  const [cameraEquipped, setCameraEquipped] = useState(false);
  const [action, setAction] = useState<{
    clip: 'samba' | 'jump' | 'wave';
    id: number;
  } | null>(null);
  const [sound, setSound] = useState(true);
  const [radio, setRadio] = useState<RadioTrackId>('guitar');
  const [shuffle, setShuffle] = useState(false);
  const audio = useRef<WorldSound | null>(null);
  function unlockSound() {
    if (!audio.current) audio.current = new WorldSound();
    audio.current.onStationChange = setRadio;
    audio.current.setShuffle(shuffle);
    audio.current.setActive(!['portfolio', 'entering'].includes(mode));
    audio.current.setNight(timeOfDay === 'night');
    audio.current.ensure();
    audio.current.setEnabled(sound);
  }
  useEffect(() => {
    const update = () => {
      audio.current?.setActive(!['portfolio', 'entering'].includes(mode) && !document.hidden);
      audio.current?.setNight(timeOfDay === 'night');
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [mode, timeOfDay]);
  useEffect(() => {
    const timer = setInterval(() => {
      audio.current?.setDucked(
        !!world.current.mediaPlayback?.playing && !world.current.mediaPlayback.muted,
      );
    }, 220);
    return () => clearInterval(timer);
  }, []);
  useEffect(
    () => () => {
      audio.current?.dispose();
      audio.current = null;
    },
    [],
  );
  useEffect(() => {
    document.title =
      mode === 'portfolio' ? 'Teddy Banker — Out amongst it.' : 'Teddy Banker — The Teddyverse';
    if (view && world.current.mediaPlayback) world.current.mediaPlayback.playing = false;
  }, [mode, view]);
  const controls = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!action) return;
    const cancel = (e: KeyboardEvent) => {
      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
        ].includes(e.code)
      )
        setAction(null);
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [action]);
  useEffect(() => {
    if (reduced) setAction(null);
  }, [reduced]);
  const [ready, setReady] = useState(false);
  const [pendingEntry, setPendingEntry] = useState(false);
  useEffect(() => {
    if (pendingEntry && ready) {
      setPendingEntry(false);
      journey('entering');
    }
  }, [pendingEntry, ready]);
  const markReady = useCallback(() => setReady(true), []);
  const enterWorld = useCallback(() => {
    setMode('landing');
    History.prototype.replaceState.call(window.history, null, '', '/world');
  }, []);
  const [focus, setFocus] = useState<WorldFocus | null>(null);
  const focusId = useRef(0);
  const destination = useRef<WorldDestination | null>(null);
  const world = useRef<WorldState>({
    sceneReady: false,
    guideMediaReady: '',
    freeRoam: true,
    lookYaw: 0,
    lookPitch: 0,
    position: {
      x: routePoint(initialPosition, initialMode).x,
      z: routePoint(initialPosition, initialMode).z,
    },
    heading:
      initialMode === 'landing'
        ? Math.atan2(entranceBasis.forward[0], entranceBasis.forward[2])
        : Math.atan2(
            routePoint(initialPosition, initialMode).dx * (initialMode === 'work' ? -1 : 1),
            routePoint(initialPosition, initialMode).dz * (initialMode === 'work' ? -1 : 1),
          ),
    cameraYaw: Math.atan2(
      routePoint(initialPosition, initialMode).dx * (initialMode === 'work' ? -1 : 1),
      routePoint(initialPosition, initialMode).dz * (initialMode === 'work' ? -1 : 1),
    ),
    cameraDistance: 6.4,
    navigationReset: 0,
    cameraPitch: 0,
    time: 0,
    entrance: 0,
    playerX: initialPosition,
    speed: 0,
    frameRate: 0,
    nearest: 0,
    flightTime: 0,
    clip: 'idle',
  });
  useEffect(() => {
    world.current.sceneReady = ready;
  }, [ready]);
  const returnView = useRef<{
    yaw: number;
    pitch: number;
    distance: number;
  } | null>(null);
  const [inspection, setInspection] = useState<WorldPresentation | null>(null);
  const movement = useWorldNavigation(
    world,
    controls,
    mode,
    !ready || !!view || !!focus || mode === 'portfolio' || mode === 'entering',
    reduced,
    destination,
    !!action,
    () => setAction(null),
    enterFreeRoam,
  );
  useEffect(() => {
    movement.current.position = initialPosition * 1000;
  }, [movement, initialPosition]);
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(q.matches);
    const change = () => setReduced(q.matches);
    q.addEventListener('change', change);
    return () => q.removeEventListener('change', change);
  }, []);
  useLayoutEffect(() => {
    if (mode !== 'portfolio') return;
    const anchor = document.querySelector('[data-portal-anchor]');
    const main = document.querySelector('.portfolio-experience');
    if (!anchor || !main) return;
    const measure = () => {
      const a = anchor.getBoundingClientRect(),
        m = main.getBoundingClientRect();
      world.current.portal = {
        x: (a.left + a.width / 2 - m.left) / m.width,
        y: (a.top + a.height / 2 - m.top + main.scrollTop) / m.height,
        fraction: a.height / m.height,
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(anchor);
    observer.observe(main);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [mode]);
  function journey(next: Journey) {
    world.current.hoveredArt = undefined;
    world.current.guideLook = undefined;
    unlockSound();
    world.current.freeRoam = true;
    world.current.autowalk = false;
    world.current.tourPhase = undefined;
    setInspection(null);
    world.current.presentation = null;
    if (next === 'entering' && !ready) {
      setPendingEntry(true);
      return;
    }
    if (next === 'entering')
      document.querySelector('.portfolio-experience')?.scrollTo({ top: 0, behavior: 'instant' });
    if (next === 'entering' && reduced) next = 'landing';
    if (next === 'portfolio') History.prototype.replaceState.call(window.history, null, '', '/');
    if (['landing', 'trail', 'work', 'about'].includes(next))
      History.prototype.replaceState.call(window.history, null, '', '/world');
    world.current.navigationReset++;
    world.current.entrance = 0;
    document.body.style.cursor = '';
    destination.current = null;
    setView(null);
    setFocus(null);
    setMode(next);
    setAction(null);
    controls.current = { x: 0, y: 0 };
    movement.current.held = 0;
    movement.current.target = 0;
    movement.current.velocity = 0;
    if (
      next === 'portfolio' ||
      next === 'entering' ||
      next === 'landing' ||
      next === 'work' ||
      next === 'trail' ||
      next === 'about'
    ) {
      const start =
        next === 'trail'
          ? GALLERY_START - 3
          : next === 'work'
            ? workChapters[0].distance + 4
            : next === 'about'
              ? aboutStops[0].distance - 3
              : 0;
      const point = routePoint(start, next);
      movement.current.position = start * 1000;
      world.current.position = { x: point.x, z: point.z };
      world.current.playerX = start;
      world.current.speed = 0;
      const direction = next === 'work' ? -1 : 1;
      world.current.cameraYaw = Math.atan2(point.dx * direction, point.dz * direction);
      if (['landing', 'entering', 'portfolio'].includes(next))
        world.current.cameraYaw = Math.atan2(entranceBasis.forward[0], entranceBasis.forward[2]);
      world.current.heading = world.current.cameraYaw;
      world.current.cameraPitch = 0;
      world.current.lookYaw = world.current.lookPitch = 0;
      world.current.rejoiningUntil = 0;
      destination.current = null;
    }
  }

  function inspect(type: 'photo' | 'work', index: number) {
    takeControl();
    if (mode === 'portfolio' || mode === 'entering') return;
    destination.current = null;
    movement.current.velocity = 0;
    movement.current.target = 0;
    movement.current.held = 0;
    setFocus({ type, index, id: ++focusId.current });
  }
  function takeControl() {
    if (world.current.guideLook)
      world.current.cameraYaw = world.current.visualYaw ?? world.current.cameraYaw;
    world.current.guideLook = undefined;
    world.current.freeRoam = true;
    world.current.autowalk = false;
    world.current.tourPhase = undefined;
    destination.current = null;
    world.current.presentation = null;
    world.current.mediaPlayback = null;
    setInspection(null);
    setAction(null);
  }
  function enterFreeRoam() {
    const wasFree = world.current.freeRoam === true;
    if (!wasFree || mode === 'landing')
      world.current.cameraYaw = world.current.visualYaw ?? world.current.cameraYaw;
    if (!wasFree || world.current.presentation) takeControl();
    world.current.freeRoam = true;
    world.current.autowalk = false;
    world.current.guideLook = undefined;
    world.current.guideMediaKey = undefined;
    world.current.guideSeek = false;
    world.current.lookYaw = 0;
    world.current.lookPitch = 0;
    world.current.rejoiningUntil = 0;
    destination.current = null;
    returnView.current = null;
    setInspection(null);
    setFocus(null);
    setAction(null);
    if (mode === 'landing') setMode('trail');
  }
  function inspectInWorld(kind: 'photo' | 'work', index: number) {
    returnView.current = {
      yaw: world.current.cameraYaw,
      pitch: world.current.cameraPitch,
      distance: world.current.cameraDistance,
    };
    takeControl();
    const frame = inspectFrame(kind === 'photo' ? photoFrame(index) : workStoryFrame(index)),
      key =
        kind === 'photo'
          ? photographs[index].src
              .replace('/photography/', '/world/photography/clean/')
              .replace('.jpg', '.webp')
          : workTrail[index].full,
      label = kind === 'photo' ? captions[index].title : workTrail[index].title;
    const p: WorldPresentation = {
      kind: 'inspect',
      frame,
      key,
      label,
      zoom: 1,
      panX: 0,
      panY: 0,
      id: ++focusId.current + 10000,
      description: kind === 'photo' ? captions[index].copy : workTrail[index].detail,
      credit:
        kind === 'photo'
          ? 'Photograph by Teddy Banker'
          : workChapters[workTrail[index].project].title,
      workIndex: kind === 'work' ? index : undefined,
      href: kind === 'work' ? workChapters[workTrail[index].project].href : undefined,
      category: 'photo',
    };
    world.current.presentation = p;
    world.current.heading = Math.atan2(
      frame.center[0] - world.current.position.x,
      frame.center[2] - world.current.position.z,
    );
    setInspection(p);
  }
  function inspectSign(s: Omit<WorldPresentation, 'id' | 'kind' | 'zoom' | 'panX' | 'panY'>) {
    returnView.current = {
      yaw: world.current.cameraYaw,
      pitch: world.current.cameraPitch,
      distance: world.current.cameraDistance,
    };
    takeControl();
    const p: WorldPresentation = {
      ...s,
      kind: 'inspect',
      zoom: 1,
      panX: 0,
      panY: 0,
      id: ++focusId.current + 10000,
    };
    world.current.presentation = p;
    setInspection(p);
  }
  function closeInspection() {
    world.current.hoveredArt = undefined;
    world.current.presentation = null;
    world.current.mediaPlayback = null;
    setInspection(null);
    if (returnView.current) {
      world.current.cameraYaw = returnView.current.yaw;
      world.current.cameraPitch = returnView.current.pitch;
      world.current.cameraDistance = returnView.current.distance;
    }
    world.current.rejoiningUntil = 0;
    world.current.freeRoam = true;
  }
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && world.current.presentation) {
        e.preventDefault();
        closeInspection();
      }
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  });
  function exploreLookout() {
    takeControl();
    controls.current = { x: 0, y: 0 };
    setAction(null);
    setMode('about');
    world.current.position = { ...lookoutPoint() };
    world.current.navigationReset++;
    destination.current = null;
  }
  return (
    <main
      className={`portfolio-experience world-experience mode-${mode}`}
      data-inspecting={!!inspection}
    >
      <World
        timeOfDay={timeOfDay}
        outfit={outfit}
        cameraEquipped={cameraEquipped}
        action={action}
        onActionComplete={() => setAction(null)}
        movement={movement}
        world={world}
        reduced={reduced}
        paused={!!view || mode === 'portfolio'}
        mode={mode}
        onEnter={() => journey('entering')}
        onEntered={enterWorld}
        ready={ready}
        onReady={markReady}
        onJourney={journey}
        focus={focus}
        onArrive={() => {
          if (focus) setView({ type: focus.type, index: focus.index });
        }}
        onPhoto={(i) => inspectInWorld('photo', i)}
        onWork={(i) => inspect('work', i)}
        onInfo={() => setView({ type: 'info' })}
        onWorkInspect={(i) => inspectInWorld('work', i)}
        onSign={inspectSign}
        onExplore={exploreLookout}
        onDiscovery={() => setView({ type: 'photo', index: 14 })}
      />
      {(mode === 'portfolio' || mode === 'entering') && (
        <PortfolioFront
          onEnter={() => journey('entering')}
          ready={ready}
          onWork={(i) => setView({ type: 'work', index: i })}
        />
      )}
      <WorldHud
        timeOfDay={timeOfDay}
        onTimeOfDay={(v) => {
          unlockSound();
          setTimeOfDay(v);
        }}
        outfit={outfit}
        onOutfit={() => {
          enterFreeRoam();
          setOutfit((v) => (v === 'casual' ? 'field' : v === 'field' ? 'cowboy' : 'casual'));
        }}
        cameraEquipped={cameraEquipped}
        onCamera={() => setCameraEquipped((v) => !v)}
        onTank={() => {
          const t = world.current.backgroundTank;
          if (!t) return;
          if (mode === 'landing') journey('trail');
          inspectSign({
            key: 'vehicle:tiger',
            label: 'Tiger I',
            category: 'sign',
            frame: tankViewFrame(t, groundHeight(t.x, t.z)),
          });
        }}
        onAction={(clip) => {
          takeControl();
          destination.current = null;
          controls.current = { x: 0, y: 0 };
          setAction((v) => (v?.clip === clip ? null : { clip, id: Date.now() }));
        }}
        action={action?.clip}
        onMove={(x, y) => {
          if (Math.hypot(x, y) > 0.015) enterFreeRoam();
          controls.current = { x, y };
        }}
        mode={mode}
        onJourney={journey}
        onInfo={() => setView({ type: 'info' })}
        onIndex={() => setView({ type: 'index' })}
        onPhoto={(i) => inspectInWorld('photo', i)}
        onWork={(i) => inspect('work', i)}
        onTravel={(x) => {
          takeControl();
          world.current.position = { ...routePoint(x, mode) };
          world.current.playerX = x;
          world.current.navigationReset++;
        }}
        inspection={inspection}
        onCloseInspection={closeInspection}
        onInspectAsset={(delta) => {
          const p = world.current.presentation;
          if (p?.workIndex === undefined) return;
          const old = workTrail[p.workIndex],
            c = workChapters[old.project],
            index =
              c.start + ((old.assetIndex + delta + c.end - c.start + 1) % (c.end - c.start + 1)),
            s = workTrail[index];
          const next = {
            ...p,
            workIndex: index,
            key: s.full,
            label: s.title,
            description: s.detail,
          };
          world.current.presentation = next;
          setInspection(next);
        }}
        onInspectZoom={(delta) => {
          const p = world.current.presentation;
          if (p) p.zoom = Math.max(1, Math.min(3.5, p.zoom + delta));
        }}
        onFilm={() => {
          const p = world.current.presentation;
          if (p)
            world.current.mediaPlayback =
              world.current.mediaPlayback?.key === p.key
                ? {
                    ...world.current.mediaPlayback,
                    playing: !world.current.mediaPlayback.playing,
                  }
                : { key: p.key, playing: true, muted: false };
        }}
        onWorkInspect={(i) => inspectInWorld('work', i)}
        radio={radio}
        onRadio={(id) => {
          unlockSound();
          audio.current?.setTrack(id);
          audio.current?.setEnabled(true);
          setSound(true);
        }}
        shuffle={shuffle}
        onRadioSkip={() => {
          unlockSound();
          audio.current?.skip();
        }}
        onRadioShuffle={() => {
          unlockSound();
          audio.current?.setShuffle(!shuffle);
          setShuffle(!shuffle);
        }}
        sound={sound}
        onSound={() => {
          unlockSound();
          audio.current?.setEnabled(!sound);
          setSound(!sound);
        }}
        onFirework={() => {
          setTimeOfDay('night');
          unlockSound();
          world.current.fireworkCount = (world.current.fireworkCount ?? 0) + 1;
          world.current.fireworks = [
            ...(world.current.fireworks ?? []).slice(-3),
            { id: world.current.fireworkCount, time: performance.now() / 1000 },
          ];
          audio.current?.firework();
        }}
        onFilmSound={() => {
          if (world.current.mediaPlayback)
            world.current.mediaPlayback.muted = !world.current.mediaPlayback.muted;
        }}
        onExplore={exploreLookout}
        onDiscovery={() => setView({ type: 'photo', index: 14 })}
        movement={movement}
        world={world}
        reduced={reduced}
        onMotion={() => {
          setAction(null);
          setReduced(!reduced);
        }}
      />
      <PortfolioDialog
        view={view}
        onClose={() => {
          if (view?.type === 'asset') {
            setView({ type: 'work', index: view.returnWork });
            return;
          }
          setView(null);
          setFocus(null);
        }}
        onAsset={(src, alt, work) => setView({ type: 'asset', src, alt, returnWork: work })}
        onPhoto={(i) => setView({ type: 'photo', index: i })}
        onWork={(i) => setView({ type: 'work', index: i })}
      />
    </main>
  );
}
