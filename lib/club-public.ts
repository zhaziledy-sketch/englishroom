import data from './club-missions.json' with {type:'json'};
export const CLUB_VERSION=1;
export const clubMissions=data;
export type ClubAttempt={id:string;missionId:string;routeId:string;answers:string[];score:number;total:number;assisted:boolean;created:number;version:number;feedback:{correct:boolean;expected:string;why:string}[]};
export function clubForLesson(id:string){return data.find(m=>m.lessonId===id);}
export function clubAttempts(p:{clubAttempts?:ClubAttempt[]}|undefined){return p?.clubAttempts?.filter(a=>a.version===CLUB_VERSION)??[];}
