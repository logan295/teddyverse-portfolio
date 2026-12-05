'use client';
import { WorldControlHints } from './WorldControlHints';
import { useEffect, useState, useRef } from 'react';
import type { RefObject } from 'react';
import { photoTrailOrder, nearestPhotoStop } from '@/lib/story';
import { workChapters, workTrail, nearestWorkScene } from '@/lib/world/work-story.mjs';
import { WorldMoreControls } from './WorldMoreControls';
import { WorldRadio } from './WorldRadio';
import type { RadioTrackId } from '@/lib/world/radio.mjs';
import { WorldJoystick } from './WorldJoystick';
import type { Movement } from '@/lib/movement/engine.mjs';
import type { Journey, WorldState, WorldPresentation } from './types';
type Props = {
  mode: Journey;
  onJourney: (m: Journey) => void;
  onInfo: () => void;
  onIndex: () => void;
  onPhoto: (i: number) => void;
  onWork: (i: number) => void;
  onWorkInspect: (i: number) => void;
  onTravel: (x: number) => void;
  onExplore: () => void;
  onDiscovery: () => void;
  movement: RefObject<Movement>;
  world: RefObject<WorldState>;
  reduced: boolean;
  onMotion: () => void;
  timeOfDay: 'day' | 'sunset' | 'night';
  onTimeOfDay: (v: 'day' | 'sunset' | 'night') => void;
  outfit: 'casual' | 'field' | 'cowboy';
  onOutfit: () => void;
  cameraEquipped: boolean;
  onCamera: () => void;
  onTank: () => void;
  onAction: (v: 'samba' | 'jump' | 'wave') => void;
  action?: string;
  onMove: (x: number, y: number) => void;
  inspection: WorldPresentation | null;
  onCloseInspection: () => void;
  onInspectZoom: (n: number) => void;
  onInspectAsset: (n: number) => void;
  onFilm: () => void;
  onFilmSound: () => void;
  onFirework: () => void;
  radio: RadioTrackId;
  shuffle: boolean;
  onRadioSkip: () => void;
  onRadioShuffle: () => void;
  onRadio: (id: RadioTrackId) => void;
  sound: boolean;
  onSound: () => void;
};
export function WorldHud(p: Props) {
  const inside = !['portfolio', 'entering'].includes(p.mode),
    [zoom, setZoom] = useState(1),
    [film, setFilm] = useState({ playing: false, muted: true }),
    bar = useRef<HTMLDivElement>(null);
  const [, refresh] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      const w = p.world.current;
      setZoom(w.presentation?.zoom ?? 1);
      setFilm({
        playing: !!w.mediaPlayback?.playing,
        muted: w.mediaPlayback?.muted ?? true,
      });
      w.hudTop = bar.current?.getClientRects().length
        ? bar.current.getBoundingClientRect().top / innerHeight
        : 0.9;
      refresh((v) => v + 1);
    }, 220);
    return () => clearInterval(id);
  }, [p.world]);
  function choose(m: Journey) {
    p.onJourney(m);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as Element)?.closest?.('button,a,input,textarea,dialog') ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (e.code === 'Space' && inside && !p.inspection) {
        e.preventDefault();
        if (!e.repeat && !p.reduced) p.onAction?.('jump');
        return;
      }
      if (e.code === 'KeyE' && !p.inspection && inside && p.world.current.hoveredArt) {
        const hit = p.world.current.hoveredArt;
        if (hit.startsWith('gallery:')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          p.onPhoto(
            hit?.startsWith('gallery:')
              ? Number(hit.split(':')[1])
              : photoTrailOrder[nearestPhotoStop(p.world.current.playerX)],
          );
        } else if (hit.startsWith('project:')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          p.onWorkInspect(workChapters[Number(hit.split(':')[1])]?.start ?? 0);
        }
      }
    };
    window.addEventListener('keydown', key, { capture: true });
    return () => window.removeEventListener('keydown', key, { capture: true });
  }, [p, inside]);
  const project =
    p.inspection?.workIndex === undefined
      ? null
      : workChapters[workTrail[p.inspection.workIndex].project];
  return (
    <>
      <header
        className="world-header salon-header"
        style={
          inside
            ? {
                color: p.timeOfDay === 'day' ? '#28382d' : '#f4ecdc',
                textShadow: p.timeOfDay === 'day' ? '0 1px 3px #f5eed777' : '0 1px 5px #15221c',
              }
            : undefined
        }
      >
        <button className="wordmark" onClick={() => choose('portfolio')}>
          TEDDY BANKER
        </button>
        {inside ? (
          <nav className="world-route-buttons" aria-label="World paths">
            <button aria-label="Home" onClick={() => choose('landing')}>
              Home
            </button>
            <button onClick={p.onInfo}>Info</button>
          </nav>
        ) : (
          <nav className="home-navigation" aria-label="Main navigation">
            <div className="home-pages">
              <button onClick={p.onInfo}>INFO</button>
              <button onClick={p.onIndex}>WORK</button>
              <a href="mailto:bankerbankerteddy@gmail.com">EMAIL</a>
            </div>
            <div className="home-socials">
              <a
                href="https://www.linkedin.com/in/teddy-banker-232b86146/"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                data-tooltip="LinkedIn"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <path d="M9 2H4a2 2 0 0 0-2 2v5m0 3v8a2 2 0 0 0 2 2h5m3 0h8a2 2 0 0 0 2-2v-8m0-3V4a2 2 0 0 0-2-2h-8M7 10v8m5 0v-8m0 3a3 3 0 0 1 6 0v5" />
                  <circle cx="7" cy="6.5" r=".9" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/teddy.banker/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                data-tooltip="Instagram"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <path d="M10 2H7a5 5 0 0 0-5 5v3m0 4v3a5 5 0 0 0 5 5h3m4 0h3a5 5 0 0 0 5-5v-3m0-4V7a5 5 0 0 0-5-5h-3" />
                  <circle cx="12" cy="12" r="4.5" strokeDasharray="12.4 1.7" />
                  <circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </nav>
        )}
      </header>
      {inside && (
        <>
          <WorldControlHints />
          <WorldRadio
            selected={p.radio}
            onSelect={p.onRadio}
            light={p.timeOfDay === 'day'}
            shuffle={p.shuffle}
            onSkip={p.onRadioSkip}
            onShuffle={p.onRadioShuffle}
          />
          <div
            className="world-control-dock"
            style={
              p.timeOfDay === 'day'
                ? { color: '#28382d', textShadow: '0 1px 3px #f5eed777' }
                : undefined
            }
            data-controls
            aria-label="World controls"
          >
            <div className="world-sky-buttons" aria-label="Time of day">
              {(['day', 'sunset', 'night'] as const).map((t) => (
                <button key={t} aria-pressed={p.timeOfDay === t} onClick={() => p.onTimeOfDay(t)}>
                  {t[0].toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
            <div className="world-action-buttons">
              <button data-tooltip="Change outfit" aria-label="Change outfit" onClick={p.onOutfit}>
                {p.outfit === 'cowboy' ? '🤠' : '👕'}
              </button>
              <button
                data-tooltip="Film camera"
                aria-label="Equip film camera"
                aria-pressed={p.cameraEquipped}
                onClick={p.onCamera}
              >
                📷
              </button>
              <button
                data-tooltip="Dance"
                aria-label="Dance"
                disabled={p.reduced}
                onClick={() => p.onAction('samba')}
              >
                💃
              </button>
              <button
                data-tooltip={p.sound ? 'Mute music' : 'Music on'}
                aria-label={p.sound ? 'Mute music' : 'Music on'}
                aria-pressed={p.sound}
                onClick={p.onSound}
              >
                {p.sound ? '🔊' : '🔈'}
              </button>
              {
                <button
                  className="fireworks-emoji"
                  data-tooltip="Launch fireworks"
                  aria-label="Launch fireworks"
                  onClick={p.onFirework}
                >
                  <span aria-hidden="true">🎆</span>
                </button>
              }
              <WorldMoreControls>
                <button
                  data-tooltip="Jump · space"
                  aria-label="Jump"
                  disabled={p.reduced}
                  onClick={() => p.onAction('jump')}
                >
                  ↑
                </button>
                <button
                  data-tooltip="Wave"
                  aria-label="Wave"
                  disabled={p.reduced}
                  onClick={() => p.onAction('wave')}
                >
                  👋
                </button>
                <button data-tooltip="Inspect tank" aria-label="Inspect tank" onClick={p.onTank}>
                  <svg
                    width="24"
                    height="20"
                    viewBox="0 0 28 22"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  >
                    <path d="M2 13h22l2 3-2 3H4l-2-3zM7 13V9h13l3 4M11 9V5h6v4M17 6h10" />
                    <circle cx="7" cy="16" r="1.5" />
                    <circle cx="13" cy="16" r="1.5" />
                    <circle cx="20" cy="16" r="1.5" />
                  </svg>
                </button>
                <button
                  data-tooltip="Reduce motion"
                  aria-label="Reduce motion"
                  aria-pressed={p.reduced}
                  onClick={p.onMotion}
                >
                  ◌
                </button>
              </WorldMoreControls>
            </div>
          </div>
          <nav className="world-path-shortcuts" aria-label="Explore paths" data-controls>
            {(['trail', 'work', 'about'] as const).map((path, i) => (
              <button key={path} aria-pressed={p.mode === path} onClick={() => choose(path)}>
                {['Gallery', 'Select works', 'About'][i]}
              </button>
            ))}
          </nav>
          {inside && (
            <div className="world-minimal-joystick" data-controls>
              <WorldJoystick onMove={p.onMove} disabled={!!p.inspection} size={100} />
            </div>
          )}
          {p.inspection && (
            <div
              ref={bar}
              className="world-inspection-controls"
              data-controls
              aria-label="Photograph controls"
            >
              <button aria-label="Zoom out" onClick={() => p.onInspectZoom(-0.3)}>
                −
              </button>
              <span>{Math.round(zoom * 100)}%</span>
              <button aria-label="Zoom in" onClick={() => p.onInspectZoom(0.3)}>
                +
              </button>
              <button
                aria-label="Fit display"
                data-tooltip="Fit display"
                onClick={() => p.onInspectZoom(1 - zoom)}
              >
                Fit
              </button>
              {project && (
                <>
                  <button
                    aria-label="Previous project photograph"
                    onClick={() => p.onInspectAsset(-1)}
                  >
                    ‹
                  </button>
                  <button aria-label="Next project photograph" onClick={() => p.onInspectAsset(1)}>
                    ›
                  </button>
                </>
              )}
              {p.inspection.key.includes('leatherman') && (
                <button onClick={p.onFilm}>{film.playing ? 'Ⅱ' : '▶'}</button>
              )}
              <button
                className="world-continue"
                data-tooltip="Back to exploring"
                aria-label="Back to exploring"
                onClick={p.onCloseInspection}
              >
                ↩
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
