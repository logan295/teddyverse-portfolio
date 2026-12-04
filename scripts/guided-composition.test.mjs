import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {guidedStories} from '../lib/world/guided-story.mjs';
import {guidedView} from '../lib/world/guided-camera.mjs';
import {routePoint,slideAroundRocks} from '../lib/world/navigation.mjs';
import {groundHeight} from '../lib/world/terrain.mjs';
test('every third-person display composition contains Teddy and the paired photo/sign on desktop and phone',()=>{
 for(const [route,stops] of Object.entries(guidedStories))for(const stop of stops)for(const shot of stop.shots)for(const [w,h] of [[1440,900],[390,844]]){
  const p=stop.viewpoint||routePoint(stop.distance,route),body={...p,y:groundHeight(p.x,p.z)},view=guidedView(shot.frame,body,w,h,.8);
  const c=new THREE.PerspectiveCamera(view.fov,w/h,.1,300);c.position.fromArray(view.position);c.lookAt(new THREE.Vector3(...view.target));c.updateMatrixWorld();
  const f=shot.frame,r=[Math.cos(f.yaw),0,-Math.sin(f.yaw)],points=[];
  for(const x of [-1,1])for(const y of [-1,1])points.push([f.center[0]+r[0]*x*f.width/2,f.center[1]+y*f.height/2,f.center[2]+r[2]*x*f.width/2]);
  points.push([body.x,body.y,body.z],[body.x,body.y+1.95,body.z]);
  for(const p of points){const v=new THREE.Vector3(...p).project(c);assert(Math.abs(v.x)<.99&&Math.abs(v.y)<.99&&v.z<1,route+' '+stop.sourceIndex+' '+w+' '+JSON.stringify(v));}
 }
});
test('each guided approach remains outside exhibit and rock collision',()=>{
 for(const stops of Object.values(guidedStories))for(const s of stops){if(!s.viewpoint)continue;const p=s.viewpoint,q=slideAroundRocks(p.x,p.z);assert(Math.hypot(q.x-p.x,q.z-p.z)<.01,'blocked approach '+s.title+' '+s.sourceIndex);}
});
