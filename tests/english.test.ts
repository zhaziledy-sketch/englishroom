import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {course,classroomLesson} from '../lib/course.ts';
import {initialLesson} from '../lib/seed.ts';
const cyrillic=/[\u0400-\u04ff]/;
test('every built-in activity and feedback explanation is in English',()=>{
 assert.equal(course.length,15);
 for(const l of course){assert.equal(cyrillic.test(JSON.stringify(l)),false,l.id);assert.equal(cyrillic.test(JSON.stringify(classroomLesson(l))),false,l.id+' classroom');assert.ok(l.chunks.every(([phrase,meaning])=>phrase&&meaning&&phrase!==meaning));}
 assert.equal(cyrillic.test(JSON.stringify(initialLesson)),false);
});
test('learner and classroom UI messages, placeholders and audio controls have no Russian strings',()=>{
 const files=['components/course/final-grammar-test.tsx','lib/final-grammar.ts','lib/final-grammar-public.ts','components/course/challenge-card.tsx','lib/feedback-copy.ts','components/course/inline-text.tsx','lib/inline-format.ts','components/course/grammar-lab.tsx','lib/grammar.ts','lib/grammar-public.ts','lib/glossary-audio.ts','lib/glossary-player.ts','lib/audio-focus.ts','components/course/wordlist-focus.tsx','components/course/adventure-map.tsx','components/course/cafe-adventure.tsx','lib/cafe-story.ts','lib/cafe-story-public.ts','components/course/glossary.tsx','lib/glossary.ts','components/course/progress-dashboard.tsx','components/course/attempt-meter.tsx','lib/progress-summary.ts','lib/attempt-policy.ts','components/course/lesson-scene.tsx','lib/lesson-scenes.ts','components/branding/university.tsx','app/page.tsx','app/classroom/page.tsx','components/course/voice-player.tsx','lib/learning.ts','lib/lesson.ts','lib/seed.ts','lib/server.ts','app/api/learn/route.ts','app/api/room/route.ts','app/layout.tsx'];
 for(const file of files){const source=fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);function visit(n:ts.Node){if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||ts.isJsxText(n)||ts.isTemplateHead(n)||ts.isTemplateMiddle(n)||ts.isTemplateTail(n))assert.equal(cyrillic.test(n.text),false,file+': '+n.getText(tree));ts.forEachChild(n,visit);}visit(tree);}
 assert.ok(fs.readFileSync(new URL('../app/layout.tsx',import.meta.url),'utf8').includes('lang="en"'));
});
