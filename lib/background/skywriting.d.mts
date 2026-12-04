export type SkywritingSettings = {
  paused: boolean;
  reduced: boolean;
  speed: number;
  direction: number;
  smokeDensity: number;
  debug: boolean;
};
export function createSkywriting(
  canvas: HTMLCanvasElement,
  getSettings: () => SkywritingSettings,
  onStatus?: (status: string) => void,
): { dispose(): void; replay(): void };
