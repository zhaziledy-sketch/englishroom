export const COURSE_VERSION=7;
export type ChallengeKind='match'|'sequence'|'repair'|'decision'|'short';
export type ChallengeStage='reading'|'practice'|'speaking'|'listening';
export type Challenge={id:string;kind:ChallengeKind;stage:ChallengeStage;title:string;instruction:string;source:string;hint:string;choices:{id:string;text:string}[];prompts:{text:string;accepted:string[];reason:string;choices?:{id:string;text:string}[]}[]};
export type PublicChallenge=Omit<Challenge,'prompts'> & {prompts:{text:string;choices?:{id:string;text:string}[]}[]};
export type ChallengeAttempt={id:string;challengeId:string;kind:ChallengeKind;answers:string[];rationale:string;score:number;total:number;assisted:boolean;created:number;version:number;feedback:{correct:boolean;why:string;expected:string}[]};
export function challengeProjection(c:Challenge):PublicChallenge{return {...c,prompts:c.prompts.map(({text,choices})=>choices?({text,choices}):({text}))};}
export const helpKey=(block:string)=>`${COURSE_VERSION}:${block}`;
export function hasHelp(p:{help:string[]}|undefined,block:string){return p?.help.includes(helpKey(block))??false;}
export function normaliseRepair(value:string){return value.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[.!?]+$/,'');}
export function assessChallenge(c:Challenge,answers:string[],rationale:string,id:string,assisted=false,now=Date.now()):ChallengeAttempt{
 if(answers.length!==c.prompts.length||answers.some(a=>typeof a!=='string'||!a.trim()||a.length>300))throw new Error('Complete every part of the activity.');
 if(c.kind!=='repair'&&c.kind!=='short'&&answers.some((a,i)=>!(c.prompts[i].choices??c.choices).some(o=>o.id===a)))throw new Error('Choose from the available options.');
 if((c.kind==='match'||c.kind==='sequence')&&new Set(answers).size!==answers.length)throw new Error('Use each option once.');
 const feedback=c.prompts.map((p,i)=>({correct:p.accepted.some(a=>normaliseRepair(a)===normaliseRepair(answers[i])),why:p.reason,expected:(p.choices??c.choices).find(o=>o.id===p.accepted[0])?.text??p.accepted[0]}));
 return {id,challengeId:c.id,kind:c.kind,answers,rationale:rationale.trim(),score:feedback.filter(f=>f.correct).length,total:feedback.length,assisted,created:now,version:COURSE_VERSION,feedback};
}
