import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course} from '../lib/course.ts';
import {COURSE_VERSION} from '../lib/challenges.ts';
const normal=(s:string)=>s.toLowerCase().replace(/[’‘]/g,"'").replace(/[.…?]/g,'').trim();
test('all 15 lessons use source-linked words in readings, interactions and writing',()=>{
 assert.equal(COURSE_VERSION,7);
 for(const l of course){
  assert.equal(l.wordlist.source,'EF 4e Elem Wordlist.pdf');assert.equal(l.wordlist.entries.length,8);
  for(const e of l.wordlist.entries){assert.ok(e.page>=1&&e.page<=23);assert.ok(e.file>=1&&e.file<=12);assert.match(e.ipa,/\//);assert.equal(normal(e.headword),normal(e.term));
   const term=normal(e.term).replace(/\s*\(.*\)/,'').replace(/^the /,'');
   assert.ok(term==='try'?/\btr(?:y|ies)\b/.test(normal(l.reading)):normal(l.reading).includes(term),l.id+' reading uses '+e.term);
  }
  const taskText=normal(JSON.stringify([l.practice,l.retry,l.challenges,l.pair,l.writing,l.transfer]));
  const repeated=l.wordlist.entries.filter(e=>taskText.includes(normal(e.term).replace(/\s*\(.*\)/,'').replace(/^the /,'')));
  assert.ok(repeated.length>=4,l.id+' recycles at least four target words beyond reading');
  assert.match(l.writing,/word bank/);assert.ok(l.pair.task&&l.pair.steps.length===3);
 }
});
test('ambiguous source words point to the correct verb or adverb section',()=>{
 assert.equal(course[11].wordlist.entries.find(e=>e.term==='book')?.file,10);
 assert.equal(course[12].wordlist.entries.find(e=>e.term==='well')?.file,11);
});
