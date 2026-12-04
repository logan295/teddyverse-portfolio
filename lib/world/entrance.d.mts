export const ENTRANCE_DURATION: number;
export const WELCOME: {
  readonly distance: number;
  readonly halfWidth: number;
  readonly top: number;
  readonly clearance: number;
  readonly lift: number;
  readonly supportSpan: number;
};
export const DOOR: {
  readonly width: number;
  readonly height: number;
  readonly frame: number;
  readonly offset: number;
};
export const entranceBasis: { readonly right: number[]; readonly forward: number[] };
export const doorPosition: number[];
export const doorYaw: number;
export function ease(x: number): number;
export function entranceState(seconds: number): {
  door: number;
  handle: number;
  centering: number;
  travel: number;
  complete: boolean;
};
export function hubView(
  width: number,
  height: number,
): { position: number[]; target: number[]; fov: number };
export function entranceView(
  seconds: number,
  width: number,
  height: number,
  anchor?: { x: number; y: number; fraction: number },
): ReturnType<typeof entranceState> &
  ReturnType<typeof hubView> & { offset: number[]; inside: boolean };
