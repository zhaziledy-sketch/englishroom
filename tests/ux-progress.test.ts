import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course} from '../lib/course.ts';
import {activityCount,freshLesson,type LessonProgress} from '../lib/learning.ts';
import {lessonSummary} from '../lib/progress-summary.ts';
import {resumePoint} from '../lib/resume.ts';
import readings from '../lib/online-readings.json' with {type:'json'};
test('all lessons have three accessible reading activities in display order and no retired missions',()=>{
 for(const l of course){
  const {tasks}=lessonSummary(l);
  assert.deepEqual(tasks.filter(t=>t.stage===1).map(t=>t.key),readings.find(r=>r.lessonId===l.id)!.taskIds);
  assert.ok(tasks.every(t=>!t.key.endsWith('-mission-2')));
  assert.equal(tasks.length,new Set(tasks.map(t=>t.key)).size);
 }
});
test('drafts and recordings mark a lesson started without spending attempts and resume across devices',()=>{
 const p:LessonProgress={...freshLesson(),bookWritingDraft:'Hello',bookWritingUpdated:10};
 const state={lessons:{[course[6].id]:p},revision:1};
 assert.equal(activityCount(p),1);assert.equal(lessonSummary(course[6],p).checked,0);
 assert.equal(resumePoint(course,state).stage,6);
 const q:LessonProgress={...freshLesson(),speakingRecordings:[{created:15,duration:2,id:'sample',role:'solo',taskId:'conversation',mime:'audio/mp4',size:10}]};
 assert.equal(activityCount(q),1);
 Object.assign(state.lessons,{[course[2].id]:q});
 assert.equal(resumePoint(course,state).stage,5);
 assert.equal(resumePoint(course,state,{lesson:course[4].id,task:'listening',at:20}).stage,3);
 assert.equal(resumePoint(course,state,{lesson:'unknown',task:'grammar',at:25}).stage,5);
});
