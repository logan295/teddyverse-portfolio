import {trailPoint} from './terrain.mjs';
const o=trailPoint(0),nx=-o.dz,nz=o.dx;
export function aboutPoint(s){const sway=Math.sin(s*.11)*2.5,d=Math.cos(s*.11)*.275,x=nx*s+o.dx*sway,z=nz*s+o.dz*sway,dx=nx+o.dx*d,dz=nz+o.dz*d,n=Math.hypot(dx,dz);return{x,z,dx:dx/n,dz:dz/n};}
