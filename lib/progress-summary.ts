import readings from './online-readings.json' with {type:'json'};
const currentReading=new Set(readings.flatMap(r=>r.taskIds));
import {clubForLesson,clubAttempts} from './club-public.ts';
import {grammarTasksForLesson,grammarTaskById,grammarAttemptsFor} from './grammar-public.ts';
import {storyForLesson,cafeLine} from './cafe-story-public.ts';
import {COURSE_VERSION} from './challenges.ts';
import {MAX_ATTEMPTS,quizAttempts,activityAttempts,attemptsLeft} from './attempt-policy.ts';
import type {LessonProgress,Progress} from './learning.ts';
type Question={prompt:string;options:string[]};
export type ProgressLesson={id:string;n:number;title:string;rq:Question[];lq:Question[];practice:Question[];retry:Question[];transfer:{questions:Question[]};challenges:{id:string;title:string;stage:string;kind:string;choices:{id:string;text:string}[];prompts:{text:string}[]}[]};
export const quizTasks=[{key:'reading',title:'Reading',stage:1},{key:'listening',title:'Listening',stage:3},{key:'practice',title:'First practice',stage:4},{key:'retry',title:'New example',stage:4},{key:'transfer',title:'New situation',stage:7}] as const;
export function taskStage(l:Pick<ProgressLesson,'id'|'challenges'>,key?:string|null){if(key===clubForLesson(l.id)?.id)return 7;if(key==='grammar')return 2;if(key==='speaking')return 5;if(key==='writing')return 6;if(key&&grammarTasksForLesson(l.id).some(t=>t.id===key))return 2;return quizTasks.find(t=>t.key===key)?.stage??({reading:1,practice:4,speaking:5,listening:3}[l.challenges.find(c=>c.id===key)?.stage as 'reading'|'practice'|'speaking'|'listening']??0);}
export function taskSummaries(l:ProgressLesson,p?:LessonProgress){
 return [...quizTasks.filter(t=>t.key!=='listening'||quizAttempts(p,t.key).length>0).map(t=>({...t,kind:'quiz' as const,attempts:quizAttempts(p,t.key)})),...l.challenges.map(c=>({key:c.id,title:c.title,stage:taskStage(l,c.id),kind:'challenge' as const,attempts:activityAttempts(p?.challengeAttempts,c.id)})),...(storyForLesson(l.id)?[{key:storyForLesson(l.id)!.id,title:'At the café · story mission',stage:0,kind:'story' as const,attempts:p?.storyAttempts?.filter(a=>a.block===storyForLesson(l.id)!.id&&a.version===COURSE_VERSION)??[]}]:[]),...(clubForLesson(l.id)?[{key:clubForLesson(l.id)!.id,title:clubForLesson(l.id)!.title+' · club mission',stage:7,kind:'club' as const,attempts:clubAttempts(p)}]:[]),...grammarTasksForLesson(l.id).map(g=>({key:g.id,title:g.title,stage:2,kind:'grammar' as const,attempts:grammarAttemptsFor(p,g.id)}))].map(t=>{const first=t.attempts[0],latest=t.attempts.at(-1),best=t.attempts.reduce((n,a)=>Math.max(n,a.score),0);return {...t,first,latest,best,used:t.attempts.length,left:attemptsLeft(t.attempts.length),mistakes:latest?latest.feedback.filter(f=>!f.correct).length:0,corrected:latest?.feedback.filter((f,i)=>f.correct&&t.attempts.slice(0,-1).filter(a=>!('routeId' in latest)||('routeId' in a&&a.routeId===latest.routeId)).some(a=>a.feedback[i]&&!a.feedback[i].correct)).length??0};});
}
export function lessonSummary(l:ProgressLesson,p?:LessonProgress){const all=taskSummaries(l,p);
 const tasks=all.filter(t=>{
  if(t.kind==='quiz')return t.key==='transfer';
  if(t.kind==='story')return false;
  if(t.kind!=='challenge')return true;
  if(t.stage===1)return currentReading.has(t.key);
  return t.stage!==5&&!t.key.endsWith('-mission-2');
 }).sort((a,b)=>a.stage-b.stage || (a.stage===1?readings.find(r=>r.lessonId===l.id)!.taskIds.indexOf(a.key)-readings.find(r=>r.lessonId===l.id)!.taskIds.indexOf(b.key):0));
 const history=all.filter(t=>t.latest&&!tasks.includes(t));
 const checked=tasks.filter(t=>t.latest).length;return {tasks,history,total:tasks.length,checked,fullyCorrect:tasks.filter(t=>t.latest&&t.latest.score===t.latest.total).length,mistakes:all.reduce((n,t)=>n+t.mistakes,0),corrected:all.reduce((n,t)=>n+t.corrected,0),percent:Math.round(checked/tasks.length*100)};}
export function courseSummary(course:ProgressLesson[],progress:Progress){const lessons=course.map(l=>({lesson:l,...lessonSummary(l,progress.lessons[l.id])}));return {lessons,total:lessons.reduce((n,l)=>n+l.total,0),checked:lessons.reduce((n,l)=>n+l.checked,0),fullyCorrect:lessons.reduce((n,l)=>n+l.fullyCorrect,0),mistakes:lessons.reduce((n,l)=>n+l.mistakes,0),corrected:lessons.reduce((n,l)=>n+l.corrected,0)};}
export function mistakesForLesson(l:ProgressLesson,p?:LessonProgress){
 return taskSummaries(l,p).flatMap(t=>{const a=t.latest;if(!a)return [];const questions=t.kind==='club'?clubForLesson(l.id)?.routes.find(r=>r.id===('routeId' in a?a.routeId:''))?.turns.map(t=>({prompt:t.line,options:t.options.map(o=>o.text)})):t.kind==='grammar'?grammarTaskById(t.key)?.questions:t.kind==='story'?storyForLesson(l.id)?.turns.map((t,i)=>({prompt:cafeLine(i,a.answers),options:t.options})):t.kind==='quiz'?(t.key==='transfer'?l.transfer.questions:t.key==='reading'?l.rq:t.key==='listening'?l.lq:t.key==='practice'?l.practice:l.retry):null;const activity=l.challenges.find(c=>c.id===t.key);return a.feedback.flatMap((f,i)=>{if(f.correct)return [];const raw=a.answers[i];const given=t.kind==='club'?clubForLesson(l.id)?.routes.find(r=>r.id===('routeId' in a?a.routeId:''))?.turns[i].options.find(o=>o.id===raw)?.text:questions?questions[i]?.options[Number(raw)]:activity?.choices.find(o=>o.id===raw)?.text??String(raw??'');return [{lessonId:l.id,lessonTitle:l.title,taskKey:t.key,taskTitle:t.title,index:i,prompt:questions?.[i]?.prompt??activity?.prompts[i]?.text??'Question',given:given??'No answer saved',expected:f.expected,why:f.why,used:t.used,left:t.left}];});});
}
export {MAX_ATTEMPTS,COURSE_VERSION};
