import {insertWritingReview,updateWritingFeedback} from '@/lib/writing-review-store';
import {z} from 'zod';
import {identity} from '@/lib/learner-profile';
import {db,fail,isTeacherUser} from '@/lib/server';
import {course} from '@/lib/course';
export const dynamic='force-dynamic';
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function error(e:unknown){if(e instanceof z.ZodError)return reply({error:'Check your name, class code and text.'},400);const x=e as {status?:number;message?:string};if(!x.status)console.error('writing review failed',x.message);return reply({error:x.status?x.message:'Could not save. Your text is still in the editor. Please try again.'},x.status??500);}
const fields='id,lesson_id,student_name,text,prompt,attempt,created,feedback,reviewed';
export async function GET(req:Request){try{const u=await identity(),url=new URL(req.url),inbox=url.searchParams.get('inbox')==='1',all=url.searchParams.get('all')==='1';if(inbox&&!isTeacherUser(u))fail('Only the teacher can open the writing inbox.',403);
 const lesson=url.searchParams.get('lesson');if(!inbox&&!all&&!course.some(l=>l.id===lesson))fail('Choose a lesson.');
 const rows=await db().prepare(inbox?`SELECT ${fields} FROM writing_reviews WHERE teacher_id=? ORDER BY created DESC LIMIT 200`:all?`SELECT ${fields} FROM writing_reviews WHERE student_id=? ORDER BY created`:`SELECT ${fields} FROM writing_reviews WHERE student_id=? AND lesson_id=? ORDER BY attempt DESC`).bind(...(inbox||all?[u.userId]:[u.userId,lesson])).all();return reply({submissions:rows.results});
 }catch(e){return error(e);}}
const submission=z.object({action:z.literal('submit'),requestId:z.string().uuid(),lessonId:z.string().max(40),name:z.string().trim().min(1).max(80),code:z.string().trim().length(6).transform(s=>s.toUpperCase()),text:z.string().trim().min(1).max(5000)});
const review=z.object({action:z.literal('feedback'),id:z.string().uuid(),feedback:z.string().trim().min(1).max(5000)});
export async function POST(req:Request){try{const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)fail('This request source is not allowed.',403);const raw=await req.text();if(raw.length>40000)fail('The request is too large.',413);const b=z.discriminatedUnion('action',[submission,review]).parse(JSON.parse(raw)),u=await identity();
 if(b.action==='feedback'){if(!isTeacherUser(u))fail('Only the teacher can review writing.',403);const result=await db().prepare(updateWritingFeedback).bind(b.feedback,Date.now(),b.id,u.userId).run();if(!result.meta.changes)fail('Submission not found.',404);return reply({saved:true});}
 const lesson=course.find(l=>l.id===b.lessonId);if(!lesson)fail('Lesson not found.',404);
 const existing=await db().prepare('SELECT student_id FROM writing_reviews WHERE id=?').bind(b.requestId).first<{student_id:string}>();if(existing){if(existing.student_id!==u.userId)fail('Submission not found.',404);return reply({saved:true});}
 const room=await db().prepare("SELECT id,owner FROM sessions WHERE code=? AND lesson_id!='__course_v2'").bind(b.code).first<{id:string;owner:string}>();if(!room)fail('Class code not found. Ask your teacher for a code from Teach a lesson.');
 const saved=await db().prepare(insertWritingReview).bind(b.requestId,u.userId,room.owner,room.id,lesson.id,b.name,b.text,lesson.writing,Date.now(),u.userId,lesson.id).run();if(!saved.meta.changes)fail('All 5 submissions for this lesson have been sent. You can still edit and save your draft.');return reply({saved:true},201);
 }catch(e){return error(e);}}
