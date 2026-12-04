'use client';
import { useState } from 'react';

export function InfoView() {
  const [section, setSection] = useState<'about' | 'credits'>('about');
  return (
    <article
      className="editorial-info info-overview"
      data-section={section}
      aria-label="About Teddy Banker"
    >
      <h1>
        Down to get
        <br />
        amongst.
      </h1>
      <nav className="info-sections" aria-label="Info sections">
        <button aria-pressed={section === 'about'} onClick={() => setSection('about')}>
          ABOUT
        </button>
        <button aria-pressed={section === 'credits'} onClick={() => setSection('credits')}>
          SELECTED CREDITS
        </button>
      </nav>
      <section className="info-about" aria-label="Biography">
        <p>My name is Teddy Banker, I’m a photographer and director based in Montana.</p>
        <p>Born in Boston. Raised in Portland, Oregon. Living in Montana.</p>
        <p>known to sleep in truck and not know what the next week holds. down to get amongst.</p>
        <p>
          Montana State University
          <br />
          BFA Photography, 2024
        </p>
      </section>
      <section className="selected-credits" aria-label="Selected credits">
        <h2>Selected credits</h2>
        <p>
          FORD x GOOGLE — Stills Photographer
          <br />
          via Farm League and Wieden + Kennedy
        </p>
        <p>LEATHERMAN (spec) — Director</p>
        <p>MEATEATER — Stills Photographer / Camera Operator</p>
        <p>FIRST LITE — Grip / Photo Assist</p>
        <p>ATORIE — New York Fashion Week, Director of Photography</p>
      </section>
      <div className="info-contact">
        <a className="info-email" href="mailto:bankerbankerteddy@gmail.com">
          bankerbankerteddy@gmail.com
        </a>
        <div className="info-links">
          <a href="https://www.instagram.com/teddy.banker/" target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a
            href="https://www.linkedin.com/in/teddy-banker-232b86146/"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn
          </a>
          <a href="tel:+15038533429">+1 503.853.3429</a>
        </div>
      </div>
    </article>
  );
}
