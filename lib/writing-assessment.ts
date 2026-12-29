import {focusVocabularyFound} from './writing-vocabulary.ts';
import {writingRubrics} from './writing-rubrics.ts';
export const WRITING_RUBRIC_VERSION=3;
export type WritingIssue={quote:string;explanation:string;suggestion:string};
export type WritingAssessment={score:number;total:100;band:string;wordCount:number;sentenceCount:number;vocabulary:string[];criteria:{label:string;detected:boolean}[];target:{label:string;detected:boolean};breakdown:{label:string;score:number;total:number}[];issues:WritingIssue[];nextSteps:string[];version:number;method:'rule-based';limits:{reason:string;maximum:number}[]};
export type WritingCheck={id:string;text:string;created:number;version:number;assessment:WritingAssessment};
const rules:[RegExp,string,string][]=[
 [/\bI\s+(?:is|are)\b/gi,'Use am with I.','I am …'],
 [/\b(?:he|she|it)\s+(?:am|are)\b/gi,'Use is with he, she and it.','He is … / She is … / It is …'],
 [/\b(?:we|they|you)\s+(?:is|am)\b/gi,'Use are with we, they and you.','We are … / They are … / You are …'],
 [/\b(?:we|they|you)\s+was\b/gi,'Use were with we, they and you in standard English.','We were … / They were … / You were …'],
 [/\b(?:did|didn['’]t|did not)\s+(?:you\s+|he\s+|she\s+|they\s+|we\s+|I\s+)?(?:went|ate|saw|visited|played|bought|had)\b/gi,'After did or didn’t, use the base form.','Did you go …? / I did not visit …'],
 [/\b(?:doesn['’]t|does not)\s+(?:likes|works|plays|goes|wants|needs)\b/gi,'After doesn’t, use the base form without -s.','She does not like … / He does not work …'],
 [/\b(?:can|cannot|can['’]t|must|should)\s+to\s+\w+/gi,'Use a base verb directly after can, must or should.','can go / must study / should practise'],
 [/\b(?:he|she|it)\s+have\s+(?:a|an|got|been|seen|eaten|visited|tried)\b/gi,'In a statement with he, she or it, use has.','She has a … / He has visited …'],
 [/\b(?:have|has)\s+(?:went|saw|ate|wrote|took)\b/gi,'After have or has, present perfect needs a past participle.','have gone / have seen / have eaten / have written / have taken'],
 [/\b(?:much apples|much books|much people|many water|many milk|many money)\b/gi,'Use many with countable plurals and much with uncountable nouns.','many apples / much water / much money'],
 [/\b(?:becaus|becouse)\b/gi,'Check the spelling of because.','because'],[/\b(?:recieve)\b/gi,'Check the spelling of receive.','receive'],[/\b(?:freind)\b/gi,'Check the spelling of friend.','friend'],[/\b(?:studing)\b/gi,'Keep y when adding -ing to study.','studying'],[/\b(?:writting)\b/gi,'Drop the final e in write before adding -ing.','writing']
];
const normalize=(s:string)=>s.replace(/[’‘]/g,"'").toLowerCase();
const words=(s:string)=>s.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)??[];
export function assessWriting(lesson:{id:string;writing:string;wordlist:{entries:{term:string}[]}},text:string):WritingAssessment{
 const rubric=writingRubrics[lesson.id];if(!rubric)throw new Error('Writing rubric not found.');if(!text.trim()||text.length>5000)throw new Error('Write between 1 and 5000 characters.');
 const lower=normalize(text),tokens=words(text),sentences=text.trim().split(/(?<=[.!?])(?:[”"']?\s+|$)|\n+/).map(s=>s.trim()).filter(Boolean);
 const criteria=rubric.signals.map(s=>({label:s.label,detected:new RegExp(s.pattern,'i').test(text)})),target={label:rubric.target.label,detected:new RegExp(rubric.target.pattern,'i').test(text)};
 const vocabulary=focusVocabularyFound(lesson.wordlist.entries.map(e=>e.term),text);
 const issues:WritingIssue[]=[];
 for(const [pattern,explanation,suggestion] of rules){pattern.lastIndex=0;for(const match of text.matchAll(pattern)){if(issues.length<12)issues.push({quote:match[0],explanation,suggestion});}}
 const punctuated=sentences.filter(s=>/[.!?][”"']?$/.test(s)),capitalized=sentences.filter(s=>/^[“"'‘]?[A-Z]/.test(s));
 if(/\bi\b/.test(text))issues.push({quote:'i',explanation:'Write the pronoun I as a capital letter.',suggestion:'I'});
 const content=Math.round(40*criteria.filter(c=>c.detected).length/criteria.length),vocab=Math.min(vocabulary.length,4)*5;
 const form=(sentences.length>=rubric.minimumSentences?10:Math.round(10*sentences.length/rubric.minimumSentences))+(punctuated.length===sentences.length&&capitalized.length===sentences.length?10:0);
 const language=(target.detected?10:0)+Math.max(0,10-issues.length*2);
 let score=content+vocab+form+language;const limits:{reason:string;maximum:number}[]=[];const nextSteps=criteria.filter(c=>!c.detected).map(c=>c.label+'.');
 if(vocabulary.length<4)nextSteps.push('Use at least four different focus entries from the word bank (the first eight items in Words you will use today).');
 if(sentences.length<rubric.minimumSentences)nextSteps.push('Write at least '+rubric.minimumSentences+' complete sentences for this practice task.');
 if(punctuated.length!==sentences.length||capitalized.length!==sentences.length)nextSteps.push('Start sentences with a capital letter and finish with . ? or !');
 if(!target.detected)nextSteps.push(target.label+'.');
 const latin=(text.match(/[A-Za-z]/g)??[]).length,allLetters=(text.match(/\p{L}/gu)??[]).length;
 const verb=target.detected||/\b(?:am|is|are|was|were|be|have|has|had|do|does|did|can|could|would|will|want|wants|need|needs|like|likes|go|goes|went|get|gets|got|live|lives|work|works|play|plays|start|starts|read|write|learn|study|relax|watch|listen|eat|meet|buy|visit|turn|cross|walk|take|pay|order|rent|book|leave|leaves|i'm|we're|they're|it's|he's|she's|i'd|i've)\b/i.test(lower);
 if(tokens.length<8||!verb||latin/Math.max(allLetters,1)<.75){score=Math.min(score,25);limits.push({reason:'Not enough evidence of connected English sentences.',maximum:25});nextSteps.unshift('Write connected English sentences with a subject and verb, or a clear request/instruction. A word list is not enough.');}
 if(tokens.length>12&&new Set(tokens.map(normalize)).size/tokens.length<.3){score=Math.min(score,30);limits.push({reason:'Excessive repetition.',maximum:30});nextSteps.unshift('Avoid repeating the same words. Add meaningful details.');}
 if(lower.includes(normalize(lesson.writing).slice(0,75))){score=Math.min(score,20);limits.push({reason:'The response copies the task instructions.',maximum:20});nextSteps.unshift('Write your own response instead of copying the task instructions.');}
 if(issues.length)nextSteps.unshift('Review the highlighted language checks and try a new version.');
 if(!nextSteps.length)nextSteps.push('Your response matches the automatic checks. Reread for clear meaning and ask your teacher about style or anything uncertain.');
 return {score,total:100,band:score>=80?'Strong practice':score>=60?'Developing':'Revise and try again',wordCount:tokens.length,sentenceCount:sentences.length,vocabulary,criteria,target,breakdown:[{label:'Task signals',score:content,total:40},{label:'Lesson vocabulary',score:vocab,total:20},{label:'Sentence form',score:form,total:20},{label:'Checked language patterns',score:language,total:20}],issues,nextSteps,version:WRITING_RUBRIC_VERSION,method:'rule-based',limits};
}
