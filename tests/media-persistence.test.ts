import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restoreDeviceDraft,encodeDeviceDraft} from '../lib/writing-draft.ts';
import {audioByteRange} from '../lib/audio-range.ts';
import {audioMime,uploadAudioMime} from '../lib/speaking-recordings.ts';
import {saveBookDraft,portfolioWriting} from '../lib/portfolio.ts';
import {saveBookWritingCheck} from '../lib/writing-check.ts';
import {buildPortfolioHTML,collectPortfolioWriting,audioDataURI} from '../lib/portfolio-export.ts';
import {course} from '../lib/course.ts';
import {freshLesson,type Progress} from '../lib/learning.ts';
import fs from 'node:fs';
test('device drafts never silently replace different online work, including legacy cached text',()=>{
 assert.deepEqual(restoreDeviceDraft('Old device text','New online text'),{text:'New online text',recovery:'Old device text'});
 assert.deepEqual(restoreDeviceDraft(encodeDeviceDraft('Unsaved edit','Earlier online text'),'New online text'),{text:'New online text',recovery:'Unsaved edit'});
 assert.deepEqual(restoreDeviceDraft(encodeDeviceDraft('Unsaved edit','Same base'),'Same base'),{text:'Unsaved edit',recovery:null});
 assert.deepEqual(restoreDeviceDraft(encodeDeviceDraft('Saved text','Older base'),'Saved text'),{text:'Saved text',recovery:null});
 assert.deepEqual(restoreDeviceDraft(null,'Online'),{text:'Online',recovery:null});
 assert.equal(restoreDeviceDraft('{unfinished prose','Online').recovery,'{unfinished prose');
});
test('saving and basic checking preserve existing online drafts and duplicate checks never mutate snapshots',()=>{
 const p=freshLesson();p.bookWritingDraft='Saved before draft history.';saveBookDraft(p,'Revised draft.','revision',10);assert.equal(portfolioWriting(p)[0].text,'Saved before draft history.');
 const a=saveBookWritingCheck(course[0],p,'My name is Dana. I am from Kazakhstan.','check',20),snapshot=JSON.stringify(p);
 assert.equal(saveBookWritingCheck(course[0],p,'Different text on a retry.','check',21),a);assert.equal(JSON.stringify(p),snapshot);
 assert.ok(portfolioWriting(p).some(v=>v.text==='Revised draft.'));
});
test('playback ranges support prefix/suffix/open-ended reads and reject invalid requests',()=>{
 assert.equal(audioByteRange(null,100),null);assert.deepEqual(audioByteRange('bytes=0-1',100),{offset:0,length:2});assert.deepEqual(audioByteRange('bytes=75-',100),{offset:75,length:25});assert.deepEqual(audioByteRange('bytes=-10',100),{offset:90,length:10});assert.deepEqual(audioByteRange('bytes=80-200',100),{offset:80,length:20});
 for(const h of ['bytes=100-','bytes=10-9','bytes=-0','bytes=0-1,4-8','nonsense','bytes=-','bytes=9007199254740993-'])assert.equal(audioByteRange(h,100),'invalid',h);
});
test('valid microphone/upload MIME variants are canonicalised without accepting nonaudio',()=>{
 assert.equal(audioMime('audio/x-m4a'),'audio/mp4');assert.equal(audioMime('audio/mp3'),'audio/mpeg');assert.equal(uploadAudioMime({name:'Answer.M4A',type:''}),'audio/mp4');assert.equal(uploadAudioMime({name:'voice.mp3',type:'application/octet-stream'}),'audio/mpeg');assert.equal(uploadAudioMime({name:'fake.mp3',type:'text/html'}),null);
});
test('portfolio export includes current online drafts, historical work, teacher feedback and playable original audio safely',()=>{
 const p=freshLesson();p.bookWritingDraft='Earlier online text <safe>.';p.draft='Archived task text.';p.portfolio={reflection:'I improved <script>alert(1)</script> & learned.',highlights:[]};p.speakingRecordings=[{id:'audio-id',role:'A',taskId:'club-conversation-v1',mime:'audio/mpeg',size:4,created:10,duration:1}];
 assert.equal(collectPortfolioWriting(p,[])[0].text,p.bookWritingDraft);
 const bytes=new Uint8Array([73,68,51,0]),uri=audioDataURI(bytes,'audio/mpeg'),state:Progress={revision:1,lessons:{[course[0].id]:p}};
 const html=buildPortfolioHTML({course,progress:state,name:'Dana & Aida',origin:'https://example.com',works:[{id:'w',lesson_id:course[0].id,text:'Submitted text.',created:15,feedback:'Teacher: clear work.',reviewed:20}],audio:{[course[0].id+':audio-id']:uri},now:100});
 assert.equal((html.match(/<section>/g)||[]).length,15);assert.ok(html.includes('Earlier online text &lt;safe&gt;.'));assert.ok(html.includes('Archived task text.'));assert.ok(html.includes('Teacher: clear work.'));assert.ok(html.includes('Dana &amp; Aida'));assert.ok(html.includes('<audio controls'));assert.ok(html.includes(uri));assert.ok(!html.includes('<script>'));assert.deepEqual(new Uint8Array(Buffer.from(uri.split(',')[1],'base64')),bytes);
 const linked=buildPortfolioHTML({course,progress:state,name:'Dana',origin:'https://example.com',works:[]});assert.ok(linked.includes('sign-in required'));assert.ok(!linked.includes('<audio controls'));assert.throws(()=>buildPortfolioHTML({course,progress:state,name:'Dana',origin:'javascript:alert(1)',works:[]}));
});
test('recorded role is captured with the audio and printing retains saved reflection and chosen work',()=>{
 const recorder=fs.readFileSync('components/course/speaking-recorder.tsx','utf8');assert.ok(recorder.includes("form.set('role',draft.role)"));assert.ok(recorder.includes('duration,role}'));
 const css=fs.readFileSync('app/club.css','utf8');assert.match(css,/@media print\{\.portfolio-print-reflection\{display:block\}/);assert.ok(css.includes('.portfolio-select .not-selected'));const ui=fs.readFileSync('components/course/english-portfolio.tsx','utf8');assert.ok(ui.includes('Save your changed reflections and selections'));assert.ok(ui.includes('buildPortfolioHTML'));assert.ok(ui.includes('current-online-draft')===false);
});
