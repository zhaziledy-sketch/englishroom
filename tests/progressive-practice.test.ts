import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course,publicCourseLesson} from '../lib/course.ts';
import {assessChallenge} from '../lib/challenges.ts';
import {writingRubrics} from '../lib/writing-rubrics.ts';
import tasks from '../lib/progressive-practice.json' with {type:'json'};
import stories from '../lib/online-readings.json' with {type:'json'};
import optional from '../lib/reading-optional-tasks.json' with {type:'json'};
import baseline from './fixtures/progression-baseline.json' with {type:'json'};
import crypto from 'node:crypto';
const hash=(value:unknown)=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
test('15 new situations are unique, correctly scored and preserve old task identities',()=>{
 assert.equal(tasks.length,15);assert.equal(new Set(tasks.map(t=>t.source)).size,15);
 const prompts=new Set<string>();
 for(const [i,l] of course.entries()){
  const c=l.challenges.find(c=>c.id===tasks[i].id)!;assert.ok(c);assert.ok(l.challenges.some(c=>c.id===l.id+'-mission-2'));
  const correct=c.prompts.map(p=>p.accepted[0]);assert.equal(assessChallenge(c,correct,'','right').score,c.prompts.length);
  if(c.kind==='short'||c.kind==='repair')assert.equal(assessChallenge(c,c.prompts.map(()=> 'unsupported answer'),'','wrong').score,0);
  else assert.ok(assessChallenge(c,[...correct].reverse(),'','reversed').score<c.prompts.length);
  for(const p of c.prompts){assert.ok(!prompts.has(p.text),p.text);prompts.add(p.text);}
  for(const p of publicCourseLesson(l).challenges.find(p=>p.id===c.id)!.prompts)assert.ok(!('accepted' in p)&&!('reason' in p));
 }
});
test('the required reading route has three distinct tasks and retains omitted evidence in its archive',()=>{
 for(const a of stories){assert.equal(a.taskIds.length,3);assert.equal(new Set(a.taskIds).size,3);assert.match(a.taskIds[0],/title|summary/);
 const omitted=optional.find(t=>t.lessonId===a.lessonId)!.taskIds;assert.equal(omitted.length,1);assert.ok(!a.taskIds.includes(omitted[0]));
 for(const id of [...a.taskIds,...omitted])assert.ok(course.find(l=>l.id===a.lessonId)!.challenges.some(c=>c.id===id));
 assert.equal(hash(a.text),baseline.stories[a.lessonId as keyof typeof baseline.stories]);
 }
});
test('writing length grows gradually and supplied models meet each new minimum',()=>{
 let previous=0;for(const l of course){const minimum=writingRubrics[l.id].minimumSentences;assert.ok(minimum>=previous&&minimum-previous<=(previous?1:4));previous=minimum;
 assert.ok(l.writing.includes(`Write ${minimum}–${minimum+1} sentences`));
 const sentences=l.skills.writing.model.split(/(?<=[.!?])\s+/).filter(Boolean);assert.ok(sentences.length>=minimum,l.id);
 }assert.equal(previous,7);
});

test('existing listening scripts and recorded audio input stay unchanged',()=>{for(const l of course)assert.equal(hash(l.audio),baseline.audio[l.id as keyof typeof baseline.audio]);});

const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b,'en')).map(([k,v])=>[k,canonical(v)])):value;
test('every previously scored challenge keeps its exact prompt, choices and answer key',()=>{const all=course.flatMap(l=>l.challenges);for(const [id,expected] of Object.entries(baseline.challenges)){const old=all.find(c=>c.id===id);assert.ok(old,id);assert.equal(hash(canonical(old)),expected,id);}});
