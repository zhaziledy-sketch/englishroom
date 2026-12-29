import type {ClubAttempt} from './club-public.ts';
import type {WritingVersion} from './portfolio.ts';
import type {WritingCheck} from './writing-assessment.ts';
import type {SpeakingRecording} from './speaking-recordings.ts';
import {GRAMMAR_VERSION} from './grammar-public.ts';
import {assertAttemptAvailable,quizAttempts} from './attempt-policy.ts';
import {COURSE_VERSION,hasHelp,type ChallengeAttempt} from './challenges.ts';
import type {CourseLesson,Item} from './course.ts';
export type Attempt={id:string;block:string;answers:number[];score:number;total:number;assisted:boolean;independent:boolean;created:number;feedback:{correct:boolean;why:string;expected:string}[];version:number};
export type LessonProgress={bookWritingUpdated?:number;clubAttempts?:ClubAttempt[];bookWritingVersions?:WritingVersion[];portfolio?:{reflection:string;highlights:string[]};errorReviews?:{id:string;key:string;sourceId:string;answer:string;correct:boolean;created:number;nextDue:number;streak:number}[];bookWritingDraft?:string;bookWritingChecks?:WritingCheck[];bookPairNotes?:string;writingChecks?:WritingCheck[];speakingRecordings?:SpeakingRecording[];attempts:Attempt[];storyAttempts?:Attempt[];grammarAttempts?:Attempt[];challengeAttempts?:ChallengeAttempt[];help:string[];draft:string;revisions:{text:string;created:number;version?:number;requestId?:string}[];pairNotes:string;observation?:{criteria:number[];note:string;teacher:string;created:number;version?:number};reviewDue?:number;reviewVersion?:number;reviews?:{created:number;recalled:boolean}[]};
export type Progress={revision:number;lessons:Record<string,LessonProgress>;checkpointAttempts?:Attempt[];certificate?:{name:string;score:number;total:number;attemptId:string;issued:number;id:string};finalGrammarAttempts?:Attempt[]};
export const freshLesson=():LessonProgress=>({attempts:[],help:[],draft:'',revisions:[],pairNotes:''});
export function itemsFor(l:CourseLesson,block:string):Item[]{if(block==='reading')return l.rq;if(block==='listening')return l.lq;if(block==='practice')return l.practice;if(block==='retry')return l.retry;if(block==='transfer')return l.transfer.questions;throw new Error("Unknown task.");}
export function assess(l:CourseLesson,p:LessonProgress,block:string,answers:number[],id:string,now=Date.now()):Attempt{
 assertAttemptAvailable(quizAttempts(p,block).length);
 const items=itemsFor(l,block);if(answers.length!==items.length||answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=items[i].options.length))throw new Error("Answer every question.");
 const assisted=hasHelp(p,block)||block==='retry';
 const independent=block==='transfer'&&!assisted&&!p.attempts.some(a=>a.block==='transfer'&&a.version===COURSE_VERSION);
 const feedback=items.map((item,i)=>({correct:item.answer===answers[i],why:item.why,expected:item.options[item.answer]}));
 return {id,block,answers,score:feedback.filter(x=>x.correct).length,total:items.length,assisted,independent,created:now,feedback,version:COURSE_VERSION};
}
export function activityCount(p?:LessonProgress){return Number(Boolean(p?.bookWritingDraft?.trim()||p?.draft?.trim()||p?.bookPairNotes?.trim()))+(p?.speakingRecordings?.length??0)+(p?.clubAttempts?.length??0)+(p?.bookWritingChecks?.length??0)+(p?.writingChecks?.length??0)+(p?.attempts.filter(a=>a.version===COURSE_VERSION).length??0)+(p?.challengeAttempts?.filter(a=>a.version===COURSE_VERSION).length??0)+(p?.storyAttempts?.filter(a=>a.version===COURSE_VERSION).length??0)+(p?.grammarAttempts?.filter(a=>a.version===GRAMMAR_VERSION).length??0);}
export function goalStatus(p?:LessonProgress){if(!p)return "No evidence yet";const t=p.attempts.filter(a=>a.block==='transfer'&&a.version===COURSE_VERSION).at(-1);if(t?.score===t?.total&&t)return t.independent?"Independent attempt":"With help / repeat";if(t)return "Review needed";return activityCount(p)?"Practising":p.attempts.length||p.challengeAttempts?.length?"Earlier version saved":"No evidence yet";}
