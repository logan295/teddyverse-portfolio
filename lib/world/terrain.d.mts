import type { Movement } from '../movement/engine.mjs';
export const WORLD_PERIOD: number;
export const INPUT_TO_METRES: number;
export const WALK_METRES_PER_SECOND: number;
export function physicalPosition(movement: Movement): number;
export function physicalSpeed(movement: Movement): number;
export function wrap(x: number, period?: number): number;
export function groundHeight(x: number, z: number): number;
export function seeded(seed?: number): () => number;

export function boundJourney(movement: Movement, mode: string): void;

export function pathZ(x: number): number;
export const TRAIL_PERIOD: number;
export function trailPoint(distance: number): { x: number; z: number; dx: number; dz: number };

export function trailDistanceAtX(x: number): number;
