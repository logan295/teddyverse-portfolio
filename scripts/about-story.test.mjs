import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { guideHarness } from './guide-harness.mjs';
import { createGuide, advanceGuide } from '../lib/world/guided-tour.mjs';
import { aboutStops, aboutMediaPreview } from '../lib/world/about-story.mjs';
import { guidedStories } from '../lib/world/guided-story.mjs';
import { aboutMediaFrame } from '../lib/world/layout.mjs';
import { aboutPoint, slideAroundRocks } from '../lib/world/navigation.mjs';
import { groundHeight } from '../lib/world/terrain.mjs';
import { SHIP_SITE, harbourRadius } from '../lib/world/ship-site.mjs';

test('guided glances wait for arrival, preserve pauses, and continue without a forced full-film wait', () => {
  let t = createGuide('work', 4);
  assert.equal(advanceGuide(t, 1, { arrived: true, ready: false }), t);
  t = advanceGuide(t, 0.016, { arrived: true, ready: true });
  assert.equal(t.phase, 'viewing');
  assert.equal(advanceGuide(t, 0.1, { hold: true }), t);
  for (let i = 0; i < 61; i++) t = advanceGuide(t, 0.1, { seconds: 6, film: true, ended: false });
  assert.equal(t.index, 1);
  assert.equal(t.phase, 'walking');
});
test('About reaches a persistent ship ending with the final plaque and ship together', () => {
  const h = guideHarness('about', 3);
  h.api.start('about', 3);
  h.tick();

  assert.equal(h.world.current.presentation.key, 'ship:ending');
  h.tick(1600);
  assert.equal(h.states[0].status, 'complete');
  assert.equal(h.world.current.presentation.key, 'ship:ending');
  assert.equal(h.goal.current, null);
  h.dispose();
});
test('every guided display pairs its physical text with media and preserves real project sources', () => {
  assert.equal(guidedStories.trail.length, 101);
  assert.equal(guidedStories.work.length, 4);
  assert.equal(guidedStories.about.length, 4);
  for (const stops of Object.values(guidedStories))
    for (const s of stops) {
      assert.notEqual(s.shots[0].kind, 'sign');
      assert(s.shots.length >= 1);
      for (const shot of s.shots) {
        assert(shot.frame.width > 0 && shot.frame.height > 0);
        assert([...shot.frame.center, ...shot.frame.normal].every(Number.isFinite));
        if (shot.preview) assert(fs.existsSync('public' + shot.preview));
      }
    }
});
test('About media retain their ratios and the supplied ship keeps the complete walking corridor dry and clear', () => {
  for (let i = 0; i < 4; i++)
    for (const [a, m] of aboutStops[i].media.entries()) {
      assert(fs.existsSync('public' + m.src));
      assert(fs.existsSync('public' + aboutMediaPreview(m.src)));
      const f = aboutMediaFrame(i, a);
      assert(Math.abs(f.width / f.height - m.width / m.height) < 1e-10);
    }
  assert(fs.existsSync('public/models/teddy-story-ship.glb'));
  assert(groundHeight(SHIP_SITE.x, SHIP_SITE.z) < SHIP_SITE.y - 1);
  for (let s = 0; s <= 49; s += 0.25) {
    const p = aboutPoint(s),
      q = slideAroundRocks(p.x, p.z);
    assert(harbourRadius(p.x, p.z) > 1.1);
    assert(Math.hypot(p.x - q.x, p.z - q.z) < 1e-6, 'blocked ' + s);
  }
});
