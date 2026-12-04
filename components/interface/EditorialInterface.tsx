'use client';
import { useEffect, useRef, type RefObject } from 'react';
import type { Movement } from '@/lib/movement/engine.mjs';
export function EditorialInterface({
  movement,
  onInfo,
  onIndex,
  onMotion,
  reduced,
}: {
  movement: RefObject<Movement>;
  onInfo: () => void;
  onIndex: () => void;
  onMotion: () => void;
  reduced: boolean;
}) {
  const status = useRef<HTMLSpanElement>(null),
    progress = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setInterval(() => {
      if (status.current)
        status.current.textContent =
          movement.current.state === 'idle'
            ? 'TAKING IT IN'
            : movement.current.state === 'deceleration'
              ? 'SLOWING DOWN'
              : movement.current.state === 'run'
                ? 'ON THE MOVE'
                : movement.current.state === 'jog'
                  ? 'GETTING AMONGST'
                  : 'WANDERING';
      if (progress.current)
        progress.current.style.transform = `scaleX(${(((movement.current.position % 12000) + 12000) % 12000) / 12000})`;
    }, 100);
    return () => clearInterval(timer);
  }, [movement]);
  return (
    <>
      <header className="editorial-header">
        <a className="wordmark" href="/" aria-label="Teddy Banker home">
          TEDDY BANKER
        </a>
        <nav aria-label="Main navigation">
          <button onClick={onInfo}>INFO</button>
          <button onClick={onIndex}>SELECT WORKS</button>
        </nav>
      </header>
      <div className="intro-note">
        PHOTOGRAPHER &amp; DIRECTOR
        <br />
        MONTANA &amp; ELSEWHERE
      </div>
      <div className="exhibition-title">
        <h1>Out amongst it.</h1>
        <p>A moving collection of photographs.</p>
      </div>
      <footer className="editorial-footer">
        <p className="foot-note">
          known to sleep in truck and not know
          <br className="desktop-break" /> what the next week holds.
        </p>
        <div className="travel-note">
          <span ref={status}>TAKING IT IN</span>
          <p>Scroll, drag, or use your arrow keys to wander.</p>
          <button className="motion-control" onClick={onMotion}>
            {reduced ? 'Enable motion' : 'Reduce motion'}
          </button>
        </div>
        <a href="mailto:bankerbankerteddy@gmail.com" className="get-in-touch">
          GET IN TOUCH
        </a>
      </footer>
      <div className="travel-progress" aria-hidden="true">
        <div ref={progress} />
      </div>
    </>
  );
}
