import type {BufferGeometry} from 'three';
export function createFrameGeometries(w:number,h:number,identity:string):{body:BufferGeometry;lip:BufferGeometry;back:BufferGeometry;decoration:BufferGeometry|null};
export function createPhotoGeometry(w:number,h:number,identity:string):BufferGeometry;
export function coverPhotoUV(g:BufferGeometry,w:number,h:number,aspect:number):void;

export function frameAperture(w:number,h:number,identity:string):import('three').Shape;
