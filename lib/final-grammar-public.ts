import questions from './final-grammar-public.json' with {type:'json'};
import type {Progress,Attempt} from './learning.ts';
export const FINAL_GRAMMAR_ID='final-grammar-v1';
export const FINAL_GRAMMAR_VERSION=2;
export const finalGrammarQuestions=questions;
export function finalGrammarAttempts(progress:Progress|undefined){return progress?.finalGrammarAttempts?.filter(a=>a.block===FINAL_GRAMMAR_ID&&a.version===FINAL_GRAMMAR_VERSION)??[];}
export function finalGrammarSummary(progress:Progress|undefined){const attempts=finalGrammarAttempts(progress),latest=attempts.at(-1);return {attempts,latest,best:attempts.reduce((n,a)=>Math.max(n,a.score),0),mistakes:latest?.feedback.filter(f=>!f.correct).length??0,corrected:latest?.feedback.filter((f,i)=>f.correct&&attempts.slice(0,-1).some(a=>!a.feedback[i]?.correct)).length??0};}
export function finalLessonResults(attempt:Attempt){return Array.from({length:15},(_,i)=>{const lessonId='course-'+String(i+1).padStart(2,'0');const indexes=finalGrammarQuestions.flatMap((q,j)=>q.lessonId===lessonId?[j]:[]);return {lessonId,total:indexes.length,score:indexes.filter(j=>attempt.feedback[j]?.correct).length};});}
export type FinalGrammarDraft={afterAttemptId:string|null;answers:number[];section:number;requestId:string};
export function validFinalDraft(value:unknown,latestId:string|null):value is FinalGrammarDraft{if(!value||typeof value!=='object')return false;const d=value as FinalGrammarDraft;return d.afterAttemptId===latestId&&Array.isArray(d.answers)&&d.answers.length===finalGrammarQuestions.length&&d.answers.every((a,i)=>Number.isInteger(a)&&a>=-1&&a<finalGrammarQuestions[i].options.length)&&Number.isInteger(d.section)&&d.section>=0&&d.section<15&&typeof d.requestId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.requestId);}

export const assessments=[{id:'checkpoint-05-v1',after:5,total:20,title:'Checkpoint after lesson 5'},{id:'checkpoint-10-v1',after:10,total:40,title:'Checkpoint after lesson 10'},{id:FINAL_GRAMMAR_ID,after:15,total:60,title:'Final course test'}];
export function assessmentById(id:string){return assessments.find(a=>a.id===id);}
export function scopedProgress(p:Progress,id:string):Progress{return id===FINAL_GRAMMAR_ID?p:{...p,finalGrammarAttempts:(p.checkpointAttempts??[]).filter(a=>a.block===id).map(a=>({...a,block:FINAL_GRAMMAR_ID}))};}
export function passingFinal(p:Progress){return (p.finalGrammarAttempts??[]).filter(a=>a.block===FINAL_GRAMMAR_ID&&[1,FINAL_GRAMMAR_VERSION].includes(a.version)).filter(a=>a.total===60&&a.score>=48).sort((a,b)=>b.score-a.score||a.created-b.created)[0];}
