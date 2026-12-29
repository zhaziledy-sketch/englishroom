import {test} from 'node:test';
import assert from 'node:assert/strict';
import {course} from '../lib/course.ts';
import {clubMissions,clubAttempts,CLUB_VERSION} from '../lib/club-public.ts';
import keys from '../lib/club-mission-keys.json' with {type:'json'};
import {assessClub} from '../lib/club-missions.ts';
import {freshLesson,assess,type Progress} from '../lib/learning.ts';
import {checkErrorReview,reviewCards} from '../lib/error-review.ts';
import {saveBookDraft,portfolioWriting,escapePortfolio} from '../lib/portfolio.ts';
import {lessonSummary,mistakesForLesson,taskStage} from '../lib/progress-summary.ts';
import {recordingTask} from '../lib/speaking-recordings.ts';
import {submitAssessment} from '../lib/final-grammar.ts';
import {FINAL_GRAMMAR_ID} from '../lib/final-grammar-public.ts';
const now=1900000000000;
const right=(missionId:string,routeId:string)=>keys.find(k=>k.missionId===missionId&&k.routeId===routeId)!.answers.map(a=>a.answer);
function state():Progress{return {revision:0,lessons:{[course[0].id]:freshLesson()}};}
test('15 connected chapters provide 30 valid dialogue routes and complementary speaking roles',()=>{
 assert.equal(clubMissions.length,15);assert.equal(keys.length,30);
 for(const [i,m] of clubMissions.entries()){assert.equal(m.lessonId,course[i].id);assert.equal(m.routes.length,2);assert.notEqual(m.routes[0].label,m.routes[1].label);assert.notEqual(m.pair.A,m.pair.B);assert.ok(m.pair.outcome.length>25);assert.equal(taskStage(course[i],m.id),7);assert.ok(recordingTask(course[i],'club-conversation-v1'));if(i<14)assert.equal(m.next,clubMissions[i+1].title);
 for(const r of m.routes){const a=assessClub(m.lessonId,freshLesson(),r.id,right(m.id,r.id),'a',now);assert.equal(a.score,3);assert.equal(a.assisted,true);for(const [j,t] of r.turns.entries()){assert.equal(new Set(t.options.map(o=>o.text)).size,3);assert.equal(a.feedback[j].expected,t.options.find(o=>o.id===right(m.id,r.id)[j])!.text);assert.ok(t.options.every(o=>o.tip.length>15));}}}
});
test('five mission attempts are shared across both routes and never consume lesson quiz budgets',()=>{
 const p=freshLesson(),m=clubMissions[0];assert.throws(()=>assessClub(m.lessonId,p,'unknown',[],'bad'),/available/);assert.throws(()=>assessClub(m.lessonId,p,m.routes[0].id,['o0'],'bad'),/every/);p.clubAttempts=[];
 for(let i=0;i<5;i++){const r=m.routes[i%2];p.clubAttempts.push(assessClub(m.lessonId,p,r.id,right(m.id,r.id),'a'+i,now));}assert.equal(clubAttempts(p).length,5);assert.throws(()=>assessClub(m.lessonId,p,m.routes[0].id,right(m.id,m.routes[0].id),'six'),/All 5/);assert.equal(p.attempts.length,0);assert.doesNotThrow(()=>assess(course[0],p,'reading',course[0].rq.map(q=>q.answer),'quiz'));p.clubAttempts[0].version=CLUB_VERSION-1;assert.equal(clubAttempts(p).length,4);
});
test('mission feedback joins the mistake dashboard without treating another route as a correction',()=>{const m=clubMissions[0],r=m.routes[0],p=freshLesson(),wrong=right(m.id,r.id).map(x=>x==='o0'?'o1':'o0');p.clubAttempts=[assessClub(m.lessonId,p,r.id,wrong,'first',now)];const errors=mistakesForLesson(course[0],p);assert.equal(errors.length,3);assert.equal(errors[0].given,r.turns[0].options.find(o=>o.id===wrong[0])!.text);assert.equal(lessonSummary(course[0],p).checked,1);p.clubAttempts.push(assessClub(m.lessonId,p,m.routes[1].id,right(m.id,m.routes[1].id),'other',now+1));assert.equal(lessonSummary(course[0],p).corrected,0);});
test('retrieval practice schedules 1/3/7/14 days, is idempotent and rejects premature or stale submissions',()=>{
 const s=state(),l=course[0],p=s.lessons[l.id];p.attempts=[assess(l,p,'reading',l.rq.map(q=>(q.answer+1)%q.options.length),'source',now)];let c=reviewCards(course,s)[0],t=now;
 for(const [i,days] of [1,3,7,14,14].entries()){c=reviewCards(course,s).find(x=>x.key===c.key&&x.lessonId===c.lessonId)!;const a=checkErrorReview(course,s,l.id,c.key,c.sourceId,c.expected,'r'+i,t);assert.equal(a.correct,true);assert.equal(a.nextDue,t+days*86400000);assert.throws(()=>checkErrorReview(course,s,l.id,c.key,c.sourceId,c.expected,'early'+i,t+1),/scheduled/);t=a.nextDue;}assert.equal(p.attempts.length,1);assert.equal(checkErrorReview(course,s,l.id,c.key,c.sourceId,c.expected,'r0',t).id,'r0');assert.equal(p.errorReviews!.length,5);p.attempts.push(assess(l,p,'reading',l.rq.map(q=>q.answer),'fixed',t));assert.equal(reviewCards(course,s).length,0);assert.throws(()=>checkErrorReview(course,s,l.id,c.key,c.sourceId,c.expected,'stale',t),/changed/);
});
test('a mistaken retrieval returns in ten minutes and validates offered choices',()=>{const s=state(),l=course[0],p=s.lessons[l.id];p.attempts=[assess(l,p,'practice',l.practice.map(q=>(q.answer+1)%q.options.length),'source',now)];const c=reviewCards(course,s)[0],a=checkErrorReview(course,s,l.id,c.key,c.sourceId,c.options.find(o=>o!==c.expected)!,'wrong',now);assert.equal(a.correct,false);assert.equal(a.nextDue,now+600000);assert.equal(a.streak,0);assert.throws(()=>checkErrorReview(course,s,l.id,c.key,c.sourceId,'invented','invalid',a.nextDue),/Answer/);});
test('final-test mistakes can be reviewed independently of the test and lesson attempt budgets',()=>{let s:Progress={revision:0,lessons:{}};s=submitAssessment(s,0,FINAL_GRAMMAR_ID,Array(60).fill(0),'test',now);const c=reviewCards(course,s).find(c=>c.taskKey===FINAL_GRAMMAR_ID)!;assert.ok(c);s.lessons[c.lessonId]=freshLesson();const a=checkErrorReview(course,s,c.lessonId,c.key,c.sourceId,c.expected,'retrieve',now);assert.equal(a.correct,true);assert.equal(s.finalGrammarAttempts!.length,1);assert.equal(s.lessons[c.lessonId].attempts.length,0);});
test('writing portfolio retains the first draft, latest revisions and reverted text safely',()=>{const p=freshLesson();saveBookDraft(p,'First text.','v0',now);saveBookDraft(p,'First text.','duplicate',now+1);assert.equal(p.bookWritingVersions!.length,1);for(let i=1;i<=35;i++)saveBookDraft(p,'Revision '+i+'.','v'+i,now+i);assert.equal(p.bookWritingVersions!.length,30);assert.equal(p.bookWritingVersions![0].text,'First text.');saveBookDraft(p,'First text.','reverted',now+40);assert.equal(portfolioWriting(p).at(-1)!.id,'reverted');assert.equal(escapePortfolio('<script>"A&B"</script>'),'&lt;script&gt;&quot;A&amp;B&quot;&lt;/script&gt;');});
