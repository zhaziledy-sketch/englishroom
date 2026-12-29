import {test} from 'node:test';
import {helpKey} from '../lib/challenges.ts';
import assert from 'node:assert/strict';
import {course,publicCourseLesson,classroomLesson} from '../lib/course.ts';
import {assess,freshLesson,goalStatus} from '../lib/learning.ts';
import {lessonSchema,studentLesson} from '../lib/lesson.ts';
test('all 15 lessons have usable original tasks and valid classroom snapshots',()=>{
 assert.equal(course.length,15);assert.equal(new Set(course.map(x=>x.reading)).size,15);assert.equal(new Set(course.map(x=>x.audio)).size,15);
 for(const l of course){assert.equal(l.rq.length,3);assert.equal(l.lq.length,3);assert.ok(l.reading.length>100);assert.ok(l.audio.length>100);assert.ok(l.explanation.length>90);assert.ok(l.transfer.source!==l.reading);assert.ok(l.pair.A!==l.pair.B);assert.ok(l.pair.C);assert.equal(l.checklist.length,3);const validation=lessonSchema.safeParse(classroomLesson(l));assert.ok(validation.success,validation.success?'':JSON.stringify(validation.error.issues));for(const block of [l.rq,l.lq,l.practice,l.retry,l.transfer.questions]){for(const q of block){assert.ok(q.answer>=0&&q.answer<q.options.length);assert.ok(q.why.length>12);}}}
});
test('learner course projection contains no answer keys or explanations for questions',()=>{for(const l of course){const p=publicCourseLesson(l);for(const a of [...p.rq,...p.lq,...p.practice,...p.retry,...p.transfer.questions]){assert.equal('answer' in a,false);assert.equal('why' in a,false);}}});
test('first transfer attempt is distinct from another try after answer feedback',()=>{const l=course[0],p=freshLesson();const a=assess(l,p,'transfer',l.transfer.questions.map(q=>q.answer),'a');assert.equal(a.independent,true);p.attempts.push(a);const b=assess(l,p,'transfer',l.transfer.questions.map(q=>q.answer),'b');assert.equal(b.independent,false);assert.equal(p.attempts[0],a);});
test('support can never produce an independent transfer outcome',()=>{const l=course[1],p=freshLesson();p.help.push(helpKey('transfer'));const a=assess(l,p,'transfer',l.transfer.questions.map(q=>q.answer),'a');assert.equal(a.assisted,true);assert.equal(a.independent,false);p.attempts.push(a);assert.equal(goalStatus(p),'With help / repeat');});
test('a practice success is never treated as proof of independent transfer',()=>{const l=course[0],p=freshLesson();p.attempts.push(assess(l,p,'practice',l.practice.map(q=>q.answer),'a'));assert.equal(goalStatus(p),'Practising');assert.equal(p.observation,undefined);});
test('invalid answer arrays cannot be scored',()=>{const l=course[0];for(const a of [[],[999,999],[-1,0],[.5,0]])assert.throws(()=>assess(l,freshLesson(),'transfer',a,'a'));});
test('wrong answer feedback explains each error and keeps exact evidence',()=>{const l=course[0];const answers=l.rq.map(q=>(q.answer+1)%q.options.length);const a=assess(l,freshLesson(),'reading',answers,'id',123);assert.equal(a.score,0);assert.equal(a.created,123);assert.deepEqual(a.answers,answers);assert.ok(a.feedback.every(x=>!x.correct&&x.why.length&&x.expected.length));});
test('new learner has no invented score, observation or completed work',()=>{const p=freshLesson();assert.equal(goalStatus(p),'No evidence yet');assert.equal(p.revisions.length,0);assert.equal(p.observation,undefined);});

test('classroom projection hides unreleased sources and never contains keys',()=>{const l=classroomLesson(course[2]);const waiting=studentLesson(l,0);assert.equal(waiting.reading,'');assert.equal(waiting.listeningQuestions.length,0);assert.equal(waiting.writingPrompt,'');const reading=studentLesson(l,1);assert.ok(reading.reading.length>0);assert.equal(reading.listeningQuestions.length,0);assert.equal('accepted' in reading.readingQuestions[0],false);});
