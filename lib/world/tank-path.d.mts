export const TANK_ROUTE_LENGTH:number;
export function tankPose(time:number):{x:number;z:number;yaw:number;distance:number};
export function tankCorridorDistance(x:number,z:number):number;
export function slideAroundTank(x:number,z:number,tank?:{x:number;z:number;yaw:number},radius?:number):{x:number;z:number};
export function tankCanAdvance(time:number,visitor:{x:number;z:number}):boolean;
export function tankOccludes(tank:{x:number;z:number},camera:{x:number;y:number;z:number},body:{x:number;y:number;z:number},ground?:number):boolean;
export function tankViewFrame(p:{x:number;z:number;yaw:number},ground?:number):import('./layout.mjs').Frame;
