export type WorkStop = {
  src: string;
  preview: string;
  full: string;
  width: number;
  height: number;
  project: number;
  assetIndex: number;
  index: number;
  distance: number;
  title: string;
  copy: string;
  detail: string;
};
export type WorkChapter = {
  title: string;
  role: string;
  place: string;
  href: string;
  intro: string;
  credits: string;
  headlines: string[];
  captions: string[];
  start: number;
  end: number;
  distance: number;
};
export const workChapters: WorkChapter[];
export const workTrail: WorkStop[];
export const WORK_END: number;
export function nearestWorkStop(distance: number): number;
export function workStep(index: number): {
  distance: number | null;
  label: string;
  journey: 'about' | null;
};

export function nearestWorkScene(distance:number):number;
