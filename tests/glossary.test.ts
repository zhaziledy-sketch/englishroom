import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course} from '../lib/course.ts';
import {glossaries,findGlossary,matchesGlossary,glossaryStats} from '../lib/glossary.ts';
test('all 15 course topics have complete English, Russian and Kazakh glossary entries',()=>{
 assert.deepEqual(glossaries.map(l=>l.lessonId),course.map(l=>l.id));
 assert.equal(glossaryStats.total,640);assert.ok(glossaryStats.distinct>500);
 assert.equal(glossaryStats.distinct,new Set(glossaries.flatMap(l=>l.entries.map(e=>e.term.toLowerCase()))).size);
 for(const l of glossaries){
  assert.ok(l.entries.length>=42,l.lessonId);assert.equal(l.entries.filter(e=>e.reading).length,3);
  assert.equal(l.entries.filter(e=>e.set==='core').length,20);assert.equal(l.entries.filter(e=>e.set==='more').length,20);
  assert.equal(new Set(l.entries.map(e=>e.term.toLowerCase())).size,l.entries.length,l.lessonId);
  for(const e of l.entries){
   for(const value of [e.term,e.meaning,e.ru,e.example,e.kk])assert.ok(value.trim().length>0,l.lessonId+' '+e.term);
   assert.ok(!/[\u0400-\u04ff]/.test(e.term+e.meaning+e.example),l.lessonId+' English content');
   assert.match(e.ru,/[а-яА-Я]/,e.term+' Russian');assert.match(e.kk,/[а-яА-ЯәғқңөұүһіӘҒҚҢӨҰҮҺІ]/,e.term+' Kazakh');
  }
 }
});
test('glossary search finds English words, Russian and Kazakh translations, and examples',()=>{
 const entry=findGlossary('course-15').find(e=>e.term==='bus stop')!;
 assert.ok(matchesGlossary(entry,'  BUS STOP  '));assert.ok(matchesGlossary(entry,'остановка'));assert.ok(matchesGlossary(entry,'аялдама'));assert.ok(matchesGlossary(entry,'Jo walks'));
 assert.ok(!matchesGlossary(entry,'snowboarding'));assert.ok(matchesGlossary(entry,''));assert.deepEqual(findGlossary('unknown'),[]);
});
