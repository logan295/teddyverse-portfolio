import type { TourModel } from './tour.mjs';
export function createGuide(
  route: TourModel['route'],
  count: number,
  index?: number,
  rate?: number,
): TourModel;
export function advanceGuide(
  t: TourModel,
  dt: number,
  env?: {
    arrived?: boolean;
    ready?: boolean;
    blocked?: boolean;
    hold?: boolean;
    seconds?: number;
    shots?: number;
    film?: boolean;
    ended?: boolean;
    failed?: boolean;
  },
): TourModel;
export function seekGuide(t: TourModel, delta: number, lengths?: number[]): TourModel;
