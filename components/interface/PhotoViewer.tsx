'use client';
import { useRef, useState, useEffect } from 'react';
import { photographs } from '@/lib/photographs';
export function PhotoViewer({
  index = 0,
  asset,
}: {
  index?: number;
  asset?: { src: string; alt: string };
}) {
  const surface = useRef<HTMLDivElement>(null);
  const photo = photographs[index],
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const full =
    asset?.src ||
    photo.src.replace('/photography/', '/world/photography/clean/').replace('.jpg', '.webp');
  const change = (v: number) => {
    setZoom(Math.max(1, Math.min(5, v)));
    if (v <= 1) setPan({ x: 0, y: 0 });
  };
  useEffect(() => {
    const node = surface.current;
    if (!node) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => {
        const next = Math.max(1, Math.min(5, z * Math.exp(-e.deltaY * 0.0015)));
        if (next === 1) setPan({ x: 0, y: 0 });
        return next;
      });
    };
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, []);
  return (
    <div className="photo-viewer">
      <div className="photo-zoom-controls" data-controls>
        <button onClick={() => change(zoom - 0.5)} aria-label="Zoom out">
          −
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button onClick={() => change(zoom + 0.5)} aria-label="Zoom in">
          +
        </button>
        <button onClick={() => change(1)}>Fit</button>
      </div>
      <div
        ref={surface}
        className={`zoom-surface ${zoom > 1 ? 'is-zoomed' : ''}`}
        onDoubleClick={() => change(zoom > 1 ? 1 : 2.5)}
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
        }}
        onPointerMove={(e) => {
          if (drag.current)
            setPan({
              x: drag.current.px + e.clientX - drag.current.x,
              y: drag.current.py + e.clientY - drag.current.y,
            });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <img
          src={full}
          alt={asset?.alt || photo.alt}
          draggable={false}
          style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})` }}
          onError={(e) => {
            const fallback = asset ? asset.src.replace('/full/', '/') : photo.src;
            if (!e.currentTarget.src.endsWith(fallback)) e.currentTarget.src = fallback;
          }}
        />
      </div>
      <p className="zoom-note">Double-click to zoom · Drag to explore</p>
    </div>
  );
}
