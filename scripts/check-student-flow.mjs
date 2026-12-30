// Run on an isolated CI runner. No production services or user credentials.
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createClient} from '@libsql/client';
import {migrateDatabase} from './migration-runner.mjs';

const dir=await mkdtemp(join(tmpdir(),'english-room-'));
const url='file:'+join(dir,'test.sqlite');
const db=createClient({url});
await migrateDatabase(db);
db.close();
const origin='http://localhost:3187';
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','--hostname','localhost','--port','3187'],{
 stdio:'inherit',env:{...process.env,TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:'',BLOB_READ_WRITE_TOKEN:'',OPENAI_API_KEY:''}
});
async function request(path,status,cookie='',body){
 const res=await fetch(origin+path,{method:body?'POST':'GET',headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
 assert.equal(res.status,status,path+' expected '+status+' got '+res.status);
 return {cookie:res.headers.get('set-cookie')?.split(';')[0],data:await res.json()};
}
try{
 for(let i=0;i<60;i++){
  try{await fetch(origin+'/api/auth');break}catch{await new Promise(resolve=>setTimeout(resolve,400))}
 }
 await request('/api/learn',401);
 const student={username:'qa-student',password:crypto.randomUUID()};
 const {cookie}=await request('/api/auth',200,'',{...student,action:'register',name:'Test student'});
 const {data}=await request('/api/learn',200,cookie);
 assert.equal(data.course.length,15);
 const lessonId=data.course[6].id;
 const save={action:'autosave-book',text:'My friends play music.',base:'',lessonId,revision:data.progress.revision};
 const result=await request('/api/learn',200,cookie,save);
 await request('/api/learn',409,cookie,{...save,text:'Outdated tab'});
 await request('/api/learn',409,cookie,{...save,revision:result.data.progress.revision,text:'Wrong base'});
 const clip=new Uint8Array(512*1024);
 clip.set(Buffer.from('RIFF'));clip.set(Buffer.from('WAVE'),8);clip.fill(117,44);
 const id=crypto.randomUUID(), form=new FormData();
 for(const [key,value] of Object.entries({lesson:lessonId,task:'conversation',role:'solo',id,duration:'5'}))form.set(key,value);
 form.set('audio',new Blob([clip],{type:'audio/wav'}),'answer.wav');
 const post=()=>fetch(origin+'/api/speaking',{method:'POST',headers:{cookie,origin},body:form});
 const response=await post();
 assert.equal(response.status,200);
 assert.equal((await (await post()).json()).recordings.length,1);
 const play=(session,range)=>fetch(origin+'/api/speaking?lesson='+lessonId+'&id='+id,{headers:{cookie:session,...(range?{range}:{})}});
 await request('/api/auth',200,cookie,{action:'logout'});
 await request('/api/learn',401,cookie);
 const login=await request('/api/auth',200,'',{...student,action:'login'});
 const p=(await request('/api/learn',200,login.cookie)).data.progress.lessons[lessonId];
 assert.equal(p.bookWritingDraft,save.text);
 assert.equal(p.bookWritingChecks?.length??0,0);
 assert.equal(p.bookWritingVersions?.length??0,0);
 const other=await request('/api/auth',200,'',{username:'qa-other',password:crypto.randomUUID(),action:'register',name:'Second student'});
 assert.equal((await request('/api/learn',200,other.cookie)).data.progress.lessons[lessonId],undefined);
 assert.equal((await play(cookie)).status,401);
 assert.equal((await play(other.cookie)).status,404);
 const full=await play(login.cookie);
 assert.equal(full.status,200);
 assert.deepEqual(new Uint8Array(await full.arrayBuffer()),clip);
 const partial=await play(login.cookie,'bytes=196600-196623');
 assert.equal(partial.status,206);
 assert.deepEqual(new Uint8Array(await partial.arrayBuffer()),clip.slice(196600,196624));
 console.log('Verified private audio restore, range playback, duplicate saves and isolation.');
 console.log('Passed registration, 15 lessons, autosave, conflict handling, logout, recovery and account isolation.');
}finally{
 server.kill('SIGTERM');
 await rm(dir,{recursive:true,force:true});
}
