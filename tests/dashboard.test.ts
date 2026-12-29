import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dashboardStats} from '../lib/dashboard.ts';
import {course} from '../lib/course.ts';
import {freshLesson,assess,type LessonProgress} from '../lib/learning.ts';
test('repeating a transfer task does not multiply XP or daily credit, and a new day extends the streak',()=>{
 const l=course[0],p:LessonProgress=freshLesson(),now=new Date(2026,10,12,10);
 const state={revision:0,lessons:{[l.id]:p}};
 const add=(n:number)=>p.attempts.push(assess(l,p,'transfer',l.transfer.questions.map(q=>q.answer),String(n),new Date(2026,10,n,9).getTime()));
 add(11);add(12);add(12);
 const a=dashboardStats(course,state,now);
 assert.equal(a.streak,2);assert.equal(a.today,1);assert.equal(a.xp,10);
 assert.equal(a.skills[4].total,0);assert.equal(a.badges.filter(b=>b.earned).length,1);
 assert.equal(dashboardStats(course,state,new Date(2026,10,14)).streak,0);
});
