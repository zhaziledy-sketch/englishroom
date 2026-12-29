import {test} from 'node:test';
import assert from 'node:assert/strict';
import content from '../lib/grammar-content.json' with {type:'json'};
import {grammarTopics,grammarForLesson,grammarAttemptsFor,grammarTasksForLesson,grammarTaskById,GRAMMAR_VERSION} from '../lib/grammar-public.ts';
import {assessGrammar} from '../lib/grammar.ts';
import {freshLesson} from '../lib/learning.ts';
import {course,publicCourseLesson} from '../lib/course.ts';
import {lessonSummary,mistakesForLesson,taskStage} from '../lib/progress-summary.ts';
test('all 36 source grammar points cover the 12 textbook Files with correct PDF pages and 432 valid questions',()=>{
 assert.equal(content.length,36);const codes=Array.from({length:12},(_,i)=>['A','B','C'].map(c=>`${i+1}${c}`)).flat();
 assert.deepEqual(content.map(g=>g.code).sort(),codes.sort());assert.equal(new Set(content.map(g=>g.id)).size,36);
 for(const l of course)assert.equal(grammarForLesson(l.id).length,l.file==='Practical English'?0:3,l.id);
 for(const g of content){assert.ok(course.some(l=>l.id===g.lessonId));const unit=Number(g.code.slice(0,-1)),letter='ABC'.indexOf(g.code.at(-1)!);assert.equal(g.source.pdfPage,5+(unit-1)*3+letter);assert.equal(g.questions.length,3);assert.ok(g.rules.length&&g.forms.length&&g.activate&&g.mistake.explanation);for(const q of g.questions){assert.ok(q.options[q.answer]);assert.equal(new Set(q.options).size,q.options.length);assert.ok(q.why);}}
});
test('public grammar is the exact source projection with no question scoring keys',()=>{
 const project=(qs:typeof content[number]['questions'])=>qs.map(({answer,why,...q})=>q);const expected=content.map(g=>({...g,questions:project(g.questions),extraPractice:{...g.extraPractice,questions:project(g.extraPractice.questions)}}));assert.deepEqual(grammarTopics,expected);
 for(const g of grammarTopics)for(const q of [...g.questions,...g.extraPractice.questions]){assert.ok(!('answer' in q));assert.ok(!('why' in q));}
});
test('every grammar point grades all correct and all wrong answers with useful feedback',()=>{
 for(const g of content){const p=freshLesson(),right=g.questions.map(q=>q.answer),wrong=g.questions.map(q=>(q.answer+1)%q.options.length);const good=assessGrammar(g.lessonId,p,g.id,right,'right');assert.equal(good.score,3);assert.equal(good.independent,false);assert.equal(good.version,GRAMMAR_VERSION);const bad=assessGrammar(g.lessonId,p,g.id,wrong,'wrong');assert.equal(bad.score,0);for(const f of bad.feedback)assert.ok(f.expected&&f.why);}
});
test('grammar has five persistent attempts per point without consuming other task budgets',()=>{
 const g=content[0],other=content[1],p=freshLesson();p.grammarAttempts=[];
 for(let i=0;i<5;i++)p.grammarAttempts.push(assessGrammar(g.lessonId,p,g.id,g.questions.map(q=>q.answer),'try'+i));
 assert.throws(()=>assessGrammar(g.lessonId,p,g.id,[0,0,0],'sixth'),/All 5 attempts/);assert.equal(p.grammarAttempts.length,5);assert.equal(p.attempts.length,0);assert.equal(grammarAttemptsFor(p,other.id).length,0);assert.doesNotThrow(()=>assessGrammar(other.lessonId,p,other.id,other.questions.map(q=>q.answer),'other'));
 const old=freshLesson();old.grammarAttempts=p.grammarAttempts.map(a=>({...a,version:0}));assert.equal(grammarAttemptsFor(old,g.id).length,0);assert.doesNotThrow(()=>assessGrammar(g.lessonId,old,g.id,[0,0,0],'new'));
});
test('grammar rejects incomplete, fractional, out-of-range and cross-lesson submissions',()=>{
 const g=content[0],p=freshLesson();for(const a of [[],[0,0],[0,0,0,0],[-1,0,0],[0.5,0,0],[99,0,0]])assert.throws(()=>assessGrammar(g.lessonId,p,g.id,a,'bad'),/Choose one answer/);assert.throws(()=>assessGrammar('course-15',p,g.id,[0,0,0],'wrong-lesson'),/does not belong/);
});
test('saved grammar results join progress and mistake links; corrected errors leave review',()=>{
 const g=content[0],l=publicCourseLesson(course[0]),p=freshLesson();p.grammarAttempts=[assessGrammar(l.id,p,g.id,g.questions.map(q=>(q.answer+1)%q.options.length),'first')];
 let m=mistakesForLesson(l,p);assert.equal(m.length,3);assert.equal(m[0].taskKey,g.id);assert.equal(taskStage(l,m[0].taskKey),2);assert.equal(m[0].left,4);assert.equal(m[0].expected,g.questions[0].options[g.questions[0].answer]);assert.equal(lessonSummary(l,p).checked,1);
 p.grammarAttempts.push(assessGrammar(l.id,p,g.id,g.questions.map(q=>q.answer),'fixed'));assert.equal(mistakesForLesson(l,p).length,0);assert.equal(lessonSummary(l,p).corrected,3);assert.equal(lessonSummary(l,p).fullyCorrect,1);
});

test('all expanded topics have detailed notes, writing and three nine-question activity sections',()=>{
 let count=0;for(const g of content){assert.equal(g.deeper.length,3);for(const note of g.deeper){assert.ok(note.heading);assert.ok(note.text.split(/\s+/).length>=20,g.code+': '+note.heading);}assert.ok(g.writing.length>80);const extra=g.extraPractice;assert.equal(extra.id,g.id+'-extra');assert.equal(extra.questions.length,9);assert.equal(new Set([...g.questions,...extra.questions].map(q=>JSON.stringify([q.prompt,q.options]))).size,12,g.code);assert.deepEqual([...new Set(extra.questions.map(q=>q.section))],['Build the form','Repair the sentence','Use it in context']);for(const section of ['Build the form','Repair the sentence','Use it in context'])assert.equal(extra.questions.filter(q=>q.section===section).length,3);for(const q of extra.questions){assert.ok(q.options[q.answer]);assert.equal(new Set(q.options).size,3);assert.ok(q.why);}count+=g.questions.length+extra.questions.length;}assert.equal(count,432);
});
test('all 36 extra sets grade independently, save nine feedback items and enforce their own cap',()=>{
 for(const g of content){const p=freshLesson(),e=g.extraPractice,right=e.questions.map(q=>q.answer),wrong=e.questions.map(q=>(q.answer+1)%q.options.length);const base=assessGrammar(g.lessonId,p,g.id,g.questions.map(q=>q.answer),'original');p.grammarAttempts=[base];const snapshot=JSON.stringify(base);const bad=assessGrammar(g.lessonId,p,e.id,wrong,'wrong');assert.equal(bad.score,0);assert.equal(bad.feedback.length,9);p.grammarAttempts.push(bad);for(let i=1;i<5;i++)p.grammarAttempts.push(assessGrammar(g.lessonId,p,e.id,right,'extra'+i));assert.equal(p.grammarAttempts.at(-1)?.score,9);assert.throws(()=>assessGrammar(g.lessonId,p,e.id,right,'sixth'),/All 5 attempts/);assert.equal(grammarAttemptsFor(p,g.id).length,1);assert.equal(JSON.stringify(base),snapshot);assert.doesNotThrow(()=>assessGrammar(g.lessonId,p,g.id,base.answers,'base-again'));assert.equal(grammarTaskById(e.id)?.questions.length,9);assert.equal(taskStage(course.find(l=>l.id===g.lessonId)!,e.id),2);assert.ok(grammarTasksForLesson(g.lessonId).some(t=>t.id===e.id));}
});
test('extra practice errors link to the right set and disappear after correction',()=>{
 const g=content[0],e=g.extraPractice,l=publicCourseLesson(course[0]),p=freshLesson();p.grammarAttempts=[assessGrammar(l.id,p,e.id,e.questions.map(q=>(q.answer+1)%q.options.length),'wrong-extra')];const errors=mistakesForLesson(l,p);assert.equal(errors.length,9);assert.equal(errors[8].taskKey,e.id);assert.equal(errors[8].prompt,e.questions[8].prompt);assert.equal(errors[8].expected,e.questions[8].options[e.questions[8].answer]);p.grammarAttempts.push(assessGrammar(l.id,p,e.id,e.questions.map(q=>q.answer),'fixed-extra'));assert.equal(mistakesForLesson(l,p).length,0);assert.equal(lessonSummary(l,p).corrected,9);
});
test('extra sets reject invalid or cross-lesson submissions without consuming attempts',()=>{
 const g=content[0],e=g.extraPractice,p=freshLesson();for(const answers of [[],[0,0,0],Array(10).fill(0),[...Array(8).fill(0),-1],[...Array(8).fill(0),0.5],[...Array(8).fill(0),9]])assert.throws(()=>assessGrammar(g.lessonId,p,e.id,answers,'invalid'),/Choose one answer/);assert.throws(()=>assessGrammar('course-15',p,e.id,Array(9).fill(0),'cross-lesson'),/does not belong/);assert.equal(p.grammarAttempts,undefined);
});
