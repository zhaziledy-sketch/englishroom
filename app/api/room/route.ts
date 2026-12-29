import { initialLesson } from '@/lib/seed';
import { course, classroomLesson } from '@/lib/course';
import { z } from 'zod';
import { lessonSchema, gradeAnswers } from '@/lib/lesson';
import { db, owner, fail, token, hash, ownedSession, memberSession, teacherState, learnerState, getLesson } from '@/lib/server';
export const dynamic='force-dynamic';
function result(v:unknown,status=200){return Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
function error(e:unknown){const x=e as any;if(x instanceof SyntaxError)return result({error:"Could not read the request."},400);if(x instanceof z.ZodError)return result({error:"Check the lesson fields and answer keys."},400);console.error('room:',x.message);return result({error:x.status?x.message:"Could not complete the request. Please try again."},x.status||500);}
export async function GET(req:Request){try{const u=new URL(req.url);if(u.searchParams.get('action')==='student'){return result(await learnerState(req.headers.get('x-student-token')||''));}const uid=await owner();if(u.searchParams.get('session'))return result(await teacherState(await ownedSession(u.searchParams.get('session')!,uid)));const lessons=await db().prepare('SELECT content FROM lessons WHERE owner=? ORDER BY updated DESC').bind(uid).all<any>();const sessions=await db().prepare('SELECT s.id,s.code,s.stage,s.created,s.lesson_id,(SELECT COUNT(*) FROM members m WHERE m.session_id=s.id) AS member_count,s.snapshot FROM sessions s WHERE owner=? AND lesson_id<>? ORDER BY created DESC LIMIT 30').bind(uid,'__course_v2').all<any>();return result({lessons:[...lessons.results.map((l:any)=>JSON.parse(l.content)),initialLesson,...course.map(classroomLesson)],sessions:sessions.results.map((s:any)=>({...s,title:JSON.parse(s.snapshot).title,snapshot:undefined})),preview:process.env.NODE_ENV==='development'});}catch(e){return error(e);}}
export async function POST(req:Request){try{
 const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)fail("This request source is not allowed.",403);
 if(Number(req.headers.get('content-length')||0)>50000)fail("The request is too large.",413);
 const raw=await req.text();if(raw.length>50000)fail("The request is too large.",413);const b=JSON.parse(raw);const action=String(b.action||'');
 if(action==='join'){
 const {code,name}=z.object({code:z.string().trim().regex(/^[A-Z2-9]{6}$/),name:z.string().trim().min(1).max(40)}).parse(b);const s=await db().prepare('SELECT * FROM sessions WHERE code=? AND stage<6').bind(code).first<any>();if(!s)fail("No open session was found with this code.",404);
 const count=await db().prepare('SELECT COUNT(*) AS n FROM members WHERE session_id=?').bind(s.id).first<any>();if(count.n>=80)fail("This session already has 80 learners.");const t=token();const id=crypto.randomUUID();await db().prepare('INSERT INTO members(id,session_id,name,token_hash,joined) VALUES(?,?,?,?,?)').bind(id,s.id,name,await hash(t),Date.now()).run();return result({token:t,...await learnerState(t)});
 }
 if(['draft','submit','help'].includes(action)){
 const t=req.headers.get('x-student-token')||'';const {m,s}=await memberSession(t);
 if(action==='help'){await db().prepare('UPDATE members SET help=? WHERE id=?').bind(b.help?1:0,m.id).run();return result({ok:true});}
 const stage=z.number().int().min(1).max(5).parse(b.stage);if(stage!==s.stage)fail("Your teacher has changed the stage. Your draft is still on this device.",409);if(![1,3,4,5].includes(stage))fail("There is no submission at this stage.");
 const answers=z.array(z.string().max(5000)).max(6).parse(b.answers);if(stage!==5&&answers.length!==3)fail("Enter three answers.");if(stage===5&&answers.length!==1)fail("Add one text.");
 if(action==='draft'){const d=JSON.parse(m.draft);d[stage]=answers;await db().prepare('UPDATE members SET draft=? WHERE id=?').bind(JSON.stringify(d),m.id).run();return result({ok:true});}
 if(answers.some((a:string)=>!a.trim()))fail("Complete every field before submitting.");if(stage===4&&!m.role)fail("Wait for your teacher to create pairs.");const l=JSON.parse(s.snapshot);const score=stage===1?gradeAnswers(l.readingQuestions,answers):stage===3?gradeAnswers(l.listeningQuestions,answers):null;
 await db().prepare('INSERT INTO submissions(id,member_id,stage,answers,score,created) VALUES(?,?,?,?,?,?) ON CONFLICT(member_id,stage) DO NOTHING').bind(crypto.randomUUID(),m.id,stage,JSON.stringify(answers),score,Date.now()).run();return result(await learnerState(t));
 }
 const uid=await owner();
 if(action==='saveLesson'){
 const l=lessonSchema.parse(b.lesson);const id=b.asCopy?crypto.randomUUID():l.id;
 if(id==='starter-01'||id.startsWith('course-'))fail("Save this built-in lesson as your own copy.");
 if(b.asCopy){l.id=id;l.revision=1;await db().prepare('INSERT INTO lessons(id,owner,content,revision,updated) VALUES(?,?,?,?,?)').bind(id,uid,JSON.stringify(l),1,Date.now()).run();}
 else{l.revision+=1;const r=await db().prepare('UPDATE lessons SET content=?,revision=?,updated=? WHERE id=? AND owner=? AND revision=?').bind(JSON.stringify(l),l.revision,Date.now(),id,uid,l.revision-1).run();if(!r.meta.changes)fail("The lesson changed in another tab. Open the latest version.",409);}
 return result({lesson:l});
 }
 if(action==='start'){
 const l=await getLesson(String(b.lessonId),uid);const id=crypto.randomUUID();const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const code=Array.from(crypto.getRandomValues(new Uint8Array(6))).map(x=>alphabet[x%alphabet.length]).join('');await db().prepare('INSERT INTO sessions(id,owner,code,lesson_id,snapshot,created) VALUES(?,?,?,?,?,?)').bind(id,uid,code,l.id,JSON.stringify(l),Date.now()).run();return result(await teacherState(await ownedSession(id,uid)));
 }
 const s=await ownedSession(String(b.sessionId||''),uid);
 if(action==='stage'){const stage=z.number().int().min(0).max(6).parse(b.stage);await db().prepare('UPDATE sessions SET stage=? WHERE id=? AND owner=?').bind(stage,s.id,uid).run();}
 else if(action==='pair'){
 const ms=(await db().prepare('SELECT id FROM members WHERE session_id=? ORDER BY joined,id').bind(s.id).all<any>()).results;if(ms.length<2)fail("At least two learners are needed.");
 const sent=await db().prepare('SELECT COUNT(*) AS n FROM submissions sub JOIN members m ON m.id=sub.member_id WHERE m.session_id=? AND sub.stage=4').bind(s.id).first<any>();if(sent.n>0)fail("Pair-work answers have already been submitted. Create new pairs in the next session to preserve the task information.");
 const queries=[];for(let i=0;i<ms.length;){const size=ms.length-i===3?3:2;const pair=crypto.randomUUID();for(let j=0;j<size;j++)queries.push(db().prepare('UPDATE members SET pair_id=?,role=? WHERE id=?').bind(pair,['A','B','C'][j],ms[i+j].id));i+=size;}await db().batch(queries);
 }
 else if(action==='evaluate'){
 const rubric=z.array(z.number().int().min(0).max(2)).length(4).parse(b.rubric);const feedback=z.string().max(1000).parse(b.feedback||'');const sub=await db().prepare('SELECT sub.id FROM submissions sub JOIN members m ON m.id=sub.member_id WHERE sub.id=? AND m.session_id=? AND sub.stage IN (4,5)').bind(String(b.submissionId),s.id).first();if(!sub)fail("Submission not found.",404);await db().prepare('UPDATE submissions SET score=?,rubric=?,feedback=? WHERE id=?').bind(rubric.reduce((a,v)=>a+v,0),JSON.stringify(rubric),feedback,b.submissionId).run();
 }
 else if(action==='resolveHelp'){await db().prepare('UPDATE members SET help=0 WHERE id=? AND session_id=?').bind(String(b.memberId),s.id).run();}
 else fail("Unknown action.");
 return result(await teacherState(await ownedSession(s.id,uid)));
 }catch(e){return error(e);}}
