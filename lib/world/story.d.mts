export type StoryChapter = {
  id: string;
  title: string;
  start: number;
  end: number;
  description: string;
  inscription: string;
  transition: string;
};
export const photoTrailOrder: number[];
export const PHOTO_SPACING: number;
export const storyChapters: StoryChapter[];
export function photoStopDistance(stop: number): number;
export function chapterAtStop(stop: number): StoryChapter;

export function trailStep(stop: number): {
  label: string;
  journey: 'about' | null;
  distance: number | null;
};

export const GALLERY_START:number;
export const GALLERY_END:number;
export function nearestPhotoStop(distance:number):number;
