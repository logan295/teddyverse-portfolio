'use client';
import { useEffect, useRef, useState } from 'react';
import { RADIO_TRACKS, radioTrack, type RadioTrackId } from '@/lib/world/radio.mjs';
export function WorldRadio({
  selected,
  onSelect,
  light,
  shuffle,
  onSkip,
  onShuffle,
}: {
  selected: RadioTrackId;
  onSelect: (id: RadioTrackId) => void;
  light: boolean;
  shuffle: boolean;
  onSkip: () => void;
  onShuffle: () => void;
}) {
  const [open, setOpen] = useState(false),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  return (
    <div
      ref={root}
      className={`world-radio${light ? ' is-day' : ''}${open ? ' is-open' : ''}`}
      data-controls
    >
      <button
        ref={trigger}
        className="radio-trigger"
        aria-label={`Radio: ${radioTrack(selected).label}`}
        aria-expanded={open}
        aria-controls="radio-stations"
        data-tooltip="Radio"
        onClick={() => setOpen((v) => !v)}
      >
        {radioTrack(selected).emoji}
      </button>
      <div className="radio-transport" role="group" aria-label="Radio playback">
        <button onClick={onSkip} data-tooltip="Skip song" aria-label="Skip song">
          ⏭️
        </button>
        <button
          onClick={onShuffle}
          data-tooltip={shuffle ? 'Shuffle on' : 'Shuffle off'}
          aria-label="Shuffle music"
          aria-pressed={shuffle}
        >
          🔀
        </button>
      </div>
      {open && (
        <div
          id="radio-stations"
          className="radio-stations"
          role="group"
          aria-label="Radio stations"
        >
          {RADIO_TRACKS.map((t, i) => (
            <button
              key={t.id}
              style={{ '--station': i } as React.CSSProperties}
              aria-label={t.label}
              data-tooltip={t.label}
              aria-pressed={selected === t.id}
              onClick={() => {
                onSelect(t.id);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              {t.emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
