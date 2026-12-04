import gallery from './gallery-route.json' with { type: 'json' };
export const photoTrailOrder = gallery.order;
export const PHOTO_SPACING = 7.5;
export const GALLERY_START = 10;
export const GALLERY_END = GALLERY_START + (photoTrailOrder.length - 1) * PHOTO_SPACING + 12;
export const storyChapters = gallery.chapters.map((c, i) => ({
  ...c,
  transition:
    i < gallery.chapters.length - 1 ? 'Continue to ' + gallery.chapters[i + 1].title : 'Meet Teddy',
}));
export const photoStopDistance = (stop) =>
  GALLERY_START + Math.max(0, Math.min(photoTrailOrder.length - 1, stop)) * PHOTO_SPACING;
export const chapterAtStop = (stop) =>
  storyChapters.find((c) => stop >= c.start && stop <= c.end) ||
  storyChapters[stop < 0 ? 0 : storyChapters.length - 1];
export const nearestPhotoStop = (distance) =>
  Math.max(
    0,
    Math.min(photoTrailOrder.length - 1, Math.round((distance - GALLERY_START) / PHOTO_SPACING)),
  );
export function trailStep(stop) {
  const index = Math.max(0, Math.min(photoTrailOrder.length - 1, Math.round(stop))),
    chapter = chapterAtStop(index);
  if (index === photoTrailOrder.length - 1)
    return { label: 'Meet Teddy →', journey: 'about', distance: null };
  return {
    label: index === chapter.end ? chapter.transition + ' →' : 'Next photograph →',
    journey: null,
    distance: photoStopDistance(index + 1),
  };
}
