import type {TourModel} from './tour.mjs';
export function advanceAboutTour(t:TourModel,dt:number,env?:{arrived?:boolean;ready?:boolean;blocked?:boolean}):TourModel;
export function aboutTravelSpeed(distance:number):number;
