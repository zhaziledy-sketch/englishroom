import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

const live=process.env.GITHUB_SHA==='a4563bae8733e82afd48adc031eb1cbb4a2d5e4b' && process.env.GITHUB_REPOSITORY==='zhaziledy-sketch/englishroom' &&
 process.env.GITHUB_REF==='refs/heads/chore/verify-speaking-aaada48' &&
 process.env.GITHUB_EVENT_NAME==='push' && process.env.GITHUB_RUN_ATTEMPT==='1';

test('Speaking in Chrome on the published course',{skip:!live,timeout:150000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'speaking-'));
 const url='https://englishroom-nine.vercel.app';
 const user='qa'+randomUUID().slice(0,10),password=randomUUID();
 let browser: {newContext():Promise<any>;close():Promise<void>} | undefined;
 try {
  execFileSync('npm',['install','--prefix',dir,'--ignore-scripts','--no-audit','--no-fund','playwright-core@1.56.1'],{timeout:45000});
  const {chromium}=await import(join(dir,'node_modules/playwright-core/index.mjs'));
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  async function open(register:boolean){
    const ctx=await browser!.newContext();
    const page=await ctx.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(url+'/login'+(register?'?mode=register':''),{waitUntil:'domcontentloaded'});
    await page.locator('form button:enabled').waitFor();
    if(register)await page.fill('input[name=name]','QA Speaking Test');
    await page.fill('input[name=username]',user);
    await page.fill('input[name=password]',password);
    await page.click('form button');
    await page.waitForURL(url+'/');
    console.log('Speaking QA session started', register?'new':'returning');
    await page.getByRole('button',{name:/Speaking challenge/i}).click();
    await page.locator('.speaking-recorder:visible').first().waitFor();
    return page;
  }
  const page=await open(true);
  const box=page.locator('.speaking-recorder:visible').first();
  await box.getByText('Start recording',{exact:true}).click();
  const stop=box.getByRole('button',{name:/Stop recording/});
  await stop.waitFor();
  await page.waitForTimeout(3200);
  await stop.click();
  const audio=box.locator('audio').first();
  await audio.waitFor();
  const [response]=await Promise.all([page.waitForResponse((r:any)=>r.url()===url+'/api/speaking'&&r.request().method()==='POST'),
    box.getByRole('button',{name:'Save recording',exact:true}).click()]);
  if(!response.ok())console.log('Speaking save error',response.status(),(await response.json()).error);
  assert.equal(response.status(),200);
  const record=(await response.json()).recordings[0];
  assert.ok(record.duration>=2 && record.size>500);
  console.log('Chrome microphone and upload passed',record.mime,record.size,record.duration);
  const link=box.locator('audio[src*="/api/speaking"]').first();
  await link.waitFor({state:'attached'});
  const path=await link.getAttribute('src');
  assert.ok(path);
  assert.ok(path.includes(record.id));
  const api=page.context().request;
  assert.equal((await api.post(url+'/api/auth',{data:{action:'logout'},headers:{origin:url}})).status(),200);
  assert.equal((await api.get(url+path)).status(),401);
  await page.context().close();
  const back=await open(false);
  const saved=back.locator('audio[src*="/api/speaking"]').first();
  await saved.waitFor({state:'attached'});
  assert.equal(await saved.getAttribute('src'),path);
  await saved.evaluate((a:HTMLAudioElement)=>a.play());
  await back.waitForFunction(()=>{const a=document.querySelector<HTMLAudioElement>('audio[src*="/api/speaking"]');return a&&a.currentTime>1&&!a.error});
  console.log('Fresh student session restored recording and played past 1 second.');
  await back.context().request.post(url+'/api/auth',{data:{action:'logout'},headers:{origin:url}});
 }finally{await browser?.close();rmSync(dir,{recursive:true,force:true})}
});