'use client';
import { caseStudies } from '@/lib/case-studies';
export function CaseStudyView({
  index,
  onWork,
  onInspect,
}: {
  index: number;
  onWork: (i: number) => void;
  onInspect?: (src: string, alt: string) => void;
}) {
  const c = caseStudies[index];
  return (
    <article className="case-study">
      <div className="case-copy">
        <h1>{c.title}</h1>
        <p className="case-description">{c.description}</p>
        <div className="case-place">
          <p>{c.date}</p>
          <p>{c.place}</p>
        </div>
        <dl>
          {c.credits.map(([role, name]) => (
            <div key={role}>
              <dt>{role}</dt>
              <dd>{name}</dd>
            </div>
          ))}
        </dl>
        <a href={c.href} target="_blank" rel="noreferrer">
          {c.slug === 'leatherman' ? 'Watch the film' : 'View original case study'}
        </a>
        <a href={`/world?project=${c.slug}`}>Walk this story in the Teddyverse →</a>
      </div>
      <div className="case-images">
        {c.slug === 'leatherman' && (
          <video
            controls
            playsInline
            preload="metadata"
            poster="/world/projects/clean/leatherman-0.webp"
            src="/world/projects/leatherman.mp4"
          />
        )}
        {c.images.map((image, i) => (
          <img
            onClick={() =>
              onInspect?.(
                image.replace('/projects/', '/projects/clean/').replace('.jpg', '.webp'),
                `${c.title} — photograph ${i + 1}`,
              )
            }
            style={{ cursor: 'zoom-in' }}
            key={image}
            src={image.replace('/projects/', '/projects/clean/').replace('.jpg', '.webp')}
            alt={`${c.title} — photograph ${i + 1} by Teddy Banker`}
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
        {c.images.length === 0 && (
          <a className="case-original" href={c.href} target="_blank" rel="noreferrer">
            <span>{c.title}</span>
            <span>
              {c.slug === 'leatherman' ? 'Watch the film' : 'Explore the original project'}
            </span>
          </a>
        )}
      </div>
      <footer className="case-next">
        <button onClick={() => onWork((index + 1) % caseStudies.length)}>
          NEXT PROJECT · {caseStudies[(index + 1) % caseStudies.length].title}
        </button>
      </footer>
    </article>
  );
}
