'use client';
import { useEffect, useRef, type RefObject } from 'react';
import type { Movement } from '@/lib/movement/engine.mjs';
import type { Appearance } from '@/lib/configuration/defaults';
import { photographs } from '@/lib/photographs';
export function PhotographyGallery({
  movement,
  config,
  onOpen,
  reduced,
}: {
  movement: RefObject<Movement>;
  config: Appearance;
  onOpen: (index: number) => void;
  reduced: boolean;
}) {
  const root = useRef<HTMLDivElement>(null),
    live = useRef(config);
  live.current = config;
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      const cfg = live.current;
      const nodes = root.current?.children;
      if (nodes) {
        const unit = innerWidth < 700 ? Math.min(innerWidth * 0.87, 450) : 580;
        const pitch = unit + cfg.spacing;
        const total = photographs.length * pitch;
        const start = (innerWidth - unit * cfg.galleryScale) / 2;
        Array.from(nodes).forEach((node, i) => {
          const position = cfg.loop
            ? movement.current.position
            : Math.max(0, Math.min(movement.current.position, (photographs.length - 1) * pitch));
          const raw = i * pitch - position * cfg.gallerySpeed;
          const x = cfg.loop ? ((((raw + pitch) % total) + total) % total) - pitch : raw;
          const center = start + x;
          const d = (center - innerWidth / 2) / innerWidth;
          const y = reduced ? 0 : d * d * 40 * cfg.curvature;
          const element = node as HTMLElement;
          element.style.width = `${unit * cfg.galleryScale}px`;
          element.style.transform = `translate3d(${center}px,${y}px,${-Math.min(Math.abs(d), 2) * cfg.depth * 0.06}px) rotateY(${reduced ? 0 : -d * cfg.curvature * 3}deg)`;
          element.style.visibility =
            center < innerWidth + pitch && center > -pitch * 1.5 ? 'visible' : 'hidden';
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [movement, reduced]);
  return (
    <div
      className="gallery-layer"
      style={{ opacity: config.backgroundPreview ? 0.1 : 1 }}
      aria-label="Teddy’s photography exhibition"
    >
      <div ref={root} className="photography-track">
        {photographs.map((photo, i) => (
          <figure
            className={`photograph composition-${i % 5}`}
            key={photo.src}
            style={{ '--vertical': config.vertical } as React.CSSProperties}
          >
            <button aria-label={`View photograph ${i + 1}: ${photo.alt}`} onClick={() => onOpen(i)}>
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading={i < 3 ? 'eager' : 'lazy'}
                draggable={false}
              />
            </button>
            <figcaption>
              <span>{photo.title}</span>
              <span>
                {String(i + 1).padStart(2, '0')} / {photographs.length}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
