import {COURSE_VERSION,type ChallengeAttempt} from './challenges.ts';
import type {Attempt,LessonProgress} from './learning.ts';
export const MAX_ATTEMPTS=5;
export function quizAttempts(p:LessonProgress|undefined,block:string):Attempt[]{return p?.attempts.filter(a=>a.version===COURSE_VERSION&&a.block===block)??[];}
export function activityAttempts(attempts:ChallengeAttempt[]|undefined,id:string){return attempts?.filter(a=>a.version===COURSE_VERSION&&a.challengeId===id)??[];}
export function writingVersions(p:LessonProgress|undefined){return p?.revisions.filter(r=>r.version===COURSE_VERSION)??[];}
export function attemptsLeft(used:number){return Math.max(0,MAX_ATTEMPTS-used);}
export function assertAttemptAvailable(used:number){if(used>=MAX_ATTEMPTS)throw new Error('All 5 attempts have been used for this task. Review your feedback with your teacher.');}
