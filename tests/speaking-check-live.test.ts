import {test} from 'node:test';
import {execFileSync,spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const live=process.env.GITHUB_REF==='refs/heads/chore/smoke-speaking-check-25826b0'&&process.env.GITHUB_EVENT_NAME==='push'&&process.env.GITHUB_RUN_ATTEMPT==='1';
test('Mobile Speaking check through the public UI',{skip:!live,timeout:250000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'speaking-'));
 const url='https://englishroom-nine.vercel.app',user='qa'+randomUUID().slice(0,10),password=randomUUID();
 try{
 execFileSync('npm',['install','--prefix',dir,'--ignore-scripts','--no-audit','--no-fund','playwright-core@1.60.0'],{timeout:60000});
 const pw=await import(join(dir,'node_modules/playwright-core/index.mjs'));
 async function check(chrome:boolean){
 const browser=chrome?await pw.chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}):await pw.webkit.launch();
 try{
 const ctx=await browser.newContext({...pw.devices[chrome?'Pixel 5':'iPhone 13'],viewport:{width:chrome?360:390,height:800}});
 const p=await ctx.newPage();p.setDefaultTimeout(30000);
 const tap=(name:string)=>p.getByRole('button',{name,exact:true}).tap();
 const auth=async(create:boolean)=>{
   await p.locator('form button:enabled').waitFor();
   if(create)await p.fill('input[name=name]','QA Diagnostics');
   await p.fill('input[name=username]',user);await p.fill('input[name=password]',password);
   await p.tap('form button');await p.waitForURL(url+'/speaking-check');
 };
 await p.goto(url+'/speaking-check');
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
 await tap('Сохранить для 15 уроков');
 await p.getByRole('button',{name:'Выйти и войти снова'}).waitFor({timeout:100000});
 assert.equal(await p.getByText('Сохранено · войдите снова',{exact:true}).count(),15);
 console.log(chrome?'Chrome':'WebKit','PHONE saved all 15');
 await tap('Выйти и войти снова');await auth(false);
 await tap('Проверить звук · 15');
 await p.locator('li .good').nth(14).waitFor({timeout:65000});
 assert.equal(await p.locator('li .good').count(),15);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await tap('Скачать отчёт (.txt)');
 await p.getByText('Показать текст отчёта').tap();
 const report=await p.locator('textarea').inputValue();
 assert.ok(report.includes('Плеер: 15/15')&&!report.includes(password)&&!report.includes(user));
 console.log(chrome?'Chrome':'WebKit','PHONE played all 15 after re-login and exported report');
 await p.getByText('Удалить тестовые записи',{exact:true}).tap();
 await tap('Удалить только тестовые записи');
 await p.getByRole('button',{name:'Начать запись'}).waitFor();
 console.log(chrome?'Chrome':'WebKit','PHONE cleanup succeeded');
 await ctx.request.post(url+'/api/auth',{data:{action:'logout'},headers:{origin:url}});
 }finally{await browser.close()}
 }
 const childCode="import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';const pw=await import('/qa/node_modules/playwright-core/index.mjs'); const url="+JSON.stringify(url)+",user='qa'+randomUUID().slice(0,10),password=randomUUID(); await ("+check.toString()+")(false);";
 const results=await Promise.allSettled([check(true),new Promise<void>((resolve,reject)=>{
 const child=spawn('docker',['run','--rm','-i','-v',dir+':/qa:ro','mcr.microsoft.com/playwright:v1.60.0-noble','node','--input-type=module'],{stdio:['pipe','inherit','inherit']});
 child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error('WebKit exited '+code)));
 child.stdin.end(childCode);
 })]);
 for(const r of results)if(r.status==='rejected')throw r.reason;
 }finally{rmSync(dir,{recursive:true,force:true})}
});