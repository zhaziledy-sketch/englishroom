import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createClient} from '@libsql/client';
import {PortableDatabase} from '../lib/runtime/database.ts';
import {hashPassword,verifyPassword,teacherSetupAllowed,sessionToken,tokenHash} from '../lib/runtime/passwords.ts';
import {migrateDatabase} from '../scripts/migration-runner.mjs';
test('portable SQLite adapter applies migrations once and preserves transactional D1 behavior',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'er-db-')),client=createClient({url:'file:'+path.join(dir,'db.sqlite')}),db=new PortableDatabase(client);
 try{await migrateDatabase(client);await migrateDatabase(client);const ledger=await client.execute('SELECT name FROM app_schema_migrations');assert.equal(ledger.rows.length,5);
 await db.batch([db.prepare('INSERT INTO sessions(id,owner,code,lesson_id,snapshot,stage,created) VALUES(?,?,?,?,?,?,?)').bind('s','owner','code','lesson','{}',0,1),db.prepare('INSERT INTO members(id,session_id,name,token_hash,draft,joined) VALUES(?,?,?,?,?,?)').bind('m','s','A','hash','{"revision":0}',1)]);
 const row=await db.prepare('SELECT name,draft FROM members WHERE id=?').bind('m').first<{name:string;draft:string}>();assert.equal(row?.name,'A');assert.equal((await db.prepare('UPDATE members SET draft=? WHERE id=? AND draft=?').bind('{"revision":1}','m',row!.draft).run()).meta.changes,1);assert.equal((await db.prepare('UPDATE members SET draft=? WHERE id=? AND draft=?').bind('{}','m',row!.draft).run()).meta.changes,0);
 await assert.rejects(db.batch([db.prepare('INSERT INTO student_accounts(id,name,created,updated) VALUES(?,?,?,?)').bind('student','One',1,1),db.prepare('INSERT INTO student_accounts(id,name,created,updated) VALUES(?,?,?,?)').bind('student','Two',1,1)]));assert.equal(await db.prepare('SELECT id FROM student_accounts WHERE id=?').bind('student').first(),null);
 assert.equal((await db.prepare('SELECT id FROM members').all()).results.length,1);
 }finally{client.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('password hashes are salted and teacher setup requires a strong private code',async()=>{const a=await hashPassword('a secure test password'),b=await hashPassword('a secure test password');assert.notEqual(a,b);assert.ok(await verifyPassword('a secure test password',a));assert.equal(await verifyPassword('wrong password',a),false);assert.equal(await verifyPassword('anything','malformed'),false);assert.equal(teacherSetupAllowed('teacher','short',{code:'short'}),false);const code='private-code-for-unit-test-only';assert.equal(teacherSetupAllowed('teacher',code,{code}),true);assert.equal(teacherSetupAllowed('student',code,{code}),false);assert.equal(teacherSetupAllowed('teacher','wrong',{code}),false);const token=sessionToken();assert.match(token,/^[a-f0-9]{64}$/);assert.notEqual(tokenHash(token),token);});
test('new sign-in ignores client-supplied platform identity headers',()=>{const source=fs.readFileSync(new URL('../app/chatgpt-auth.ts',import.meta.url),'utf8');assert.ok(source.includes('cookies()'));assert.ok(!source.includes('oai-authenticated'));});

test('accounts keep roles and sessions isolated, reject incorrect credentials and expire sessions',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'er-auth-'));process.env.TURSO_DATABASE_URL='file:'+path.join(dir,'auth.sqlite');process.env.TEACHER_SETUP_CODE='test-only-private-teacher-setup-code';
 const {getDatabase}=await import('../lib/runtime/database.ts');const {registerAccount,loginAccount,readSession,endSession,rateLimit}=await import('../lib/runtime/auth-store.ts');const db=getDatabase();
 try{await migrateDatabase(db.client);
 await assert.rejects(registerAccount({username:'teacher',name:'Teacher',password:'test-password-123',setupCode:''}),{status:403});
 const student=await registerAccount({username:'student',name:'Student',password:'test-password-123',setupCode:process.env.TEACHER_SETUP_CODE});
 const teacher=await registerAccount({username:'teacher',name:'Teacher',password:'teacher-password-123',setupCode:process.env.TEACHER_SETUP_CODE});
 const a=await readSession(student),b=await readSession(teacher);assert.equal(a?.role,'student');assert.equal(b?.role,'teacher');assert.notEqual(a?.userId,b?.userId);
 await assert.rejects(loginAccount('student','incorrect-password'),{status:401});await assert.rejects(loginAccount('unknown','incorrect-password'),{status:401});
 const fresh=await loginAccount('student','test-password-123');assert.equal((await readSession(fresh))?.userId,a?.userId);await endSession(fresh);assert.equal(await readSession(fresh),null);
 await db.prepare('UPDATE app_auth_sessions SET expires=0 WHERE token_hash=?').bind(tokenHash(student)).run();assert.equal(await readSession(student),null);assert.equal((await readSession(teacher))?.role,'teacher');
 await rateLimit('test',1,10000);await assert.rejects(rateLimit('test',1,10000),{status:429});assert.equal(await readSession('forged'),null);
 }finally{db.client.close();delete process.env.TURSO_DATABASE_URL;delete process.env.TEACHER_SETUP_CODE;fs.rmSync(dir,{recursive:true,force:true});}
});
