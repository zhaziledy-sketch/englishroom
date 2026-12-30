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
const setup=crypto.randomUUID();
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','--hostname','localhost','--port','3187'],{
 stdio:'inherit',env:{...process.env,TEACHER_SETUP_CODE:setup,TEACHER_USERNAME:'teacher',TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:'',BLOB_READ_WRITE_TOKEN:'',OPENAI_API_KEY:''}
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
 const check='/api/speaking?diagnostic=1';
 const sample=clip.slice(0,8192);
 const checks=new Map();
 for(const l of data.course){
   const testId=crypto.randomUUID();
   form.set('lesson',l.id); form.set('id',testId);
   form.set('audio',new Blob([sample],{type:'audio/wav'}),'sample.wav');
   const resp=await fetch(origin+check,{method:'POST',headers:{cookie,origin},body:form});
   assert.equal(resp.status,200);
   checks.set(l.id,check+'&lesson='+l.id+'&id='+testId);
 }
 const before=(await request(check,200,cookie)).data;
 assert.equal(before.clips.length,15);
 assert.ok(before.clips.every(c=>!c.reentered));
 const reports='/api/speaking-reports';
 const packet={owner:before.owner,run:crypto.randomUUID(),seq:1,device:'Android · Chrome',source:'Микрофон',heard:'',errors:[],
 rows:data.course.map(l=>({id:l.id,saved:true,restored:false,played:false,issue:''}))};
 await request(reports,200,cookie,packet);
 await request(reports,401);
 await request(reports,403,cookie);
 await request(reports,400,cookie,{...packet,audio:'invalid'});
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
 const recovered=(await request(check,200,login.cookie)).data;
 assert.equal(recovered.clips.length,15);
 assert.ok(recovered.clips.every(c=>c.reentered));
 for(const path of checks.values()){
   const response=await fetch(origin+path,{headers:{cookie:login.cookie}});
   assert.equal(response.status,200);
   assert.deepEqual(new Uint8Array(await response.arrayBuffer()),sample);
 }
 await request(checks.get(lessonId),404,other.cookie);
 await request(check,401,cookie);
 assert.equal((await fetch(origin+check,{method:'DELETE',headers:{origin,cookie:login.cookie}})).status,200);
 assert.equal((await request(check,200,login.cookie)).data.clips.length,0);
 assert.equal((await play(login.cookie)).status,200);
 assert.equal((await request('/api/learn',200,login.cookie)).data.progress.lessons[lessonId].speakingRecordings.length,1);
 await request(reports,403,other.cookie,packet);
 const teacher=await request('/api/auth',200,'',{action:'register',name:'QA Teacher',username:'teacher',setupCode:setup,password:crypto.randomUUID()});
 const updated={...packet,seq:2,heard:'Не во всех',errors:['Урок 2 · Плеер не ответил'],rows:packet.rows.map((r,i)=>({...r,restored:true,played:i!==1,issue:i===1?'Плеер не ответил':''}))};
 await request(reports,200,login.cookie,updated);
 await request(reports,200,login.cookie,packet);
 const inbox=(await request(reports+'?issues=1&q=Android',200,teacher.cookie)).data;
 assert.equal(inbox.total,1);
 assert.equal(inbox.reports[0].username,student.username);
 assert.equal(inbox.reports[0].rows[1].issue,'Плеер не ответил');
 assert.equal(inbox.reports[0].rows.filter(r=>r.played).length,14);
 assert.equal(inbox.reports[0].owner,undefined);
 assert.equal((await request(reports+'?q=iPhone',200,teacher.cookie)).data.total,0);
 console.log('Teacher reports: verified isolation, filtering, stale update protection and error details');
{
 const {execFileSync}=await import('node:child_process');
 execFileSync('npm',['install','--prefix',dir,'--ignore-scripts','--no-audit','--no-fund','playwright-core@1.60.0'],{timeout:60000});
 const user='qa-report-test',password=crypto.randomUUID(),url=origin;
  const pw=await import(join(dir,'node_modules/playwright-core/index.mjs'));
 async function check(chrome){
 const browser=chrome?await pw.chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}):await pw.webkit.launch();
 try{
 const ctx=await browser.newContext({...pw.devices[chrome?'Pixel 5':'iPhone 13'],viewport:{width:chrome?360:390,height:800}});
 const p=await ctx.newPage();p.setDefaultTimeout(30000);
 const tap=(name)=>p.getByRole('button',{name,exact:true}).tap();
 const auth=async(create)=>{
   await p.locator('form button:enabled').waitFor();
   if(create)await p.fill('input[name=name]','QA Diagnostics');
   await p.fill('input[name=username]',user);await p.fill('input[name=password]',password);
   await p.tap('form button');await p.waitForURL(url+'/speaking-check');
 };
 console.log('PHONE page status',(await p.goto(url+'/speaking-check')).status());
 await p.getByText('Создать аккаунт студента',{exact:true}).tap();
 await auth(true);
 if(chrome)await tap('Начать запись');
 else {
  await p.getByText('Если микрофон недоступен').tap();
  const wav=Buffer.alloc(48044);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
  wav.write('data',36);wav.writeUInt32LE(48000,40);
  for(let i=0;i<24000;i++)wav.writeInt16LE(Math.round(1000*Math.sin(i*0.1)),44+2*i);
  await p.locator('input[type=file]').setInputFiles({name:'memo.wav',mimeType:'audio/wav',buffer:wav});
 }
 let block=true;
 await p.route('**/api/speaking-reports',r=>block?r.abort():r.continue());
 await tap('Сохранить для 15 уроков');
 await p.getByRole('button',{name:'Выйти и войти снова'}).waitFor({timeout:100000});
 assert.equal(await p.getByText('Сохранено · войдите снова',{exact:true}).count(),15);
 console.log(chrome?'Chrome':'WebKit','PHONE saved all 15');
 await p.getByText('Повторить отправку').waitFor();
 block=false;
 await tap('Повторить отправку');
 await p.getByText('Отчёт сохранён в кабинете преподавателя').waitFor();
 await tap('Выйти и войти снова');await auth(false);
 await tap('Проверить звук · 15');
 await p.locator('li .good').nth(14).waitFor({timeout:65000});
 assert.equal(await p.locator('li .good').count(),15);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));

 const reportSent=p.waitForResponse(r=>r.url().endsWith('/api/speaking-reports')&&r.status()===200&&r.request().postDataJSON().heard==='Не во всех');
 await tap('Не во всех');
 await reportSent;
 await p.goto(url+'/speaking-reports');
 await p.getByText('Только для преподавателя').waitFor();
 const staff=await browser.newContext();
 await staff.addCookies([{url,name:teacher.cookie.split('=')[0],value:teacher.cookie.split('=')[1]}]);
 const inboxPage=await staff.newPage();
 await inboxPage.goto(url+'/speaking-reports');
 await inboxPage.locator('input[type=search]').fill(user);
 await inboxPage.getByText('Только с ошибками').click();
 const card=inboxPage.locator('article').filter({hasText:'QA Diagnostics'});
 await card.getByText('Есть проблема со звуком').waitFor();
 await card.locator('summary').click();
 assert.equal(await card.locator('.vi-row').count(),15);
 assert.equal(await card.locator('.vi-row .fine').count(),15);
 assert.equal(await card.count(),1);
 console.log('PHONE verified offline retry, login, private instructor UI, student search and one report for 15 lessons');
 }finally{await browser.close()}
 }
 await check(true);
}
 console.log('Verified 15 isolated voice checks, re-login, playback and cleanup.');
 console.log('Verified private audio restore, range playback, duplicate saves and isolation.');
 console.log('Passed registration, 15 lessons, autosave, conflict handling, logout, recovery and account isolation.');
}finally{
 server.kill('SIGTERM');
 await rm(dir,{recursive:true,force:true});
}
