import {test} from 'node:test';import assert from 'node:assert/strict';
import {course} from '../lib/course.ts';import {lessonWordbank} from '../lib/lesson-wordbanks.ts';
import {exactWordbankRecording,spokenWordbankForm} from '../lib/wordbank-audio.ts';
import {existsSync,statSync} from 'node:fs';
test('draft exact-match lookup returns only the displayed form and a real audio file',()=>{
 let ready=0;
 for(const l of course)for(const e of lessonWordbank(l.id,l.wordlist.entries).flatMap(g=>g.entries)){
  const r=exactWordbankRecording(e.term);if(!r)continue;
  assert.equal(spokenWordbankForm(r.spoken),spokenWordbankForm(e.term));assert.ok(existsSync('public'+r.file));assert.equal(statSync('public'+r.file).size,r.bytes);ready++;
 }assert.ok(ready>440);
});
test('a singular, shorter phrase or missing article cannot substitute for the printed form',()=>{
 assert.notEqual(spokenWordbankForm('apples'),spokenWordbankForm('apple'));assert.notEqual(spokenWordbankForm('the lift'),spokenWordbankForm('lift'));assert.notEqual(spokenWordbankForm('Changing rooms'),spokenWordbankForm('changing room'));
 assert.notEqual(spokenWordbankForm('shelf (shelves)'),spokenWordbankForm('shelf'));
 assert.equal(spokenWordbankForm("I'm from…"),spokenWordbankForm("I'm from"));
 assert.equal(exactWordbankRecording('constructor'),null);
});

test('resolved word banks never use an audio alias that changes the printed words',()=>{
 let recorded=0;const deviceForms=new Set<string>();
 for(const l of course)for(const e of lessonWordbank(l.id,l.wordlist.entries).flatMap(g=>g.entries)){
  if(e.audio){const exact=exactWordbankRecording(e.term);assert.ok(exact);assert.equal(e.audio,exact.file);assert.equal(spokenWordbankForm(e.audioTerm??''),spokenWordbankForm(e.term));recorded++;}
  else deviceForms.add(e.term);
 }
 assert.ok(recorded>440);
 for(const form of ['Monday','a single room','the lift','To take away.','Changing rooms','shelf (shelves)','apples','bananas','carrots'])assert.ok(deviceForms.has(form),form+' must use its printed form rather than a different recorded word');
});
