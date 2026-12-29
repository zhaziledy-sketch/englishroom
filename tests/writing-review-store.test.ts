import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {insertWritingReview,updateWritingFeedback} from '../lib/writing-review-store.ts';
function database(){const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0001_right_green_goblin.sql',import.meta.url),'utf8'));return db;}
function send(db:DatabaseSync,id:string,student='learner-a',lesson='course-01',teacher='teacher-a'){return db.prepare(insertWritingReview).run(id,student,teacher,'class-a',lesson,'Aida','My own text.','Write a message.',Date.now(),student,lesson);}
test('writing submission snapshots are durable, limited to five per learner and lesson',()=>{const db=database();for(let i=1;i<=5;i++)assert.equal(send(db,'s'+i).changes,1);assert.equal(send(db,'s6').changes,0);assert.deepEqual(db.prepare('SELECT attempt FROM writing_reviews ORDER BY attempt').all().map(r=>r.attempt),[1,2,3,4,5]);assert.equal(send(db,'other-lesson','learner-a','course-02').changes,1);assert.equal(send(db,'other-student','learner-b').changes,1);db.close();});
test('teacher feedback is scoped to the assigned teacher and preserves student text',()=>{const db=database();send(db,'work');assert.equal(db.prepare(updateWritingFeedback).run('Wrong teacher',1,'work','teacher-b').changes,0);assert.equal(db.prepare(updateWritingFeedback).run('Good greeting. Add your city.',2,'work','teacher-a').changes,1);const row=db.prepare('SELECT * FROM writing_reviews WHERE id=?').get('work')!;assert.equal(row.text,'My own text.');assert.equal(row.feedback,'Good greeting. Add your city.');assert.equal(row.reviewed,2);db.close();});
test('reusing a submission ID cannot create a second snapshot',()=>{const db=database();send(db,'same-id');assert.throws(()=>send(db,'same-id'));assert.equal(db.prepare('SELECT COUNT(*) AS n FROM writing_reviews').get()!.n,1);db.close();});
