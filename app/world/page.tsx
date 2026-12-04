import PortfolioExperience from '@/components/PortfolioExperience';
import { aboutStops } from '@/lib/world/about';
import { workChapters } from '@/lib/world/work-story.mjs';
import { storyChapters, photoStopDistance } from '@/lib/story';
export const metadata = { title: 'Teddy Banker — The Teddyverse' };
export default async function WorldPage({
  searchParams,
}: {
  searchParams: Promise<{ chapter?: string; project?: string; path?: string; stop?: string }>;
}) {
  const query = await searchParams;
  const about = query.path === 'about',
    aboutIndex = Math.max(0, Math.min(aboutStops.length - 1, Number(query.stop) || 0));
  const chapter = storyChapters.find((c) => c.id === query.chapter);
  const project = ['ford-x-google', 'leatherman', 'keen', 'grivel'].indexOf(query.project ?? '');
  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/world/rogland-sunset-rich-v3-4k.webp"
        fetchPriority="high"
      />
      <PortfolioExperience
        key={
          about
            ? 'about-' + aboutIndex
            : project >= 0
              ? 'work-' + project
              : chapter?.id || 'trailhead'
        }
        initialMode={about ? 'about' : project >= 0 ? 'work' : chapter ? 'trail' : 'landing'}
        initialPosition={
          about
            ? aboutStops[aboutIndex].distance
            : project >= 0
              ? workChapters[project].distance
              : chapter
                ? photoStopDistance(chapter.start)
                : 0
        }
      />
    </>
  );
}
