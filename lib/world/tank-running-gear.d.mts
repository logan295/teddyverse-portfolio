export const GEAR: {
  readonly front: number;
  readonly rear: number;
  readonly y: number;
  readonly radius: number;
  readonly halfGauge: number;
  readonly links: number;
  readonly wheelRadius: number;
};
export const TRACK_LENGTH: number;
export const TRACK_PITCH: number;
export function trackLinkPose(distance: number): { y: number; z: number; angle: number };
export function differentialTravel(distance: number, yawChange: number): number[];
