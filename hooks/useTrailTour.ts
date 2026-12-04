'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { createGuide, advanceGuide, seekGuide } from '@/lib/world/guided-tour.mjs';
import { guidedStories, guideIndex, guideShot } from '@/lib/world/guided-story.mjs';
import { routePoint } from '@/lib/world/navigation.mjs';
import type { TourModel } from '@/lib/world/tour.mjs';
import type { WorldState, WorldDestination } from '@/components/world/types';
export function tourStops(route: 'work' | 'trail' | 'about') {
  return guidedStories[route].map((s) => ({
    distance: s.distance,
    frame: s.shots[1]?.frame || s.shots[0].frame,
    key: (s.shots[0]?.preview || s.shots[0]?.key || '').startsWith('/')
      ? s.shots[0].preview || s.shots[0].key
      : '',
    label: s.title,
    copy: s.shots[0].copy || '',
  }));
}
export function useTrailTour(
  world: RefObject<WorldState>,
  destination: RefObject<WorldDestination | null>,
  blocked: boolean,
  reduced: boolean,
) {
  const model = useRef<TourModel | null>(null),
    [snapshot, setSnapshot] = useState<TourModel | null>(null),
    live = useRef({ blocked, reduced }),
    id = useRef(300000),
    [voice, setVoice] = useState(false),
    spoken = useRef('');
  live.current = { blocked, reduced };
  function publish(t: TourModel | null) {
    model.current = t;
    setSnapshot(t ? { ...t } : null);
    world.current.autowalk =
      world.current.freeRoam !== true && !!t && t.status === 'playing' && t.phase === 'walking';
    world.current.guideRate = t?.rate || 1;
    world.current.tourPhase = t ? t.status + ':' + t.phase : '';
  }
  function clearLook() {
    world.current.lookUntil = 0;
    world.current.lookYaw = 0;
    world.current.lookPitch = 0;
  }
  function goal(t: TourModel) {
    if (world.current.freeRoam === true) return;
    world.current.guideStopIndex = t.index;
    world.current.guideMediaKey = guideShot(t.route, t.index, t.shot || 0).key;
    world.current.guideShotIndex = t.shot || 0;
    if (t.route === 'about') {
      world.current.aboutStopIndex = t.index;
      world.current.aboutMediaIndex = t.shot || 0;
    }
    const stop = guidedStories[t.route][t.index];
    destination.current =
      t.phase === 'walking'
        ? stop.viewpoint
          ? { ...stop.viewpoint, via: routePoint(stop.distance, t.route) }
          : stop.distance
        : null;
  }
  function present(t: TourModel) {
    if (world.current.freeRoam === true) return;
    const shot = guideShot(t.route, t.index, t.shot || 0);
    world.current.guideMediaKey = shot.key;
    world.current.presentation = {
      kind: 'tour',
      frame: shot.frame,
      key: shot.key,
      label: shot.label,
      description: shot.copy,
      category: 'photo',
      zoom: 1,
      panX: 0,
      panY: 0,
      id: ++id.current,
    };
    world.current.heading = Math.atan2(
      shot.frame.center[0] - world.current.position.x,
      shot.frame.center[2] - world.current.position.z,
    );
    if (shot.film) {
      world.current.videoFailed = false;
      world.current.mediaPlayback = { key: shot.key, playing: true, muted: true, ended: false };
    } else world.current.mediaPlayback = null;
  }
  function start(route: TourModel['route'], sourceIndex = 0) {
    world.current.freeRoam = false;
    clearLook();
    world.current.hoveredArt = undefined;
    world.current.presentation = null;
    world.current.mediaPlayback = null;
    world.current.guideSeek = false;
    const t = createGuide(route, guidedStories[route].length, guideIndex(route, sourceIndex));
    publish(t);
    goal(t);
  }
  function pause(interrupted = false) {
    if (interrupted) {
      world.current.freeRoam = true;
      world.current.autowalk = false;
      world.current.presentation = null;
      world.current.guideLook = undefined;
      world.current.guideMediaKey = undefined;
      world.current.guideSeek = false;
      if (world.current.mediaPlayback) world.current.mediaPlayback.playing = false;
    }
    destination.current = null;
    const t = model.current;
    if (t && t.status !== 'complete') publish({ ...t, status: 'paused' });
    window.speechSynthesis?.cancel();
  }
  function resume() {
    let t = model.current;
    if (!t) return;
    if (t.status === 'complete') {
      start(t.route);
      return;
    }
    if (world.current.freeRoam) t = { ...t, phase: 'walking', elapsed: 0 };
    world.current.freeRoam = false;
    const next = { ...t, status: 'playing' as const };
    world.current.hoveredArt = undefined;
    publish(next);
    goal(next);
    if (next.phase === 'viewing') {
      if (!world.current.presentation) present(next);
      else if (world.current.mediaPlayback) world.current.mediaPlayback.playing = true;
    }
  }
  function stop() {
    publish(null);
    destination.current = null;
    world.current.mediaPlayback = null;
    world.current.guideMediaKey = undefined;
    world.current.guideLook = undefined;
    if (world.current.presentation?.kind === 'tour') world.current.presentation = null;
    window.speechSynthesis?.cancel();
  }
  function seek(delta: number) {
    world.current.freeRoam = false;
    const t = model.current;
    if (!t) return;
    const next = seekGuide(
        t,
        delta,
        guidedStories[t.route].map((s) => s.shots.length),
      ),
      point =
        guidedStories[t.route][next.index].viewpoint ||
        routePoint(guidedStories[t.route][next.index].distance, t.route);
    clearLook();
    world.current.hoveredArt = undefined;
    world.current.presentation = null;
    world.current.mediaPlayback = null;
    world.current.position = { x: point.x, z: point.z };
    world.current.playerX = guidedStories[t.route][next.index].distance;
    world.current.speed = 0;
    world.current.navigationReset++;
    world.current.guideSeek = true;
    publish(next);
    goal(next);
    // Arrow skips arrive here immediately; wait for the image without walking back to the trunk path.
    destination.current = null;
  }
  function media(delta: number) {
    const t = model.current;
    if (!t) return;
    const count = guidedStories[t.route][t.index].shots.length;
    const shot =
      1 + ((((Math.max(1, t.shot || 1) - 1 + delta) % (count - 1)) + (count - 1)) % (count - 1));
    if (count < 2) return;
    const n = { ...t, shot, phase: 'viewing' as const, elapsed: 0 };
    publish(n);
    goal(n);
    present(n);
  }
  const actions = useRef({ pause });
  actions.current = { pause };
  useEffect(() => {
    if (blocked) actions.current.pause();
  }, [blocked]);
  useEffect(() => {
    const hide = () => {
        if (document.hidden) actions.current.pause();
      },
      blur = () => actions.current.pause();
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('blur', blur);
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    let raf = 0,
      last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const t = model.current;
      if (
        t &&
        t.status === 'playing' &&
        world.current.freeRoam !== true &&
        !live.current.blocked &&
        world.current.sceneReady !== false &&
        !document.hidden
      ) {
        const stop = guidedStories[t.route][t.index],
          shot = guideShot(t.route, t.index, t.shot || 0);
        const next = advanceGuide(t, dt, {
          arrived:
            (stop.viewpoint
              ? Math.hypot(
                  world.current.position.x - stop.viewpoint.x,
                  world.current.position.z - stop.viewpoint.z,
                ) < 0.45
              : Math.abs(world.current.playerX - stop.distance) < 0.4) &&
            world.current.speed < 0.25,
          ready:
            shot.kind === 'scene'
              ? !!world.current.shipReady
              : world.current.guideMediaReady === undefined ||
                world.current.guideMediaReady === shot.key,
          seconds: shot.seconds,
          shots: stop.shots.length,
          film: false,
          ended: !!world.current.mediaPlayback?.ended,
          failed: !!world.current.videoFailed,
          hold: !!world.current.lookDragging || now < (world.current.lookUntil || 0),
        });
        if (next !== t) {
          if (
            next.index !== t.index ||
            next.phase !== t.phase ||
            next.shot !== t.shot ||
            next.status !== t.status
          ) {
            publish(next);
            goal(next);
            if (next.phase === 'viewing') present(next);
            else {
              world.current.presentation = null;
              world.current.mediaPlayback = null;
              clearLook();
            }
          } else model.current = next;
        }
        if (voice && shot.copy && spoken.current !== shot.key) {
          spoken.current = shot.key;
          const u = new SpeechSynthesisUtterance(shot.copy);
          u.rate = 0.95;
          window.speechSynthesis?.speak(u);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [world, destination, voice]);
  return {
    snapshot,
    start,
    pause,
    resume,
    stop,
    next: () => seek(1),
    previous: () => seek(-1),
    media,
    voice,
    toggleVoice: () => {
      setVoice((v) => !v);
      spoken.current = '';
      window.speechSynthesis?.cancel();
    },
    recenter: clearLook,
    toggleRate: () => {
      const t = model.current;
      if (t) publish({ ...t, rate: t.rate === 2 ? 1 : 2 });
    },
  };
}
