import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course,publicCourseLesson,classroomLesson} from '../lib/course.ts';
import {textbookForLesson} from '../lib/textbook-alignment.ts';
import {assessChallenge} from '../lib/challenges.ts';
import {saveBookWritingCheck,saveWritingCheck} from '../lib/writing-check.ts';
import {freshLesson} from '../lib/learning.ts';
import legacy from '../lib/legacy-skill-materials.json' with {type:'json'};
import {recordingFor} from '../lib/audio.ts';
test('all 15 skill packs match the book map and produce 45 independently scored listening answers',()=>{
 assert.equal(course.length,15);let total=0;
 for(const l of course){assert.deepEqual(l.skills.unitCodes,textbookForLesson(l.id).map(u=>u.code));assert.equal(l.audio,l.skills.listening.script);assert.equal(l.writing,l.skills.writing.prompt);assert.equal(l.pair.task,l.skills.speaking.task);assert.equal(classroomLesson(l).listeningQuestions.length,3);
 const tasks=l.challenges.filter(c=>c.stage==='listening');assert.equal(tasks.length,2);
 for(const c of tasks){const a=assessChallenge(c,c.prompts.map(p=>p.accepted[0]),'','qa');assert.equal(a.score,a.total);total+=a.total;const wrong=assessChallenge({...c,kind:'short'},c.prompts.map(()=> 'not supported'),'','qa-wrong');assert.equal(wrong.score,0);}
 const view=publicCourseLesson(l);assert.ok(!('model' in view.skills.writing));for(const q of view.skills.listening.questions)assert.ok(!('answer'in q)&&!('why'in q));for(const c of view.challenges)for(const p of c.prompts)assert.ok(!('accepted'in p));
 }assert.equal(total,45);
});
test('updated writing gets five independent checks without overwriting earlier work or budgets',()=>{
 const l=course[0],p=freshLesson();saveWritingCheck(l,p,'My original saved writing.','old');p.pairNotes='Earlier conversation notes';const before=JSON.stringify({checks:p.writingChecks,draft:p.draft,pairNotes:p.pairNotes});
 const first=saveBookWritingCheck(l,p,l.skills.writing.model,'book-1',1);assert.equal(saveBookWritingCheck(l,p,'retry changed text','book-1'),first);
 for(let i=2;i<=5;i++)saveBookWritingCheck(l,p,l.skills.writing.model,'book-'+i,i);
 assert.throws(()=>saveBookWritingCheck(l,p,'Another valid piece of writing.','six'),/All 5/);assert.equal(p.bookWritingChecks?.length,5);assert.equal(JSON.stringify({checks:p.writingChecks,draft:p.draft,pairNotes:p.pairNotes}),before);
});
test('earlier lesson audio stays playable for saved listening results',async()=>{assert.equal(legacy.length,15);for(const l of legacy)assert.ok(await recordingFor(l.audio),l.lessonId);});
test('short listening answers accept natural number and phrase variants',()=>{
 const c=course[2].challenges.find(c=>c.id==='listening-book-03-v1-details')!;assert.equal(assessChallenge(c,['12','tea'],'','variants').score,2);
 const last=course[14].challenges.find(c=>c.id==='listening-book-15-v1-details')!;assert.equal(assessChallenge(last,['by card','stop 4'],'','variants').score,2);
});
test('public writing rubrics stay in sync without importing listening keys or model responses',async()=>{
 const {writingRubrics}=await import('../lib/writing-rubrics.ts');for(const l of course){assert.deepEqual(writingRubrics[l.id].signals,l.skills.writing.signals);assert.deepEqual(writingRubrics[l.id].target,l.skills.writing.target);assert.ok(!('model' in writingRubrics[l.id]));}
});
