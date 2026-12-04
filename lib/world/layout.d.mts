export type Frame = {
  center: [number, number, number];
  normal: [number, number, number];
  width: number;
  height: number;
  yaw: number;
  outerWidth?: number;
  outerHeight?: number;
  outerOffsetY?: number;
  key?: string;
};
export function frameAt(distance: number, aspect: number, side: number, direction: number): Frame;
export function galleryFrame(index: number): Frame;
export function projectStoryFrame(index: number): Frame;
export function projectFrame(project: number): Frame;
export function inspectFrame(frame: Frame): Frame;
export function captionSite(frame: Frame): { x: number; z: number; y: number; yaw: number };
export function projectSign(project: number): { x: number; z: number; y: number; yaw: number };
export const broncoSite: { x: number; z: number; yaw: number; radius: number };
export const siteReservations: { x: number; z: number; radius: number; id: string }[];
export function siteClear(x: number, z: number, radius?: number): boolean;
export const exhibitionPanels: Frame[];
export function slideAroundPanels(x: number, z: number, radius?: number): { x: number; z: number };

export function aboutSignSite(index: number): { x: number; z: number; y: number; yaw: number };

export function aboutMediaFrame(index: number, asset?: number): Frame;
