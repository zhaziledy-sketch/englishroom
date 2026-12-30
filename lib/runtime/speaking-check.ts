import {cookies} from 'next/headers';
import {AUTH_COOKIE} from '@/app/chatgpt-auth';
import {db,fail,hash} from '@/lib/server';
import {course} from '@/lib/course';
import {ensureStore,saveVoice} from './voice-storage';

let ready:Promise<unknown>|undefined;
const day=86400000;
async function table(){
  await ensureStore();
  const sql=db();
  ready??=sql.batch([
    sql.prepare(`CREATE TABLE IF NOT EXISTS speaking_checks (
      owner TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      lesson TEXT NOT NULL, clip TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL,
      created INTEGER NOT NULL, session_mark TEXT NOT NULL, PRIMARY KEY(owner,lesson)
    )`),
    sql.prepare('CREATE INDEX IF NOT EXISTS check_age ON speaking_checks(created)'),
    ...['DELETE','UPDATE'].map(event=>sql.prepare(`CREATE TRIGGER IF NOT EXISTS clear_check_${event}
      AFTER ${event} ON speaking_checks BEGIN
      DELETE FROM voice_chunks WHERE owner=OLD.owner AND lesson=OLD.lesson AND recording='test-'||OLD.clip;
    END`))
  ]).catch(e=>{ready=undefined;throw e});
  await ready;
}
async function mark(){return hash('speaking-check:'+((await cookies()).get(AUTH_COOKIE)?.value??''))}
type Check={lesson:string;clip:string;mime:string;size:number;created:number;session_mark:string};
export async function checkList(owner:string){
  await table();
  await db().prepare('DELETE FROM speaking_checks WHERE created<=?').bind(Date.now()-day).run();
  const {results}=await db().prepare('SELECT * FROM speaking_checks WHERE owner=?').bind(owner).all<Check>();
  const session=await mark();
  return {owner:await hash('report:'+owner),lessons:course.map(({id,title,n})=>({id,title,n})),clips:results.map(({session_mark,...c})=>({...c,reentered:session_mark!==session}))};
}
export async function checkClip(owner:string,lesson:string,id:string){
  await table();
  const row=await db().prepare('SELECT mime,size FROM speaking_checks WHERE owner=? AND lesson=? AND clip=? AND created>?')
    .bind(owner,lesson,id,Date.now()-day).first<{mime:string;size:number}>();
  return row?{...row,id:'test-'+id,storage:'course' as const}:undefined;
}
export async function writeCheck(owner:string,lesson:string,id:string,mime:string,bytes:Uint8Array){
  if(bytes.length>192*1024)fail('Test audio too large',413);
  await table();
  const statement=db().prepare(`INSERT INTO speaking_checks(owner,lesson,clip,mime,size,created,session_mark) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(owner,lesson) DO UPDATE SET clip=excluded.clip,mime=excluded.mime,size=excluded.size,
    created=excluded.created,session_mark=excluded.session_mark`).bind(owner,lesson,id,mime,bytes.length,Date.now(),await mark());
  await saveVoice(statement,owner,lesson,'test-'+id,bytes);
}
export async function deleteChecks(owner:string){
  await table();
  await db().prepare('DELETE FROM speaking_checks WHERE owner=?').bind(owner).run();
}
