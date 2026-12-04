import { photoTrailOrder, photoStopDistance, chapterAtStop } from './story.mjs';
import gallery from './gallery-media.json' with { type: 'json' };
import { workChapters, workTrail } from './work-story.mjs';
import { aboutStops, aboutMediaPreview } from './about-story.mjs';
import {
  galleryFrame,
  projectFrame,
  projectSign,
  captionSite,
  aboutSignSite,
  aboutMediaFrame,
  inspectFrame,
} from './layout.mjs';
import { plaqueLayout } from './typeset.mjs';
function plaque(site, copy, width) {
  const l = plaqueLayout({ ...copy, width, typeScale: 1.8 });
  return {
    center: [site.x, site.y + 0.3 + l.height / 2, site.z],
    normal: [Math.sin(site.yaw), 0, Math.cos(site.yaw)],
    width: width + 0.24,
    height: l.height + 0.3,
    yaw: site.yaw,
  };
}
// One view contains the display AND its physical text; neither is a separate shot.
export function displayFrame(photo, sign) {
  const r = [Math.cos(photo.yaw), 0, -Math.sin(photo.yaw)],
    n = photo.normal;
  const dx = sign.center[0] - photo.center[0],
    dz = sign.center[2] - photo.center[2];
  const sx = dx * r[0] + dz * r[2],
    depth = Math.abs(dx * n[0] + dz * n[2]);
  const lo = Math.min(-photo.width / 2, sx - sign.width / 2),
    hi = Math.max(photo.width / 2, sx + sign.width / 2);
  const bottom = Math.min(photo.center[1] - photo.height / 2, sign.center[1] - sign.height / 2),
    top = Math.max(photo.center[1] + photo.height / 2, sign.center[1] + sign.height / 2);
  return {
    ...photo,
    center: [
      photo.center[0] + (r[0] * (lo + hi)) / 2,
      (bottom + top) / 2,
      photo.center[2] + (r[2] * (lo + hi)) / 2,
    ],
    width: hi - lo + Math.min(1, depth) * 0.3,
    height: top - bottom + 0.3,
  };
}
function shot(photo, sign, key, label, preview = key, film = false, seconds = 5) {
  return {
    kind: key === 'ship:ending' ? 'scene' : 'photo',
    frame: displayFrame(inspectFrame(photo), sign),
    key,
    preview: key === 'ship:ending' ? undefined : preview,
    label,
    film,
    seconds,
  };
}
function viewpoint(frame) {
  return {
    x: frame.center[0] + frame.normal[0] * 3.4 - Math.cos(frame.yaw) * 1.2,
    z: frame.center[2] + frame.normal[2] * 3.4 + Math.sin(frame.yaw) * 1.2,
  };
}
export const guidedStories = {
  trail: photoTrailOrder.map((index, i) => {
    const f = galleryFrame(index),
      m = gallery[index],
      c = chapterAtStop(i),
      site = captionSite(f);
    const sign = {
      center: [site.x, site.y + 1.25, site.z],
      width: 2.9,
      height: 2.8,
      normal: f.normal,
      yaw: f.yaw,
    };
    return {
      distance: photoStopDistance(i),
      viewpoint: viewpoint(f),
      title: c.title,
      chapter: c.id,
      sourceIndex: i,
      shots: [shot(f, sign, m.full, c.title, m.preview, false, 3.5)],
    };
  }),
  work: workChapters.map((c, i) => {
    const f = projectFrame(i),
      sign = plaque(
        projectSign(i),
        { kicker: c.role, title: c.title, body: c.intro + ' ' + c.credits, footer: c.place },
        2.7,
      );
    return {
      distance: c.distance,
      viewpoint: viewpoint(f),
      title: c.title,
      sourceIndex: i,
      shots: workTrail
        .slice(c.start, c.end + 1)
        .map((a) => shot(f, sign, a.full, a.title, a.preview, i === 1, 6)),
    };
  }),
  about: aboutStops.map((s, i) => {
    const sign = plaque(
      aboutSignSite(i),
      { kicker: s.chapter, title: s.title, body: s.copy + ' ' + s.detail, footer: s.inscription },
      2.6,
    );
    const f = aboutMediaFrame(i);
    return {
      distance: s.distance,
      viewpoint: i === 3 ? undefined : viewpoint(f),
      title: s.title,
      sourceIndex: i,
      shots:
        i === 3
          ? [shot(f, sign, 'ship:ending', s.title, undefined, false, 9)]
          : s.media.map((m, n) =>
              shot(
                aboutMediaFrame(i, n),
                sign,
                m.src,
                m.label,
                aboutMediaPreview(m.src),
                !!m.film,
                7,
              ),
            ),
    };
  }),
};
export function guideIndex(route, sourceIndex) {
  return Math.max(0, Math.min(guidedStories[route].length - 1, sourceIndex));
}
export function guideShot(route, index, shot) {
  const stop = guidedStories[route][index];
  return stop.shots[Math.max(0, Math.min(stop.shots.length - 1, shot))];
}
