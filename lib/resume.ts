import {lessonSummary,taskStage,type ProgressLesson} from './progress-summary.ts';
import type {Progress} from './learning.ts';

export const stageKeys=['intro','reading','grammar','listening','practice','speaking','writing','transfer'];
export type Bookmark={lesson:string;task:string;at:number};
export function readBookmark(id:string):Bookmark|undefined {
 try{return JSON.parse(localStorage.getItem('er-place-'+id)??'null')??undefined}catch{return undefined}
}
export function remember(id:string,lesson:string,task:string){
 try{localStorage.setItem('er-place-'+id,JSON.stringify({lesson,task,at:Date.now()}))}catch{}
}
export function resumePoint<T extends ProgressLesson>(course:T[],progress:Progress,mark?:Bookmark){
 let latest=0,lesson=course[0],task='intro';
 function visit(l:T,key:string,time=0){if(time>latest){latest=time;lesson=l;task=key}}
 for(const l of course){
  const p=progress.lessons[l.id];
  if(!p)continue;
  const summary=lessonSummary(l,p);
  for(const t of summary.tasks)visit(l,t.key,t.latest?.created);
  visit(l,'writing',p.bookWritingUpdated);
  visit(l,'writing',p.bookWritingChecks?.at(-1)?.created);
  visit(l,'speaking',p.speakingRecordings?.at(-1)?.created);
 }
 const saved=course.find(l=>l.id===mark?.lesson);
 if(saved&&mark&&typeof mark.task==='string'&&Number.isFinite(mark.at)&&
   (stageKeys.includes(mark.task)||lessonSummary(saved,progress.lessons[saved.id]).tasks.some(t=>t.key===mark.task)))visit(saved,mark.task,mark.at);
 const stage=stageKeys.includes(task)?stageKeys.indexOf(task):taskStage(lesson,task);
 return {lesson,task,stage,started:latest>0};
}
