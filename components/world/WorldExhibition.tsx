'use client';
import { Suspense, useEffect, useState } from 'react';
import { photoFrame } from '@/lib/world/stops';
import { nearestPhotoStop, photoTrailOrder } from '@/lib/story';
import { photographs } from '@/lib/photographs';
import { trailDistanceAtX } from '@/lib/world/terrain.mjs';
import captions from '@/lib/world/gallery-captions.json';
import { WorldPrint } from './WorldPrint';
import { DistantGallery } from './DistantGallery';
import type { WorldProps } from './types';
export const worldPhoto = (src: string) =>
  src.replace('/photography/', '/world/photography/preview/').replace('.jpg', '.webp');
export function WorldExhibition({
  world,
  onOpen,
  mode,
  timeOfDay,
  onSign,
}: Pick<WorldProps, 'world' | 'mode' | 'timeOfDay'> & {
  onOpen: (i: number) => void;
  onSign: import('react').ComponentProps<typeof WorldPrint>['onSign'];
}) {
  const [center, setCenter] = useState(() =>
    nearestPhotoStop(trailDistanceAtX(world.current.position.x)),
  );
  useEffect(() => {
    const id = setInterval(
      () => setCenter(nearestPhotoStop(trailDistanceAtX(world.current.position.x))),
      150,
    );
    return () => clearInterval(id);
  }, [world]);
  return (
    <>
      <Suspense fallback={null}>
        <DistantGallery start={Math.max(0, center - 3)} end={center + 5} />
      </Suspense>
      {photoTrailOrder.slice(Math.max(0, center - 3), center + 5).map((index) => {
        const photo = photographs[index],
          stop = photoTrailOrder.indexOf(index);
        return (
          <WorldPrint
            key={index}
            galleryIndex={index}
            onSign={onSign}
            frame={photoFrame(index)}
            preview={worldPhoto(photo.src)}
            full={photo.src
              .replace('/photography/', '/world/photography/clean/')
              .replace('.jpg', '.webp')}
            identity={'gallery:' + index}
            label={captions[index].title}
            caption={captions[index].copy}
            timeOfDay={timeOfDay}
            world={world}
            onInspect={() => onOpen(index)}
            active
          />
        );
      })}
    </>
  );
}
