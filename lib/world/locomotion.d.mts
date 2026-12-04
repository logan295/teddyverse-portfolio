import type { MovementConfig } from '../movement/engine.mjs';
export const WORLD_MOVEMENT: MovementConfig;
export const JOG_METRES_PER_SECOND: number;
export function locomotionForSpeed(speed: number, previous?: string): 'idle' | 'walk' | 'jog';
