import {test} from 'node:test';
import assert from 'node:assert/strict';
import reading from '../lib/reading-glossary.json' with {type:'json'};
import stories from '../lib/online-readings.json' with {type:'json'};
import {findGlossary} from '../lib/glossary.ts';
import {course} from '../lib/course.ts';
import {assessChallenge} from '../lib/challenges.ts';
test('45 reading terms have translations, exact story excerpts and valid return links without duplicate lesson entries',()=>{assert.equal(reading.length,45);for(const r of stories){const es=reading.filter(e=>e.lessonId===r.lessonId);assert.equal(es.length,3);for(const e of es){assert.ok(r.text.replaceAll('**','').includes(e.example),e.term);assert.ok(e.ru&&e.kk&&e.meaning);assert.ok(r.taskIds.includes(e.storyTask));const g=findGlossary(r.lessonId).filter(v=>v.term===e.term);assert.equal(g.length,1);assert.equal(g[0].readingExample,e.example);}}});
test('reading order starts with meaning and every option/key remains valid after review',()=>{for(const s of stories){assert.ok(/title|summary/.test(s.taskIds[0]));for(const id of s.taskIds){const c=course.find(l=>l.id===s.lessonId)!.challenges.find(c=>c.id===id)!;assert.equal(assessChallenge(c,c.prompts.map(p=>p.accepted[0]),'','key').score,c.prompts.length);}}});
