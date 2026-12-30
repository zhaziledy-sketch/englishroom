import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// One release check, only on this branch's first push run.
const enabled = process.env.GITHUB_SHA === '7dde1b6887d5ae99aff803084a468a73256f8859' && process.env.GITHUB_REF === 'refs/heads/chore/verify-live-8beVGSNDL' &&
  process.env.GITHUB_EVENT_NAME === 'push' && process.env.GITHUB_RUN_ATTEMPT === '1' &&
  process.env.GITHUB_REPOSITORY === 'zhaziledy-sketch/englishroom';
test('production student round trip', {skip:!enabled}, async () => {
  const origin = 'https://englishroom-nine.vercel.app';
  const account = {username:'qa'+randomUUID().slice(0,8), password:randomUUID()};
  let cookie = '';
  type LearnResponse = {
    course: Array<{id:string;rq:unknown[]}>;
    progress:{revision:number;lessons:Record<string,{attempts:Array<{score:number;total:number}>;bookWritingDraft:string}>};
  };
  async function call(path:string, body?:object, expected=200) {
    const res = await fetch(origin+'/api/'+path, {
      method:body?'POST':'GET', redirect:'error', signal:AbortSignal.timeout(30000),
      headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)
    });
    assert.equal(res.status,expected,path);
    if (expected===401) return;
    cookie = res.headers.get('set-cookie')?.split(';')[0] || cookie;
    return await res.json();
  }
  const learn = async (body?:object) => (await call('learn',body)) as LearnResponse;
  await call('auth',{...account,action:'register',name:'QA Test Student'});
  try {
    const {course,progress}=await learn();
    assert.equal(course.length,15);
    const lessonId=course[0].id;
    const text='Hello! My name is Sam. I am a student.';
    const draft=await learn({action:'autosave-book',lessonId,text,base:'',revision:progress.revision});
    const answers=course[0].rq.map(()=>0);
    assert.ok(answers.length);
    const result=await learn({action:'attempt',lessonId,requestId:randomUUID(),block:'reading',answers,revision:draft.progress.revision});
    const attempt=result.progress.lessons[lessonId].attempts[0];
    assert.equal(attempt.total,answers.length);
    const old=cookie;
    await call('auth',{action:'logout'});
    cookie=old;
    await call('learn',undefined,401);
    cookie='';
    await call('auth',{...account,action:'login'});
    const restored=(await learn()).progress.lessons[lessonId];
    assert.deepEqual(restored.attempts[0],attempt);
    assert.equal(restored.bookWritingDraft,text);
    console.log('Verified 15 lessons, Writing and Reading after fresh login',attempt.score,attempt.total);
  } finally {
    if(cookie) await call('auth',{action:'logout'});
  }
});
