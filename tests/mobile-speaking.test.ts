import {test} from 'node:test';
import {execFileSync,spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

const live=process.env.GITHUB_REPOSITORY==='zhaziledy-sketch/englishroom' &&
 process.env.GITHUB_REF==='refs/heads/chore/phone-speaking-e8004f9' &&
 process.env.GITHUB_EVENT_NAME==='push' && process.env.GITHUB_RUN_ATTEMPT==='1';

test('Mobile speaking, all lessons',{skip:!live,timeout:640000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'mobile-speaking-'));
 const url='https://englishroom-nine.vercel.app';
 try {
  execFileSync('npm',['install','--prefix',dir,'--ignore-scripts','--no-audit','--no-fund','playwright-core@1.60.0'],{timeout:60000});
  const pw=await import(join(dir,'node_modules/playwright-core/index.mjs'));
  async function check(engine:string){
   const user='qa'+randomUUID().slice(0,10),password=randomUUID();
   const chrome=engine==='chromium';
   const log=(...args:unknown[])=>console.log('MOBILE',engine,...args);
   const browser=await pw[engine].launch(chrome?{channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}:{headless:true});
   try {
    async function open(register:boolean){
     const ctx=await browser.newContext({...pw.devices[chrome?'Pixel 5':'iPhone 13'],viewport:chrome?{width:320,height:700}:{width:390,height:844}});
     const page=await ctx.newPage();
     page.setDefaultTimeout(20000);
     await page.goto(url+'/login'+(register?'?mode=register':''),{waitUntil:'domcontentloaded'});
     await page.locator('form button:enabled').waitFor();
     if(register)await page.fill('input[name=name]','QA Mobile '+engine);
     await page.fill('input[name=username]',user);
     await page.fill('input[name=password]',password);
     await page.tap('form button');
     await page.waitForURL(url+'/');
     return page;
    }
    async function visit(page:any,id:string){
      await page.goto(url+'/?lesson='+id+'&task=speaking',{waitUntil:'domcontentloaded'});
      const box=page.locator('.speaking-recorder:visible').first();
      await box.waitFor();
      return box;
    }
    async function layout(box:any,id:string){
      const issues=await box.evaluate((b:HTMLElement)=>{
       const outer=b.getBoundingClientRect();
       const bad=Array.from(b.querySelectorAll('button,a,audio,input,article')).filter(x=>{
         const r=x.getBoundingClientRect();
         return r.width>0&&(r.right>outer.right+1||r.left<outer.left-1||r.right>innerWidth+1||r.left<0);
       }).map(x=>x.tagName+' '+x.className);
       if(document.documentElement.scrollWidth>innerWidth+1)bad.push('page overflow');
       return bad;
      });
      if(issues.length)log('layout',id,issues.join(','));
    }
    const p=await open(true);
    log('viewport',await p.evaluate(()=>innerWidth));
    const lessons=(await (await p.context().request.get(url+'/api/learn')).json()).course.map((l:{id:string})=>l.id);
    assert.equal(new Set(lessons).size,15);
    const paths=new Map();
    for(const id of lessons){
      const box=await visit(p,id);
      if(!chrome){
        const input=box.locator('input[capture]');
        await input.waitFor();
        const samples=24000;
        const wav=Buffer.alloc(44+samples*2);
        wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
        wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
        wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
        wav.write('data',36);wav.writeUInt32LE(samples*2,40);
        for(let i=0;i<samples;i++)wav.writeInt16LE(Math.round(900*Math.sin(i*(0.1+paths.size/1000))),44+2*i);
        await input.setInputFiles({name:'memo.wav',mimeType:'audio/wav',buffer:wav});
      }else{
      const stop=box.getByRole('button',{name:/Stop recording/});
      await box.getByRole('button',{name:'Start recording',exact:true}).tap();
      try{await stop.waitFor({timeout:5000})}catch(e){log('mic',await box.locator('[role=alert]').allTextContents());throw e}
      await p.waitForTimeout(1450);
      await stop.tap();
      }
      const save=box.getByRole('button',{name:'Save recording',exact:true});
      await save.waitFor();
      await layout(box,id);
      const [res]=await Promise.all([p.waitForResponse((r:any)=>r.url()===url+'/api/speaking'&&r.request().method()==='POST'),save.tap()]);
      assert.equal(res.status(),200);
      const record=(await res.json()).recordings[0];
      assert.ok((!chrome||record.duration>=1) && record.size>500);
      const path=await box.locator('audio[src*="/api/speaking"]').first().getAttribute('src');
      assert.ok(path.includes(record.id)&&path.includes(id));
      paths.set(id,path);
      log('saved',id,record.mime,record.size);
    }
    const logout=async(page:any)=>{
      const api=page.context().request;
      assert.equal((await api.post(url+'/api/auth',{data:{action:'logout'},headers:{origin:url}})).status(),200);
      assert.equal((await api.get(url+paths.get(lessons[0]))).status(),401);
      await page.context().close();
    };
    await logout(p);
    const back=await open(false);
    for(const id of lessons){
      const box=await visit(back,id);
      const saved=box.locator('audio[src*="/api/speaking"]').first();
      assert.equal(await saved.getAttribute('src'),paths.get(id));
      await layout(box,id);
      await saved.evaluate((a:HTMLAudioElement)=>a.play());
      await back.waitForFunction(()=>{const a=document.querySelector<HTMLAudioElement>('audio[src*="/api/speaking"]');return a&&a.currentTime>0.6&&!a.error});
      log('played',id);
    }
    await logout(back);
    log('PASS 15/15');
   } finally {await browser.close()}
  }
  const runs=await Promise.allSettled([check('chromium'),(async()=>{
   await new Promise<void>((resolve,reject)=>{
     const input="import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';const pw=await import('/qa/node_modules/playwright-core/index.mjs'); const url="+JSON.stringify(url)+";("+check.toString()+")('webkit').catch(e=>{console.error(e);process.exitCode=1});";
     const child=spawn('docker',['run','--rm','-i','-v',dir+':/qa:ro','mcr.microsoft.com/playwright:v1.60.0-noble','node','--input-type=module'],{stdio:['pipe','inherit','inherit']});
     child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error('WebKit exited '+code)));
     child.stdin.end(input);
   });
  })()]);
  for(const r of runs)if(r.status==='rejected')console.log('MOBILE failed',String(r.reason).slice(0,650));
  assert.ok(runs.every(r=>r.status==='fulfilled'));
 }finally{rmSync(dir,{recursive:true,force:true})}
});