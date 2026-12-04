export type TourModel = {
  route: 'work' | 'trail' | 'about';
  count: number;
  index: number;
  status: 'playing' | 'paused' | 'complete';
  phase: 'walking' | 'viewing';
  elapsed: number;
  shot?:number;rate?:number;seek?:number;
};
export function createTour(route: TourModel['route'], count: number, index?: number): TourModel;
export function advanceTour(
  t: TourModel,
  dt: number,
  env: { distance: number; distances: number[]; end: number; blocked?: boolean },
): TourModel;
export function nextTour(t: TourModel): TourModel;
export function previousTour(t: TourModel): TourModel;
export function pauseTour(t: TourModel, interrupted?: boolean): TourModel;
export function resumeTour(t: TourModel): TourModel;
export function readingTime(text: string): number;
