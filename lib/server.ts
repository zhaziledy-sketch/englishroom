import { initialLesson } from '@/lib/seed';
import { teacherIdentity } from './authorization';
import { course, classroomLesson } from './course';
import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '@/app/chatgpt-auth';
import { studentLesson, roles } from './lesson';
export function db(){if(!env.DB)throw new Error("The database is not connected yet.");return env.DB;}
export function fail(message:string,status=400):never {throw Object.assign(new Error(message),{status});}
export function isTeacherUser(u:{email:string;userId:string}){return teacherIdentity(u,import.meta.env.DEV);}
export async function owner(){const u=await getChatGPTUser();if(u){if(!isTeacherUser(u))fail("Your role does not have access to the teacher workspace.",403);return u.userId;}
 // Compile-time development branch, excluded from the production build.
 if(import.meta.env.DEV)return 'local-preview-teacher';
 return fail("Sign in with ChatGPT to open the teacher workspace.",401);
}
export async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,'0')).join('');}
export function token(){return Array.from(crypto.getRandomValues(new Uint8Array(24))).map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function ownedSession(id:string,uid:string){const s=await db().prepare('SELECT * FROM sessions WHERE id=? AND owner=?').bind(id,uid).first<any>();if(!s)fail("Session not found.",404);return s;}
export async function memberSession(t:string){if(!t||t.length>100)fail("Join using the session code.",401);const m=await db().prepare('SELECT * FROM members WHERE token_hash=?').bind(await hash(t)).first<any>();if(!m)fail("Your learner code was not found. Please join again.",401);const s=await db().prepare('SELECT * FROM sessions WHERE id=?').bind(m.session_id).first<any>();if(!s)fail("Session not found.",404);return {m,s};}
export async function teacherState(s:any){const result=await db().prepare('SELECT id,name,pair_id,role,help,joined FROM members WHERE session_id=? ORDER BY joined,id').bind(s.id).all();const answers=await db().prepare('SELECT sub.* FROM submissions sub JOIN members m ON m.id=sub.member_id WHERE m.session_id=? ORDER BY sub.created').bind(s.id).all();return {session:s,members:result.results,submissions:answers.results,lesson:JSON.parse(s.snapshot)};}
export async function learnerState(t:string){const {m,s}=await memberSession(t);const lesson=JSON.parse(s.snapshot);const a=await db().prepare('SELECT id,stage,answers,score,rubric,feedback FROM submissions WHERE member_id=?').bind(m.id).all();const peers=m.pair_id?(await db().prepare('SELECT name,role FROM members WHERE session_id=? AND pair_id=? ORDER BY role').bind(s.id,m.pair_id).all()).results:[];
 return {session:{id:s.id,code:s.code,stage:s.stage},member:{id:m.id,name:m.name,pairId:m.pair_id,role:m.role,help:!!m.help},peers,card:m.role&&s.stage>=4?(lesson.cards||roles)[m.role]:null,lesson:studentLesson(lesson,s.stage),draft:JSON.parse(m.draft),submissions:a.results};}
export async function getLesson(id:string,uid:string){if(id==='starter-01')return initialLesson;const builtIn=course.find(l=>l.id===id);if(builtIn)return classroomLesson(builtIn);const l=await db().prepare('SELECT * FROM lessons WHERE id=? AND owner=?').bind(id,uid).first<any>();if(!l)fail("Lesson not found.",404);return JSON.parse(l.content);}
