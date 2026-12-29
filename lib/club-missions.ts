import keys from './club-mission-keys.json' with {type:'json'};
import {clubForLesson,clubAttempts,CLUB_VERSION,type ClubAttempt} from './club-public.ts';
import {assertAttemptAvailable} from './attempt-policy.ts';
import type {LessonProgress} from './learning.ts';
export function assessClub(lessonId:string,p:LessonProgress,routeId:string,answers:string[],id:string,now=Date.now()):ClubAttempt{
 const m=clubForLesson(lessonId),r=m?.routes.find(r=>r.id===routeId),key=keys.find(k=>k.missionId===m?.id&&k.routeId===routeId);if(!m||!r||!key)throw new Error('Choose an available club route.');assertAttemptAvailable(clubAttempts(p).length);
 if(answers.length!==r.turns.length||answers.some((a,i)=>!r.turns[i].options.some(o=>o.id===a)))throw new Error('Choose a reply for every conversation turn.');
 const feedback=key.answers.map((k,i)=>({correct:answers[i]===k.answer,expected:r.turns[i].options.find(o=>o.id===k.answer)!.text,why:k.why}));
 return {id,missionId:m.id,routeId,answers:[...answers],score:feedback.filter(f=>f.correct).length,total:feedback.length,created:now,assisted:true,version:CLUB_VERSION,feedback};
}
