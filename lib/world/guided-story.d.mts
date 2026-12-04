import type { Frame } from './layout.mjs';
export type GuideShot = {
  kind: 'sign' | 'photo' | 'scene';
  frame: Frame;
  key: string;
  preview?: string;
  label: string;
  copy?: string;
  seconds: number;
  film?: boolean;
};
export type GuideStop = {
  distance: number;
  viewpoint?: { x: number; z: number };
  title: string;
  chapter?: string;
  sourceIndex: number;
  shots: GuideShot[];
};
export const guidedStories: Record<'trail' | 'work' | 'about', GuideStop[]>;
export function guideIndex(route: 'trail' | 'work' | 'about', sourceIndex: number): number;
export function guideShot(
  route: 'trail' | 'work' | 'about',
  index: number,
  shot: number,
): GuideShot;

export function displayFrame(photo: Frame, sign: Frame): Frame;
