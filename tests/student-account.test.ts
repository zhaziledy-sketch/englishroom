import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {saveStudentAccount} from '../lib/account-store.ts';
test('one student profile per identity survives updates without affecting another account',()=>{const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0002_tricky_zodiak.sql',import.meta.url),'utf8'));const save=db.prepare(saveStudentAccount);save.run('student-a','Aida',1,1);save.run('student-b','Dana',2,2);save.run('student-a','Aida Green',3,3);const rows=db.prepare('SELECT * FROM student_accounts ORDER BY id').all();assert.equal(rows.length,2);assert.equal(rows[0].name,'Aida Green');assert.equal(rows[0].created,1);assert.equal(rows[0].updated,3);assert.equal(rows[1].name,'Dana');assert.equal(Object.keys(rows[0]).includes('role'),false);db.close();});
