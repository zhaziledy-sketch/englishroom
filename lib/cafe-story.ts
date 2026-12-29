import {cafeStory} from './cafe-story-public.ts';
import {COURSE_VERSION,hasHelp} from './challenges.ts';
import {assertAttemptAvailable} from './attempt-policy.ts';
import type {Attempt,LessonProgress} from './learning.ts';
const keys=[1,0,2,1];
const explanations=['The mission asks for a black coffee. Can I have… please? is a polite way to order.','The mission asks for a takeaway drink. To take away means you will leave the café with your order.','How much is that? asks the price. No, thanks politely declines another item.','Can I pay by credit card? checks whether this payment method is available.'];
export function assessCafe(p:LessonProgress,answers:number[],id:string,now=Date.now()):Attempt{
 const previous=p.storyAttempts?.filter(a=>a.block===cafeStory.id&&a.version===COURSE_VERSION)??[];assertAttemptAvailable(previous.length);
 if(answers.length!==cafeStory.turns.length||answers.some((v,i)=>!Number.isInteger(v)||v<0||v>=cafeStory.turns[i].options.length))throw new Error('Choose a reply for every turn.');
 const feedback=keys.map((key,i)=>({correct:answers[i]===key,expected:cafeStory.turns[i].options[key],why:explanations[i]}));
 return {id,block:cafeStory.id,answers,score:feedback.filter(f=>f.correct).length,total:keys.length,assisted:hasHelp(p,cafeStory.id),independent:false,created:now,feedback,version:COURSE_VERSION};
}
