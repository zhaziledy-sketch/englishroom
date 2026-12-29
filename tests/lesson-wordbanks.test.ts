import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course} from '../lib/course.ts';
import {lessonWordbank} from '../lib/lesson-wordbanks.ts';
import {existsSync} from 'node:fs';
test('every book topic has at least 32 supported vocabulary items and no repeated card',()=>{
 let total=0;
 for(const l of course){const groups=lessonWordbank(l.id,l.wordlist.entries),entries=groups.flatMap(g=>g.entries);assert.ok(entries.length>=32,l.id);assert.equal(groups[0].kind,'focus');assert.deepEqual(groups[0].entries.map(e=>e.term),l.wordlist.entries.map(e=>e.term));assert.equal(new Set(entries.map(e=>e.term.toLowerCase())).size,entries.length,l.id);for(const e of entries){assert.ok(e.meaning.trim().length>5,e.term);assert.match(e.ru,/[А-Яа-яЁё]/,l.id+' '+e.term+' Russian');assert.match(e.kk,/[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/,e.term);assert.ok(e.example.trim().length>6,e.term);if(e.audio)assert.ok(existsSync('public'+e.audio),e.term);}assert.ok(groups.some(g=>g.kind==='reading'));total+=entries.length;
 }assert.equal(total,520);
});
test('expanded vocabulary stays within the lesson topic and preserves ambiguous core meanings',()=>{
 const get=(i:number)=>lessonWordbank(course[i].id,course[i].wordlist.entries).flatMap(g=>g.entries);
 assert.ok(get(4).some(e=>e.term==='family'));assert.ok(get(4).some(e=>e.term==='take a shower'));
 assert.ok(get(7).some(e=>e.term==='trousers'));assert.ok(get(7).some(e=>e.term==='traffic lights'));
 assert.match(get(11).find(e=>e.term==='book')!.meaning,/arrange|reserve/i);
 assert.match(get(12).find(e=>e.term==='well')!.meaning,/good|successful/i);
 assert.ok(get(13).some(e=>e.term==='film'));assert.ok(get(13).some(e=>e.term==='festival'));
 assert.ok(get(14).some(e=>e.term==='departure'));assert.ok(get(14).some(e=>e.term==='vegetarian'));
});
test('displayed audio labels identify the actual recorded form and glossary contexts match the target form',()=>{
 const all=course.flatMap(l=>lessonWordbank(l.id,l.wordlist.entries).flatMap(g=>g.entries));
 for(const e of all)if(e.audio){assert.ok(e.audioTerm);assert.ok(!/[\u0400-\u04ff]/.test(e.audioTerm));}
 const get=(i:number,term:string)=>lessonWordbank(course[i].id,course[i].wordlist.entries).flatMap(g=>g.entries).find(e=>e.term===term)!;
 assert.equal(get(10,'apples').audio,undefined);assert.equal(get(10,'apples').audioTerm,undefined);assert.match(get(7,'Changing rooms').example,/Where are/);
 assert.match(get(13,'bought').meaning,/past simple and past participle/);assert.match(get(13,'bought').example,/have bought/);
});
test('translation review preserves agreement and the displayed singular/plural form',()=>{
 const get=(i:number,term:string)=>lessonWordbank(course[i].id,course[i].wordlist.entries).flatMap(g=>g.entries).find(e=>e.term===term)!;
 for(const [lesson,term,informal,formal] of [
  [3,'What do you do?','Кем ты работаешь?','Кем вы работаете?'],
  [3,'Where do you work?','Где ты работаешь?','Где вы работаете?'],
  [5,'What are you doing?','Что ты сейчас делаешь?','Что вы сейчас делаете?'],
  [11,'What are you going to do?','Что ты собираешься делать?','Что вы собираетесь делать?'],
  [13,'When did you go?','Когда ты ездил(а)?','Когда вы ездили?'],
 ] as const){const e=get(lesson,term);assert.ok(e.ru.includes(informal),term);assert.ok(e.ru.includes(formal),term);}
 assert.equal(get(9,'shelf (shelves)').ru,'полка (полки)');
 assert.equal(get(9,'shelf (shelves)').kk,'сөре (сөрелер)');
 assert.equal(get(9,'curtains').kk,'перделер');
 assert.equal(get(2,'To take away.').ru,'С собой.');
});
test('reviewed translations retain reading and service contexts in both languages',()=>{
 const get=(i:number,term:string)=>lessonWordbank(course[i].id,course[i].wordlist.entries).flatMap(g=>g.entries).find(e=>e.term===term)!;
 assert.match(get(1,'assistant').ru,/бюро находок/);assert.match(get(1,'assistant').kk,/қызметкері/);
 assert.equal(get(4,'seat').ru,'сиденье велосипеда');assert.equal(get(4,'seat').kk,'велосипед орындығы');
 assert.equal(get(2,'bill').kk,'есепшот');assert.equal(get(14,'bill').kk,'есепшот');
 assert.match(get(12,'pronunciation').kk,/айтылуы/);assert.match(get(12,'I need to practise…').kk,/дағдысын/);
 // Context corrections must not turn reservation / skill words into their unrelated senses.
 assert.equal(get(1,'book').ru,'книга');assert.equal(get(11,'book').ru,'бронировать');assert.equal(get(12,'well').ru,'хорошо');
});
