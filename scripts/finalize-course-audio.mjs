import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const input=process.argv[2]??'.sites-runtime/audio-generation/recordings.json';
const recordings=JSON.parse(fs.readFileSync(input,'utf8'));
if(recordings.length!==30)throw new Error('Expected all 30 completed recordings.');
const entries=recordings.map(r=>{
 const actual=createHash('sha256').update(r.sourceText).digest('hex');
 if(actual!==r.textHash)throw new Error('Recording does not match its source.');
 const file=path.resolve('public'+r.file);const size=fs.statSync(file).size;
 if(size!==r.bytes||size<1000||r.duration<3)throw new Error('Empty or incomplete audio file.');
 return {lessonId:r.lessonId,kind:r.kind,file:r.file,textHash:r.textHash,duration:r.duration,bytes:size};
});
if(new Set(entries.map(x=>x.lessonId+':'+x.kind)).size!==30)throw new Error('Duplicate/missing lesson recording.');
const archived=JSON.parse(fs.readFileSync('public/audio/manifest.json','utf8')).recordings;
const merged=[...new Map([...archived,...entries].map(r=>[r.textHash,r])).values()];
fs.writeFileSync('lib/recordings.ts',`// Generated from verified audio sources. No transcripts or answer keys are bundled here.\nexport const recordings: {lessonId:string;kind:'dialogue'|'phrases';file:string;textHash:string;duration:number;bytes:number}[] = ${JSON.stringify(merged,null,2)};\n`);
fs.writeFileSync('public/audio/manifest.json',JSON.stringify({version:1,accent:'en-GB',provider:'Microsoft Edge neural TTS',voices:['en-GB-RyanNeural','en-GB-SoniaNeural'],rate:'-12%',recordings:merged},null,2)+'\n');
console.log(JSON.stringify({files:entries.length,seconds:Math.round(entries.reduce((n,x)=>n+x.duration,0)),bytes:entries.reduce((n,x)=>n+x.bytes,0)}));
