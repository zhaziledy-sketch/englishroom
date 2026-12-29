import {test} from 'node:test';
import assert from 'node:assert/strict';
import {splitUtterances,recordingFor} from '../lib/audio.ts';
import {course} from '../lib/course.ts';
test('speaker labels are omitted from spoken utterances, including single-letter and multiword roles',()=>{
 assert.deepEqual(splitUtterances('A: Hello! B: Good morning.'),[{speaker:'A',text:'Hello!'},{speaker:'B',text:'Good morning.'}]);
 assert.deepEqual(splitUtterances('Café assistant: Two pounds. Customer: Thank you.'),[{speaker:'Café assistant',text:'Two pounds.'},{speaker:'Customer',text:'Thank you.'}]);
});
test('monologues retain their text and are not truncated at clock times',()=>{const text='The bus leaves at 2:30. Be there at two.';assert.deepEqual(splitUtterances(text),[{speaker:'Narrator',text}]);});
test('all lesson scripts keep every spoken word when labels are removed',()=>{for(const l of course){const turns=splitUtterances(l.audio);assert.ok(turns.length);assert.ok(turns.every(t=>t.text.length));const expected=l.audio.replace(/(?<!\w)([A-Z][A-Za-zé]*(?:\s+[A-Za-z]+)?):\s*/g,'').replace(/\s+/g,' ').trim();assert.equal(turns.map(t=>t.text).join(' '),expected);}});
test('edited text cannot silently play a recording of an older script',async()=>{assert.equal(await recordingFor('Completely different custom lesson, no matching recording.'),null);});

test('each of 15 lessons resolves both exact dialogue and phrase recordings, including the classroom snapshot',async()=>{
 const {recordings}=await import('../lib/recordings.ts');
 const {classroomLesson}=await import('../lib/course.ts');
 assert.equal(recordings.length,60);
 for(const l of course){
  const dialogue=await recordingFor(l.audio),phrases=await recordingFor(l.chunks.map(x=>x[0]).join('. '));
  assert.equal(dialogue?.lessonId,l.id);assert.equal(dialogue?.kind,'dialogue');
  assert.equal(phrases?.lessonId,l.id);assert.equal(phrases?.kind,'phrases');
  assert.equal((await recordingFor(classroomLesson(l).listeningScript))?.file,dialogue?.file);
  assert.equal(await recordingFor(l.audio+' An edited instruction.'),null);
 }
});
test('all catalogue assets exist with the expected size and are nonempty MP3 files',async()=>{
 const {recordings}=await import('../lib/recordings.ts');const fs=await import('node:fs');
 for(const r of recordings){const bytes=fs.readFileSync(new URL('../public'+r.file,import.meta.url));assert.equal(bytes.length,r.bytes);assert.ok(r.duration>3);assert.ok(bytes.length>1000);assert.ok(bytes.subarray(0,3).toString()==='ID3'||bytes[0]===255);}
});
