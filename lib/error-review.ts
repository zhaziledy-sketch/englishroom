import {grammarTaskById} from './grammar-public.ts';
import {cafeStory} from './cafe-story-public.ts';
import {assessments,finalGrammarQuestions,FINAL_GRAMMAR_VERSION} from './final-grammar-public.ts';
import {mistakesForLesson,taskSummaries,type ProgressLesson} from './progress-summary.ts';
import {clubForLesson,clubAttempts} from './club-public.ts';
import {normaliseRepair} from './challenges.ts';
import type {Progress} from './learning.ts';
export type ReviewCard={key:string;lessonId:string;taskKey:string;title:string;prompt:string;options:string[];expected:string;why:string;sourceId:string;due:number;streak:number};
export function reviewCards(course:ProgressLesson[],progress:Progress):ReviewCard[]{
 const lessons=course.flatMap(l=>{const p=progress.lessons[l.id],tasks=taskSummaries(l,p);
 const ordinary=mistakesForLesson(l,p).filter(m=>m.taskKey!==clubForLesson(l.id)?.id).map(m=>{const task=tasks.find(t=>t.key===m.taskKey)!;const quiz=task.kind==='quiz'?(task.key==='transfer'?l.transfer.questions:task.key==='reading'?l.rq:task.key==='listening'?l.lq:task.key==='practice'?l.practice:l.retry):null;const activity=l.challenges.find(c=>c.id===task.key);const choices=quiz?.[m.index]?.options??(task.kind==='grammar'?grammarTaskById(task.key)?.questions[m.index]?.options:task.kind==='story'?cafeStory.turns[m.index]?.options:undefined)??(activity?(activity.prompts[m.index] as {choices?:{text:string}[]}).choices??activity.choices:[]).map(c=>c.text);return {key:m.taskKey+':'+m.index,lessonId:l.id,taskKey:m.taskKey,title:m.taskTitle,prompt:m.prompt,options:[...new Set(choices)],expected:m.expected,why:m.why,sourceId:task.latest!.id,due:task.latest!.created,streak:0};});
 const m=clubForLesson(l.id),a=clubAttempts(p).at(-1),r=m?.routes.find(r=>r.id===a?.routeId);const club=a&&m&&r?a.feedback.flatMap((f,i)=>f.correct?[]:[{key:m.id+':'+i,lessonId:l.id,taskKey:m.id,title:m.title,prompt:r.turns[i].line,options:r.turns[i].options.map(o=>o.text),expected:f.expected,why:f.why,sourceId:a.id,due:a.created,streak:0}]):[];return [...ordinary,...club];});
 const tests=assessments.flatMap(test=>{const a=(test.after===15?progress.finalGrammarAttempts:progress.checkpointAttempts)?.filter(a=>a.block===test.id&&a.version===FINAL_GRAMMAR_VERSION).at(-1);return a?a.feedback.flatMap((f,i)=>{const q=finalGrammarQuestions[i];return f.correct||!q?[]:[{key:test.id+':'+i,lessonId:q.lessonId,taskKey:test.id,title:test.title,prompt:q.prompt,options:q.options,expected:f.expected,why:f.why,sourceId:a.id,due:a.created,streak:0}];}):[];});
 return [...lessons,...tests].map(c=>{const last=progress.lessons[c.lessonId]?.errorReviews?.filter(r=>r.key===c.key&&r.sourceId===c.sourceId).at(-1);return last?{...c,due:last.nextDue,streak:last.streak}:c;}).sort((a,b)=>a.due-b.due||a.lessonId.localeCompare(b.lessonId)||a.key.localeCompare(b.key));
}
export function publicReviewCard({expected,why,...card}:ReviewCard){return card;}
export function checkErrorReview(course:ProgressLesson[],state:Progress,lessonId:string,key:string,sourceId:string,answer:string,id:string,now=Date.now()){
 const p=state.lessons[lessonId];if(!p)throw new Error('Lesson record not found.');const duplicate=p.errorReviews?.find(r=>r.id===id);if(duplicate)return duplicate;
 const c=reviewCards(course,state).find(c=>c.lessonId===lessonId&&c.key===key&&c.sourceId===sourceId);if(!c)throw new Error('This task has changed or the original mistake was corrected. Refresh your review queue.');if(c.due>now)throw new Error('This review is scheduled for later. Return when it is due.');if(!answer.trim()||answer.length>500||c.options.length&&!c.options.includes(answer))throw new Error('Answer the review question before checking.');
 const activity=course.find(l=>l.id===lessonId)?.challenges.find(a=>a.id===c.taskKey),index=Number(c.key.slice(c.key.lastIndexOf(':')+1));const alternatives=activity&&['short','repair'].includes(activity.kind)?(activity.prompts[index] as {accepted?:string[]})?.accepted??[]:[];
 const correct=[c.expected,...alternatives].some(e=>normaliseRepair(answer)===normaliseRepair(e)),streak=correct?c.streak+1:0;const result={id,key,sourceId,answer,correct,created:now,nextDue:now+(correct?[1,3,7,14][Math.min(streak-1,3)]*86400000:600000),streak};p.errorReviews=[...(p.errorReviews??[]),result].slice(-1000);return result;
}
