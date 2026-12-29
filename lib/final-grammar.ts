import questions from './final-grammar-content.json' with {type:'json'};
import {FINAL_GRAMMAR_ID,FINAL_GRAMMAR_VERSION,finalGrammarAttempts,assessmentById,scopedProgress,passingFinal} from './final-grammar-public.ts';
import {assertAttemptAvailable} from './attempt-policy.ts';
import type {Progress,Attempt} from './learning.ts';
export function assessFinalGrammar(progress:Progress,answers:number[],id:string,now=Date.now()):Attempt{
 const history=finalGrammarAttempts(progress);assertAttemptAvailable(history.length);
 if(answers.length!==questions.length||questions.some((q,i)=>!Number.isInteger(answers[i])||answers[i]<0||answers[i]>=q.options.length))throw new Error('Choose one answer for all 60 questions before submitting.');
 const feedback=questions.map((q,i)=>({correct:answers[i]===q.answer,expected:q.options[q.answer],why:q.why}));
 return {id,block:FINAL_GRAMMAR_ID,version:FINAL_GRAMMAR_VERSION,answers:[...answers],score:feedback.filter(f=>f.correct).length,total:questions.length,feedback,assisted:history.length>0,independent:false,created:now};
}
export function submitFinalGrammar(progress:Progress,revision:number,answers:number[],requestId:string,now=Date.now()):Progress{
 if(progress.finalGrammarAttempts?.some(a=>a.id===requestId))return progress;
 if(revision!==progress.revision)throw new Error('FINAL_REVISION_CONFLICT');
 const attempt=assessFinalGrammar(progress,answers,requestId,now);
 return {...progress,revision:progress.revision+1,finalGrammarAttempts:[...(progress.finalGrammarAttempts??[]),attempt]};
}

export function submitAssessment(p:Progress,revision:number,id:string,answers:number[],requestId:string,now=Date.now()):Progress{
 if(id===FINAL_GRAMMAR_ID)return submitFinalGrammar(p,revision,answers,requestId,now);
 const spec=assessmentById(id);if(!spec)throw new Error('Test not found.');
 if(p.checkpointAttempts?.some(a=>a.id===requestId))return p;
 if(p.revision!==revision)throw new Error('FINAL_REVISION_CONFLICT');
 const history=p.checkpointAttempts?.filter(a=>a.block===id&&a.version===FINAL_GRAMMAR_VERSION)??[];assertAttemptAvailable(history.length);
 const qs=questions.slice(0,spec.total);if(answers.length!==qs.length||qs.some((q,i)=>!Number.isInteger(answers[i])||answers[i]<0||answers[i]>=q.options.length))throw new Error('Answer every question before submitting.');
 const feedback=qs.map((q,i)=>({correct:answers[i]===q.answer,expected:q.options[q.answer],why:q.why}));
 const a:Attempt={id:requestId,block:id,version:FINAL_GRAMMAR_VERSION,answers:[...answers],score:feedback.filter(f=>f.correct).length,total:qs.length,feedback,assisted:history.length>0,independent:false,created:now};
 return {...p,revision:p.revision+1,checkpointAttempts:[...(p.checkpointAttempts??[]),a]};
}
export function issueCertificate(p:Progress,revision:number,name:string,requestId:string,now=Date.now()):Progress{
 if(p.certificate?.id===requestId)return p;
 if(p.revision!==revision)throw new Error('FINAL_REVISION_CONFLICT');
 const a=passingFinal(p);if(!a)throw new Error('Pass the final course test with at least 48/60 (80%) first.');
 name=name.normalize('NFC').trim().replace(/\s+/g,' ');if(name.length<2||name.length>120||!/^\p{L}[\p{L}\p{M} .’'–-]+$/u.test(name))throw new Error('Enter your full name using letters (2–120 characters).');
 return {...p,revision:p.revision+1,certificate:{id:requestId,name,score:a.score,total:a.total,attemptId:a.id,issued:now}};
}
