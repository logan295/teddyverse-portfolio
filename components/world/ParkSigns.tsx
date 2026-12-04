'use client';
import { workChapters, workTrail } from '@/lib/world/work-story.mjs';
import { projectFrame, projectSign } from '@/lib/world/layout.mjs';
import { plaqueLayout } from '@/lib/world/typeset.mjs';
import { WorldPrint } from './WorldPrint';
import { ArtPlaque } from './ArtPlaque';
import { DirectorsChair } from './DirectorsChair';
import type { WorldProps, WorldPresentation } from './types';
export function ParkSigns({
  world,
  mode,
  timeOfDay,
  onWork,
  onInspect,
  onSign,
}: Pick<WorldProps, 'world' | 'mode' | 'timeOfDay'> & {
  onWork: (i: number) => void;
  onInspect: (i: number) => void;
  onInfo: () => void;
  onSign: (s: Omit<WorldPresentation, 'id' | 'kind' | 'zoom' | 'panX' | 'panY'>) => void;
}) {
  return (
    <group>
      {workChapters.map((chapter, i) => {
        const f = projectFrame(i),
          site = projectSign(i),
          assets = workTrail.slice(chapter.start, chapter.end + 1),
          body = chapter.intro + ' ' + chapter.credits,
          footer = chapter.place,
          l = plaqueLayout({
            kicker: chapter.role,
            title: chapter.title,
            body,
            footer,
            width: 2.7,
            typeScale: 1.8,
          });
        return (
          <group key={chapter.title}>
            <WorldPrint
              frame={f}
              onSign={onSign}
              preview={assets[0].preview}
              full={assets[0].full}
              label={chapter.title}
              caption={assets[0].detail}
              showPlaque={false}
              slides={assets.map((a) => ({
                preview: a.preview,
                full: a.full,
                index: a.index,
                title: a.title,
                copy: a.detail,
              }))}
              identity={'project:' + i}
              world={world}
              timeOfDay={timeOfDay}
              active
              film={i === 1}
              onInspect={(n) => onInspect(n ?? chapter.start)}
            />
            <ArtPlaque
              position={[site.x, site.y, site.z]}
              rotation={[0, site.yaw, 0]}
              kicker={chapter.role}
              title={chapter.title}
              body={body}
              footer={footer}
              width={2.7}
              typeScale={1.8}
              onHover={(value) => {
                world.current.hoveredArt = value ? 'sign:project:' + i : undefined;
              }}
              onInspect={() =>
                onSign({
                  frame: {
                    center: [site.x, site.y + 0.3 + l.height / 2, site.z],
                    normal: [Math.sin(site.yaw), 0, Math.cos(site.yaw)],
                    yaw: site.yaw,
                    width: 2.8,
                    height: l.height + 0.15,
                  },
                  key: 'sign:project:' + i,
                  label: chapter.title,
                  description: body,
                  credit: footer,
                  href: chapter.href,
                  category: 'sign',
                })
              }
            />
          </group>
        );
      })}
    </group>
  );
}
