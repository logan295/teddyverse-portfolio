'use client';
import { useEffect, useRef } from 'react';
import { photoTrailOrder } from '@/lib/story';
import { photographs } from '@/lib/photographs';
import { caseStudies } from '@/lib/case-studies';
import { CaseStudyView } from './CaseStudyView';
import { PhotoViewer } from './PhotoViewer';
import { InfoView } from './InfoView';
type View =
  | { type: 'info' }
  | { type: 'index' }
  | { type: 'photo'; index: number }
  | { type: 'work'; index: number }
  | { type: 'asset'; src: string; alt: string; returnWork: number }
  | null;
export function PortfolioDialog({
  view,
  onClose,
  onPhoto,
  onWork = () => {},
  onAsset,
}: {
  view: View;
  onClose: () => void;
  onPhoto: (i: number) => void;
  onWork?: (i: number) => void;
  onAsset?: (src: string, alt: string, work: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (view && !d?.open) d?.showModal();
    if (!view && d?.open) d.close();
    if (d) d.scrollTop = 0;
  }, [view]);
  return (
    <dialog
      ref={dialog}
      className={`portfolio-dialog world-dialog ${view?.type === 'info' ? 'info-dialog' : ''} ${view?.type === 'photo' || view?.type === 'asset' ? 'photo-dialog' : ''}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header className="page-header">
        <button className="wordmark" onClick={onClose}>
          TEDDY BANKER
        </button>
        <button onClick={onClose} aria-label="Close">
          {view?.type === 'info'
            ? 'BACK'
            : view?.type === 'asset'
              ? 'BACK TO CASE STUDY'
              : 'BACK TO THE JOURNEY'}
        </button>
      </header>
      {view?.type === 'work' ? (
        <CaseStudyView
          index={view.index}
          onWork={onWork}
          onInspect={(src, alt) => onAsset?.(src, alt, view.index)}
        />
      ) : view?.type === 'asset' ? (
        <PhotoViewer key={view.src} asset={{ src: view.src, alt: view.alt }} />
      ) : view?.type === 'photo' ? (
        <PhotoViewer key={view.index} index={view.index} />
      ) : view?.type === 'info' ? (
        <InfoView />
      ) : view?.type === 'index' ? (
        <article className="editorial-index">
          <h1>Select works.</h1>
          <div className="project-index">
            {caseStudies.map((c, i) => (
              <button key={c.slug} onClick={() => onWork(i)}>
                {c.images[0] ? (
                  <img src={c.images[0].replace('.jpg', '.webp')} alt={c.title} />
                ) : (
                  <span className="project-text-image">{c.title}</span>
                )}
              </button>
            ))}
          </div>
          <h2>Photographs.</h2>
          <div className="photo-index">
            {photoTrailOrder.map((i) => {
              const p = photographs[i];
              return (
                <button key={p.src} onClick={() => onPhoto(i)}>
                  <img
                    src={p.src
                      .replace('/photography/', '/world/photography/preview/')
                      .replace('.jpg', '.webp')}
                    alt={p.alt}
                    loading="lazy"
                  />
                </button>
              );
            })}
          </div>
        </article>
      ) : null}
    </dialog>
  );
}
export type { View };
