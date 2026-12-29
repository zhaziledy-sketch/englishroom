import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course} from '../lib/course.ts';
import {lessonScenes,sceneForLesson,momentForLesson} from '../lib/lesson-scenes.ts';
import {animeForLesson} from '../lib/lesson-anime.ts';
import {existsSync} from 'node:fs';
test('each of the 15 course lessons has its own topic scene',()=>{
 assert.equal(lessonScenes.length,course.length);
 assert.equal(new Set(lessonScenes.map(s=>s.kind)).size,15);
 for(const l of course){const s=sceneForLesson(l.n);assert.ok(s,l.id);assert.ok(s.title&&s.caption);assert.ok(s.words.length>=2);}
 assert.equal(sceneForLesson(0),undefined);assert.equal(sceneForLesson(16),undefined);
});
test('all lessons have a unique standalone large illustration',()=>{
 const panels=new Set<string>();
 for(const l of course){const art=animeForLesson(l.n);assert.ok(art);assert.ok(existsSync('public'+art.file));assert.ok(art.width>=1536);assert.ok(art.height>=1024);panels.add(art.file);}
 assert.equal(panels.size,15);for(const n of [0,16,1.5,NaN])assert.equal(animeForLesson(n),null);
});

test('club moments are distinct practice lines rather than repeated scene titles',()=>{
 const lines=new Set<string>();for(const l of course){const m=momentForLesson(l.n);assert.ok(m);assert.ok(m.prompt.length>12);assert.notEqual(m.line,sceneForLesson(l.n)!.title);lines.add(m.line);}assert.equal(lines.size,15);assert.equal(momentForLesson(0),null);assert.equal(momentForLesson(16),null);
});
