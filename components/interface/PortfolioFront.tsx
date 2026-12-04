'use client';

import styles from './PortfolioFront.module.css';

const accolades = [
  { note: 'LITTLE BLACK BOOK ONLINE AD OF THE YEAR : PHOTOGRAPHY', title: 'FORD x GOOGLE' },
  { note: 'MONTANA STATE UNDERGRADUATE RESEARCH AWARD', title: 'SLEEPS IN OR AROUND TRUCK' },
  { note: 'KNOWS THE SALT LAKE CITY HOUSEWIVES', title: 'WANTS TO OWN GOATS' },
  { note: 'ONCE WAS ON AUX FOR ZION WILLIAMSON', title: 'NEVER CAUGHT IN AVALANCHE (yet eek)' },
  {
    note: 'CAN MEND A FENCE ON A RANCH IN A QUICK-ISH TIME',
    title: 'BUSSED FROM KENYA TO ETHIOPIA',
  },
];

export function PortfolioFront({
  onEnter,
  onWork,
  ready,
}: {
  onEnter: () => void;
  ready: boolean;
  onWork: (i: number) => void;
}) {
  return (
    <div className={`portfolio-front ${styles.page}`}>
      <section className={styles.introduction} aria-label="Teddy Banker, photographer and director">
        <h1 className={styles.title}>Out amongst it.</h1>
        <p className={styles.intro}>
          My name is Teddy Banker, I’m a photographer and director based in Montana. Check out my{' '}
          <button className={styles.inlineLink} onClick={onEnter}>
            portfolio
          </button>{' '}
          or recent{' '}
          <button className={styles.inlineLink} onClick={() => onWork(0)}>
            directing work.
          </button>
        </p>

        <div className={styles.portal}>
          <button className={styles.portalLabel} onClick={onEnter}>
            DONT OPEN
          </button>
          <button
            className={styles.portalAnchor}
            data-portal-anchor
            aria-label="DONT OPEN — enter Teddy’s world"
            aria-busy={!ready}
            onClick={onEnter}
          >
            {!ready && (
              <img
                className={styles.doorStill}
                src="/world/door-still.svg"
                width={150}
                height={270}
                alt=""
                fetchPriority="high"
              />
            )}
          </button>
        </div>

        <figure className={styles.counterweight}>
          <img
            src="/world/home/fast/photo-0-960.webp"
            srcSet="/world/home/fast/photo-0-480.webp 480w, /world/home/fast/photo-0-960.webp 960w"
            sizes="(max-width: 767px) 45vw, 25vw"
            width={2500}
            height={1667}
            alt="Lightning opening the sky above a road"
          />
        </figure>

        <div className={styles.projects} aria-label="Selected work">
          <p className={styles.selectionLabel}>Select works</p>
          <button className={`${styles.project} ${styles.ford}`} onClick={() => onWork(0)}>
            <img
              src="/world/home/fast/photo-1-960.webp"
              srcSet="/world/home/fast/photo-1-480.webp 480w, /world/home/fast/photo-1-960.webp 960w"
              sizes="(max-width: 767px) 45vw, 25vw"
              alt="Ford vehicles on a mountain road, photographed by Teddy Banker"
              width={4000}
              height={6000}
              decoding="async"
              fetchPriority="high"
            />
            <span>FORD x GOOGLE</span>
          </button>
          <button className={`${styles.project} ${styles.leatherman}`} onClick={() => onWork(1)}>
            <img
              src="/world/home/fast/photo-2-960.webp"
              srcSet="/world/home/fast/photo-2-480.webp 480w, /world/home/fast/photo-2-960.webp 960w"
              sizes="(max-width: 767px) 45vw, 25vw"
              alt="A welder at work beneath an American flag"
              width={4000}
              height={6000}
              decoding="async"
              fetchPriority="high"
            />
            <span className={styles.underlined}>LEATHERMAN</span>
          </button>
          <div className={styles.keenFeature}>
            <div className={styles.latest}>
              <h2>Latest Project</h2>
              <button onClick={() => onWork(2)}>SPEC FOR KEEN</button>
            </div>
            <button className={`${styles.project} ${styles.keen}`} onClick={() => onWork(2)}>
              <img
                src="/world/home/fast/photo-3-960.webp"
                srcSet="/world/home/fast/photo-3-480.webp 480w, /world/home/fast/photo-3-960.webp 960w"
                sizes="(max-width: 767px) 45vw, 25vw"
                alt="Keen climbing shoe with the words Don’t Leave Me Hanging"
                width={792}
                height={612}
              />
              <span>KEEN (spec)</span>
            </button>
          </div>
          <button className={`${styles.project} ${styles.portfolio}`} onClick={onEnter}>
            <img
              src="/world/home/fast/photo-4-960.webp"
              srcSet="/world/home/fast/photo-4-480.webp 480w, /world/home/fast/photo-4-960.webp 960w"
              sizes="(max-width: 767px) 45vw, 25vw"
              alt="Black and white photograph of a person standing in snow beneath power lines"
              width={1000}
              height={667}
            />
            <span>PORTFOLIO</span>
          </button>
        </div>
      </section>
      <section className={styles.fieldNotes} aria-label="Out amongst it">
        <img
          className={styles.cowboys}
          src="/world/home/fast/photo-5-960.webp"
          srcSet="/world/home/fast/photo-5-480.webp 480w, /world/home/fast/photo-5-960.webp 960w"
          sizes="(max-width: 767px) 45vw, 25vw"
          alt="Two cowboys watching a rodeo from beside a barrel"
          width={2203}
          height={1468}
          loading="lazy"
        />
        <p className={styles.statement}>
          known to sleep in truck and not know what the next week holds. down to get amongst.
        </p>
        <p className={styles.quote}>“ships are safest at harbor but made for the sea”</p>
        <button className={styles.grivel} onClick={() => onWork(3)}>
          <img
            src="/world/home/fast/photo-6-960.webp"
            srcSet="/world/home/fast/photo-6-480.webp 480w, /world/home/fast/photo-6-960.webp 960w"
            sizes="(max-width: 767px) 45vw, 25vw"
            alt="Ice climber ascending a frozen waterfall using Grivel equipment"
            width={3264}
            height={4896}
            loading="lazy"
          />
          <span>
            GRIVEL - <i>DARK MACHINE</i>
          </span>
        </button>
      </section>

      <section className={styles.accolades} aria-label="Accolades and contact">
        <h2 className={styles.accoladesHeading}>
          Accolades and
          <br />
          such
        </h2>
        <img
          className={styles.pilgrim}
          src="/world/home/fast/photo-7-960.webp"
          srcSet="/world/home/fast/photo-7-480.webp 480w, /world/home/fast/photo-7-960.webp 960w"
          sizes="(max-width: 767px) 45vw, 25vw"
          alt="White sneakers and a blue Pilgrim Surf package on a wooden floor"
          width={1000}
          height={1500}
          loading="lazy"
        />
        <dl className={styles.accoladeList}>
          {accolades.map((award, index) => (
            <div className={styles.accolade} key={index}>
              <dt>{award.note}</dt>
              <dd>{award.title}</dd>
            </div>
          ))}
        </dl>
        <address className={styles.contact}>
          <span>TEDDY BANKER</span>
          <a href="tel:+15038533429">+1 503.853.3429</a>
          <span>+! %)#.*%#.#$@(</span>
          <a className={styles.email} href="mailto:bankerbankerteddy@gmail.com">
            bankerbankerteddy@gmail.com
          </a>
        </address>
        <button className={styles.portfolioButton} onClick={onEnter}>
          PORTFOLIO HERE
          <br />
          WOOO!!!
        </button>
        <footer className={styles.socials}>
          <a href="https://www.instagram.com/teddy.banker/" target="_blank" rel="noreferrer">
            Instagram
          </a>
          , <a href="mailto:bankerbankerteddy@gmail.com">Email</a>,{' '}
          <a
            href="https://www.linkedin.com/in/teddy-banker-232b86146/"
            target="_blank"
            rel="noreferrer"
          >
            Linkedin
          </a>
        </footer>
      </section>
    </div>
  );
}
