import data from './grammar-content.json' with {type:'json'};
import {GRAMMAR_VERSION,grammarAttemptsFor} from './grammar-public.ts';
import {assertAttemptAvailable} from './attempt-policy.ts';
import type {Attempt,LessonProgress} from './learning.ts';
export function assessGrammar(lessonId:string,p:LessonProgress,topicId:string,answers:number[],id:string,now=Date.now()):Attempt{
 const owner=data.find(t=>t.lessonId===lessonId&&(t.id===topicId||t.extraPractice.id===topicId));const topic=owner?(owner.id===topicId?owner:owner.extraPractice):undefined;if(!topic)throw new Error('This grammar point does not belong to this lesson.');
 assertAttemptAvailable(grammarAttemptsFor(p,topicId).length);
 if(answers.length!==topic.questions.length||answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=topic.questions[i].options.length))throw new Error('Choose one answer for every grammar question.');
 const feedback=topic.questions.map((q,i)=>({correct:q.answer===answers[i],expected:q.options[q.answer],why:q.why}));
 return {id,block:topic.id,answers,score:feedback.filter(f=>f.correct).length,total:feedback.length,assisted:true,independent:false,created:now,version:GRAMMAR_VERSION,feedback};
}
