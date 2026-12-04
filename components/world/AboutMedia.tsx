'use client';
import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { aboutMediaPreview } from '@/lib/world/about-story.mjs';
import { useWorldTexture } from '@/hooks/useWorldTexture';
import { WorldPrint } from './WorldPrint';
import { aboutStops } from '@/lib/world/about';
import { aboutMediaFrame, inspectFrame } from '@/lib/world/layout.mjs';
import type { WorldProps, WorldPresentation } from './types';
export function AboutMedia({
  index,
  world,
  timeOfDay,
  onInspect,
}: {
  index: number;
  world: WorldProps['world'];
  timeOfDay: WorldProps['timeOfDay'];
  onInspect: (p: Omit<WorldPresentation, 'id' | 'kind' | 'zoom' | 'panX' | 'panY'>) => void;
}) {
  const [asset, setAsset] = useState(0),
    s = aboutStops[index];
  useFrame(() => {
    if (world.current.aboutStopIndex === index) {
      const next = world.current.aboutMediaIndex ?? 0;
      if (asset !== next) setAsset(next);
    }
  });
  const media = s.media[asset],
    frame = aboutMediaFrame(index, asset);
  useWorldTexture(aboutMediaPreview(s.media[(asset + 1) % s.media.length].src));
  useWorldTexture(aboutMediaPreview(s.media[(asset + s.media.length - 1) % s.media.length].src));
  return (
    <WorldPrint
      key={media.src}
      frame={frame}
      preview={aboutMediaPreview(media.src)}
      full={media.src}
      label={media.label}
      caption={s.copy + ' ' + s.detail}
      identity={'about:' + index}
      world={world}
      active
      film={media.film}
      showPlaque={false}
      timeOfDay={timeOfDay}
      onReady={() => {
        if (world.current.aboutStopIndex === index) world.current.aboutMediaReady = media.src;
      }}
      onInspect={() =>
        onInspect({
          frame: inspectFrame(frame),
          key: media.src,
          label: s.title,
          description: s.copy + ' ' + s.detail,
          credit: media.label,
          category: 'photo',
        })
      }
    />
  );
}
