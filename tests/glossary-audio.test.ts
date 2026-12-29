import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {glossaries} from '../lib/glossary.ts';
import {wordRecording} from '../lib/glossary-audio.ts';
import manifest from '../lib/glossary-audio.json' with {type:'json'};
test('all glossary entries including Reading have matching English pronunciation recordings',()=>{
 const terms=glossaries.flatMap(l=>l.entries.map(e=>e.term));assert.equal(terms.length,640);assert.equal(Object.keys(manifest.entries).length,new Set(terms.map(t=>t.trim().toLowerCase())).size);assert.equal('partial' in manifest,false);
 assert.equal(manifest.accent,'en-GB');assert.equal(manifest.voice,'en-GB-SoniaNeural');
 for(const term of terms){const r=wordRecording(term);assert.ok(r,term);const spoken=term.replaceAll('…','').replaceAll('...','').replaceAll('’',"'").replace(/\s+/g,' ').replace(/^[ .]+|[ .]+$/g,'');assert.equal(r.spoken,spoken,term);assert.ok(!/[\u0400-\u04ff]/.test(r.spoken));
  const hash=createHash('sha256').update(manifest.voice+'|'+manifest.rate+'|'+r.spoken).digest('hex').slice(0,16);assert.equal(r.file,'/audio/glossary/word-'+hash+'.mp3');
  const file=new URL('../public'+r.file,import.meta.url);assert.equal(fs.statSync(file).size,r.bytes);assert.ok(r.bytes>=1000);assert.ok(r.duration>.2&&r.duration<20);
 }
});
test('audio lookup ignores surrounding spaces and case and rejects unknown entries',()=>{
 assert.equal(wordRecording(' STUDENT '),wordRecording('student'));assert.equal(wordRecording('not-a-glossary-entry'),null);assert.equal(wordRecording('constructor'),null);
});
