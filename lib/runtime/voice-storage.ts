import {getDatabase} from './database';
import type {PreparedStatement} from './database';

// Keep space for progress and other course data on the shared Starter plan.
const limit = 3_000_000_000;
const chunk = 192 * 1024;
let ready: Promise<unknown> | undefined;
export async function ensureStore(){
  const db = getDatabase();
  ready ??= db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS voice_usage (id INTEGER PRIMARY KEY, used INTEGER NOT NULL)'),
    db.prepare('INSERT OR IGNORE INTO voice_usage VALUES (1,0)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS voice_chunks (
      owner TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      lesson TEXT NOT NULL, recording TEXT NOT NULL, part INTEGER NOT NULL,
      audio BLOB NOT NULL, PRIMARY KEY(owner,lesson,recording,part)
    ) WITHOUT ROWID`),
    db.prepare(`CREATE TRIGGER IF NOT EXISTS voice_added AFTER INSERT ON voice_chunks BEGIN
      UPDATE voice_usage SET used=used+length(NEW.audio) WHERE id=1;
      SELECT CASE WHEN (SELECT used FROM voice_usage WHERE id=1) > ${limit}
        THEN RAISE(ABORT,'voice_limit') END;
    END`),
    db.prepare(`CREATE TRIGGER IF NOT EXISTS voice_removed AFTER DELETE ON voice_chunks BEGIN
      UPDATE voice_usage SET used=used-length(OLD.audio) WHERE id=1;
    END`)
  ]).catch(e=>{ready=undefined;throw e});
  await ready;
}

export async function saveVoice(update:PreparedStatement, owner:string, lesson:string, id:string, bytes:Uint8Array){
  await ensureStore();
  const db=getDatabase();
  // A failed optimistic profile update must not leave audio behind. Each
  // successful INSERT propagates changes()=1 to the next statement in this batch.
  const statements=[update];
  for(let start=0;start<bytes.length;start+=chunk){
    statements.push(db.prepare(`INSERT INTO voice_chunks(owner,lesson,recording,part,audio)
      SELECT ?,?,?,?,? WHERE changes()=1`).bind(owner,lesson,id,start/chunk,bytes.slice(start,start+chunk)));
  }
  try {
    return (await db.batch(statements))[0];
  } catch(e) {
    if(String(e).includes('voice_limit'))throw Object.assign(new Error('Audio storage is full. Download your recording to keep a copy.'),{status:507});
    throw e;
  }
}

export async function loadVoice(owner:string,lesson:string,id:string,size:number,range?:{offset:number;length:number}){
  const start=range?.offset??0, end=start+(range?.length??size);
  const out=new Uint8Array(end-start);
  const first=Math.floor(start/chunk), last=Math.floor((end-1)/chunk);
  // Bound the response size from libSQL even for a full 4 MiB download.
  for(let i=first;i<=last;i+=2){
    const {results}=await getDatabase().prepare(`SELECT part,audio FROM voice_chunks
      WHERE owner=? AND lesson=? AND recording=? AND part BETWEEN ? AND ? ORDER BY part`)
      .bind(owner,lesson,id,i,Math.min(i+1,last)).all<{part:number;audio:ArrayBuffer}>();
    if(results.length!==Math.min(2,last-i+1))return null;
    for(const row of results){
      const offset=row.part*chunk, data=new Uint8Array(row.audio);
      if(data.length!==Math.min(size-offset,chunk))return null;
      out.set(data.subarray(Math.max(0,start-offset),end-offset),Math.max(0,offset-start));
    }
  }
  return {body:out};
}
