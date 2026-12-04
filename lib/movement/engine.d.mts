export interface Movement {
  velocity: number;
  target: number;
  position: number;
  direction: number;
  acceleration: number;
  state: string;
  playback: number;
  held: number;
}
export interface MovementConfig {
  sensitivity: number;
  acceleration: number;
  deceleration: number;
  momentum: number;
  maxSpeed: number;
  walkThreshold: number;
  jogThreshold: number;
  runThreshold: number;
}
export const defaults: MovementConfig;
export function createMovement(): Movement;
export function impulse(s: Movement, delta: number, c?: MovementConfig): void;
export function advance(s: Movement, dt: number, c?: MovementConfig, reduced?: boolean): Movement;
