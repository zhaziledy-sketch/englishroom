import {test} from 'node:test';
import assert from 'node:assert/strict';
import questions from '../lib/final-grammar-content.json' with {type:'json'};
import {finalGrammarQuestions,finalGrammarAttempts,finalGrammarSummary,finalLessonResults,validFinalDraft,FINAL_GRAMMAR_ID} from '../lib/final-grammar-public.ts';
import {assessFinalGrammar,submitFinalGrammar} from '../lib/final-grammar.ts';
import {grammarTopics} from '../lib/grammar-public.ts';
import {course} from '../lib/course.ts';
import {freshLesson,type Progress} from '../lib/learning.ts';
import {courseSummary} from '../lib/progress-summary.ts';
const fresh=():Progress=>({revision:0,lessons:{}}),right=questions.map(q=>q.answer),wrong=questions.map(q=>(q.answer+1)%q.options.length);
test('final test covers every grammar point and every lesson with four original questions',()=>{
 assert.equal(questions.length,60);assert.equal(new Set(questions.map(q=>q.id)).size,60);assert.equal(new Set(questions.map(q=>q.prompt)).size,60);
 assert.deepEqual([...new Set(questions.map(q=>q.topicId))].sort(),grammarTopics.map(g=>g.id).sort());
 for(const l of course)assert.equal(questions.filter(q=>q.lessonId===l.id).length,4,l.id);
 for(const q of questions){{const g=grammarTopics.find(g=>g.id===q.topicId)!;assert.ok(g);const n=Number(q.lessonId.slice(-2)),gn=Number(g.lessonId.slice(-2));assert.ok([3,8,15].includes(n)?gn<=n:gn===n,q.id);}assert.equal(new Set(q.options).size,3);assert.ok(q.options[q.answer]);assert.ok(q.why.includes('**'));}
});
test('public final questions expose no answer keys or grading explanations',()=>{assert.deepEqual(finalGrammarQuestions,questions.map(({answer,why,...q})=>q));for(const q of finalGrammarQuestions){assert.ok(!('answer'in q));assert.ok(!('why'in q));}});
test('final grading preserves exact answers and gives 60 item explanations with lesson subtotals',()=>{
 const perfect=assessFinalGrammar(fresh(),right,'right');assert.equal(perfect.score,60);assert.equal(perfect.total,60);assert.equal(perfect.independent,false);assert.equal(perfect.assisted,false);assert.deepEqual(finalLessonResults(perfect).map(l=>l.score),Array(15).fill(4));
 const bad=assessFinalGrammar(fresh(),wrong,'wrong');assert.equal(bad.score,0);assert.deepEqual(bad.answers,wrong);assert.notEqual(bad.answers,wrong);assert.equal(bad.feedback.length,60);for(let i=0;i<60;i++){assert.equal(bad.feedback[i].expected,questions[i].options[questions[i].answer]);assert.ok(bad.feedback[i].why);}
});
test('all 5 full-test attempts persist and the sixth is rejected independently of lesson budgets',()=>{
 let p=fresh();p.lessons['course-01']=freshLesson();const original=JSON.stringify(p.lessons);
 for(let i=0;i<5;i++)p=submitFinalGrammar(p,p.revision,right,'attempt'+i);
 assert.equal(p.revision,5);assert.equal(finalGrammarAttempts(p).length,5);assert.throws(()=>submitFinalGrammar(p,5,right,'sixth'),/All 5 attempts/);assert.equal(JSON.stringify(p.lessons),original);assert.equal(courseSummary(course,p).checked,0);assert.equal(courseSummary(course,p).total,234);assert.equal(p.finalGrammarAttempts![1].assisted,true);
});
test('replayed submission is idempotent at the cap and with a stale revision',()=>{
 let p=fresh();for(let i=0;i<5;i++)p=submitFinalGrammar(p,p.revision,right,'id'+i);const snapshot=JSON.stringify(p);assert.equal(submitFinalGrammar(p,0,wrong,'id4'),p);assert.equal(JSON.stringify(p),snapshot);assert.equal(p.finalGrammarAttempts!.length,5);
});
test('stale concurrent submissions and malformed answers cannot consume attempts',()=>{
 const p=submitFinalGrammar(fresh(),0,right,'first'),before=JSON.stringify(p);assert.throws(()=>submitFinalGrammar(p,0,right,'second'),/FINAL_REVISION_CONFLICT/);
 for(const a of [[],Array(59).fill(0),Array(61).fill(0),Array(60),[...Array(59).fill(0),-1],[...Array(59).fill(0),1.5],[...Array(59).fill(0),3]])assert.throws(()=>submitFinalGrammar(p,1,a,'invalid'),/all 60/);assert.equal(JSON.stringify(p),before);
});
test('final summary uses latest and best scores and tracks correction without inventing progress',()=>{
 assert.equal(finalGrammarSummary(fresh()).latest,undefined);let p=submitFinalGrammar(fresh(),0,wrong,'first');assert.equal(finalGrammarSummary(p).mistakes,60);p=submitFinalGrammar(p,1,right,'second');assert.equal(finalGrammarSummary(p).mistakes,0);assert.equal(finalGrammarSummary(p).corrected,60);assert.equal(finalGrammarSummary(p).best,60);p=submitFinalGrammar(p,2,wrong,'third');assert.equal(finalGrammarSummary(p).latest?.score,0);assert.equal(finalGrammarSummary(p).best,60);
});
test('older final test versions remain in evidence without consuming current attempts',()=>{
 const old=assessFinalGrammar(fresh(),right,'old');old.version=0;const p={...fresh(),finalGrammarAttempts:[old]};assert.equal(finalGrammarAttempts(p).length,0);const next=submitFinalGrammar(p,0,right,'new');assert.equal(next.finalGrammarAttempts!.length,2);assert.equal(next.finalGrammarAttempts![0],old);assert.equal(finalGrammarAttempts(next).length,1);
});
test('draft restore validates learner-attempt baseline, complete shape, choices and section',()=>{
 const d={afterAttemptId:null,answers:Array(60).fill(-1),section:0,requestId:'00000000-0000-4000-8000-000000000001'};assert.equal(validFinalDraft(d,null),true);assert.equal(validFinalDraft(d,'new-result'),false);assert.equal(validFinalDraft({...d,section:15},null),false);assert.equal(validFinalDraft({...d,answers:Array(59).fill(0)},null),false);assert.equal(validFinalDraft({...d,answers:Array(60).fill(3)},null),false);assert.equal(validFinalDraft({...d,requestId:'bad'},null),false);assert.equal(validFinalDraft(null,null),false);
});
