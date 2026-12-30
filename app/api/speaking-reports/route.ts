import {z} from 'zod';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {db,hash,isTeacherUser} from '@/lib/server';
import {course} from '@/lib/course';
import {rateLimit} from '@/lib/runtime/auth-store';

export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const note=z.string().max(240);
const schema=z.object({
 owner:z.string().regex(/^[a-f0-9]{64}$/),run:z.string().uuid(),seq:z.number().int().positive().max(1e7),
 device:z.string().max(80),source:z.string().max(80),heard:z.enum(['','Да','Нет','Не во всех']),
 errors:z.array(note).max(40),
 rows:z.array(z.object({id:z.string().max(30),saved:z.boolean(),restored:z.boolean(),played:z.boolean(),issue:note}).strict()).length(course.length)
}).strict();
let ready:Promise<unknown>|undefined;
async function init(){
 const d=db();
 ready??=d.batch([
 d.prepare(`CREATE TABLE IF NOT EXISTS speaking_reports (
 student TEXT NOT NULL REFERENCES app_auth_users(id) ON DELETE CASCADE,
 run TEXT NOT NULL, seq INTEGER NOT NULL, updated INTEGER NOT NULL,
 issues INTEGER NOT NULL, device TEXT NOT NULL, payload TEXT NOT NULL,
 PRIMARY KEY(student,run))`),
 d.prepare('CREATE INDEX IF NOT EXISTS speaking_report_date ON speaking_reports(updated DESC)')
 ]).catch(e=>{ready=undefined;throw e});
 await ready;
}
export async function POST(req:Request){
 try{
  const user=await getChatGPTUser();
  if(!user)return reply({},401);
  if(req.headers.get('origin')!==new URL(req.url).origin)return reply({},403);
  if(Number(req.headers.get('content-length'))>48000)return reply({},413);
  const raw=await req.text();
  if(raw.length>24000)return reply({},413);
  const parsed=schema.safeParse(JSON.parse(raw));
  if(!parsed.success)return reply({},400);
  const {owner,run,seq,...data}=parsed.data;
  if(owner!==await hash('report:course-profile-'+await hash(user.userId)))return reply({},403);
  if(data.rows.some((r,i)=>r.id!==course[i].id||r.played&&!r.restored||r.restored&&!r.saved))return reply({},400);
  const issues=Number(data.errors.length>0||data.rows.some(r=>r.issue)||['Нет','Не во всех'].includes(data.heard));
  await rateLimit('voice-report:'+user.userId,180,600000);
  await init();
  await db().prepare(`INSERT INTO speaking_reports(student,run,seq,updated,issues,device,payload)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(student,run) DO UPDATE SET seq=excluded.seq,
    updated=excluded.updated,issues=excluded.issues,device=excluded.device,payload=excluded.payload
    WHERE excluded.seq>speaking_reports.seq`)
   .bind(user.userId,run,seq,Date.now(),issues,data.device,JSON.stringify(data)).run();
  return reply({ok:true});
 }catch(e){return reply({},e instanceof SyntaxError?400:(e as {status?:number}).status===429?429:500)}
}
export async function GET(req:Request){
 try{
  const user=await getChatGPTUser();
  if(!user||!isTeacherUser(user))return reply({},user?403:401);
  await init();
  const q=new URL(req.url).searchParams;
  const term=q.get('q')?.trim().slice(0,70)||'';
  const offset=Math.max(0,Math.min(10000000,parseInt(q.get('offset')||'0',10)||0));
  const filter=q.get('issues')==='1'?' AND r.issues=1':'';
  const from=` FROM speaking_reports r JOIN app_auth_users u ON u.id=r.student WHERE
  (instr(lower(u.name||' '||u.username||' '||r.device),lower(?))>0 OR ?='')${filter}`;
  const total=await db().prepare('SELECT count(*) AS n'+from).bind(term,term).first<number>('n');
  const {results}=await db().prepare('SELECT u.name,u.username,r.run,r.updated,r.payload'+from+
   ' ORDER BY r.updated DESC,r.run DESC LIMIT 20 OFFSET ?').bind(term,term,offset)
   .all<{name:string;username:string;run:string;updated:number;payload:string}>();
  return reply({total,reports:results.map(({payload,...row})=>({...row,...JSON.parse(payload)})),titles:Object.fromEntries(course.map(l=>[l.id,l.title]))});
 }catch{return reply({},500)}
}
