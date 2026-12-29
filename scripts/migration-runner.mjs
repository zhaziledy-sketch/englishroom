import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const defaultDirectory=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../drizzle');
export async function migrateDatabase(client,directory=defaultDirectory){
 await client.execute('CREATE TABLE IF NOT EXISTS app_schema_migrations (name text PRIMARY KEY NOT NULL, digest text NOT NULL, applied integer NOT NULL)');
 const applied=await client.execute('SELECT name,digest FROM app_schema_migrations'),known=new Map(applied.rows.map(r=>[r.name,r.digest]));
 for(const name of fs.readdirSync(directory).filter(n=>/^\d+_.*\.sql$/.test(n)).sort()){
  const source=fs.readFileSync(path.join(directory,name),'utf8'),digest=crypto.createHash('sha256').update(source).digest('hex');
  if(known.has(name)){if(known.get(name)!==digest)throw Error('An applied database migration was modified: '+name);continue;}
  const statements=source.replace(/^\s*--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean);
  await client.batch([...statements.map(sql=>({sql,args:[]})),{sql:'INSERT INTO app_schema_migrations(name,digest,applied) VALUES(?,?,?)',args:[name,digest,Date.now()]}],'write');
 }
}
