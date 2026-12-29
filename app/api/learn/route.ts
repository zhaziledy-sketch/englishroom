import {assessClub} from '@/lib/club-missions';
import {checkErrorReview} from '@/lib/error-review';
import {saveBookDraft} from '@/lib/portfolio';
import {taskSummaries} from '@/lib/progress-summary';
import {saveBookWritingCheck} from '@/lib/writing-check';
import {identity,profile} from '@/lib/learner-profile';
import {submitAssessment,issueCertificate} from '@/lib/final-grammar';
import {FINAL_GRAMMAR_ID,FINAL_GRAMMAR_VERSION,assessmentById} from '@/lib/final-grammar-public';
import {assessGrammar} from '@/lib/grammar';
import {assessCafe} from '@/lib/cafe-story';
import {cafeStory} from '@/lib/cafe-story-public';
import {assertAttemptAvailable,activityAttempts,writingVersions} from '@/lib/attempt-policy';
import {z} from 'zod';
import {assessChallenge,COURSE_VERSION,helpKey,hasHelp} from '@/lib/challenges';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {course,publicCourseLesson} from '@/lib/course';
import {db,fail,hash,isTeacherUser} from '@/lib/server';
import {assess,freshLesson,type Progress} from '@/lib/learning';
export const dynamic='force-dynamic';
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});

function err(e:unknown){if(e instanceof z.ZodError)return reply({error:"Check the fields: your answer does not match the task format."},400);const x=e as {message?:string;status?:number};if(!x.status)console.error('learning request failed:',x.message);return reply({error:x.status?x.message:"Could not save. Your text is still on this device; please submit again."},x.status||500);}
export async function GET(req:Request){try{const u=await identity();const row=await profile(u.userId);const account=await db().prepare('SELECT name,created FROM student_accounts WHERE id=?').bind(u.userId).first<{name:string;created:number}>();return reply({course:course.map(publicCourseLesson),progress:JSON.parse(row.draft),user:{name:account?.name??u.displayName,teacher:isTeacherUser(u),registered:!!account||isTeacherUser(u)},learnerId:row.id});}catch(e){return err(e);}}
const payload=z.object({action:z.enum(['autosave-book','club-mission','error-review','portfolio','attempt','help','draft','writing','pair','observe','review','challenge','story','grammar','final-grammar','certificate','writing-check','writing-book-check','draft-book','pair-book']),lessonId:z.string(),base:z.string().max(5000).optional(),routeId:z.string().max(30).optional(),reviewKey:z.string().max(160).optional(),sourceId:z.string().max(80).optional(),highlights:z.array(z.string().max(100)).max(8).optional(),assessmentVersion:z.number().int().optional(),revision:z.number().int().min(0),requestId:z.string().uuid().optional(),challengeId:z.string().max(80).optional(),grammarId:z.string().max(80).optional(),responses:z.array(z.string().max(300)).max(8).optional(),rationale:z.string().max(1000).optional(),block:z.enum(['reading','listening','practice','retry','transfer','story-cafe-v2']).optional(),answers:z.array(z.number().int()).optional(),text:z.string().max(5000).optional(),criteria:z.array(z.number().int().min(0).max(2)).length(3).optional(),recalled:z.boolean().optional()});
export async function POST(req:Request){try{const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)fail("This request source is not allowed.",403);const raw=await req.text();if(raw.length>65000)fail("The request is too large.",413);const b=payload.parse(JSON.parse(raw));const u=await identity();
 if(b.action==='final-grammar'&&b.assessmentVersion!==FINAL_GRAMMAR_VERSION)fail('This test has been updated to match the textbook. Reload the page before submitting; no attempt has been used.',409);
 if(b.action==='final-grammar'||b.action==='certificate'){
  if(!assessmentById(b.lessonId)||!b.requestId||(b.action==='final-grammar'&&!b.answers)||(b.action==='certificate'&&!b.text))fail('Complete the final grammar test before submitting.');
  const row=await profile(u.userId);const state:Progress=JSON.parse(row.draft);let next:Progress;
  try{next=b.action==='certificate'?issueCertificate(state,b.revision,b.text!,b.requestId!):submitAssessment(state,b.revision,b.lessonId,b.answers!,b.requestId!);}catch(e){if((e as Error).message==='FINAL_REVISION_CONFLICT')return reply({error:'Your record changed in another tab. The latest version has loaded; check your answers and submit again.',progress:state},409);fail((e as Error).message);}
  if(next===state)return reply({progress:state});
  const changed=await db().prepare('UPDATE members SET draft=? WHERE id=? AND draft=?').bind(JSON.stringify(next),row.id,row.draft).run();
  if(!changed.meta.changes){const current=await db().prepare('SELECT draft FROM members WHERE id=?').bind(row.id).first<{draft:string}>();return reply({error:'Your record changed at the same time in another tab. Check your answers and submit again.',progress:current?JSON.parse(current.draft):state},409);}
  return reply({progress:next});
 }
 const l=course.find(x=>x.id===b.lessonId);if(!l)fail("Lesson not found.",404);const row=await profile(u.userId);const state:Progress=JSON.parse(row.draft);const p=state.lessons[l.id]??freshLesson();
 if(b.requestId&&(p.clubAttempts?.some(a=>a.id===b.requestId)||p.errorReviews?.some(a=>a.id===b.requestId)||p.bookWritingChecks?.some(a=>a.id===b.requestId)||p.writingChecks?.some(a=>a.id===b.requestId)||p.attempts.some(a=>a.id===b.requestId)||p.challengeAttempts?.some(a=>a.id===b.requestId)||p.revisions.some(r=>r.requestId===b.requestId)||p.storyAttempts?.some(a=>a.id===b.requestId)||p.grammarAttempts?.some(a=>a.id===b.requestId)))return reply({progress:state});
 if(b.revision!==state.revision)return reply({error:"Your record changed in another tab. The latest version has loaded; please try the action again.",progress:state},409);
 if(b.action==='autosave-book'){
  if(typeof b.text!=='string'||b.base!==(p.bookWritingDraft??''))return reply({error:'Your draft changed elsewhere. Compare the saved copies before continuing.',progress:state},409);
  if(b.text===b.base)return reply({progress:state});
  p.bookWritingDraft=b.text;p.bookWritingUpdated=Date.now();
 }
 else if(b.action==='club-mission'){if(!b.routeId||!b.responses||!b.requestId)fail('Complete the club conversation before saving.');try{const a=assessClub(l.id,p,b.routeId,b.responses,b.requestId);p.clubAttempts??=[];p.clubAttempts.push(a);}catch(e){fail((e as Error).message);}}
 else if(b.action==='error-review'){if(!b.reviewKey||!b.sourceId||!b.text||!b.requestId)fail('Complete the review question.');try{state.lessons[l.id]=p;checkErrorReview(course,state,l.id,b.reviewKey,b.sourceId,b.text,b.requestId);}catch(e){fail((e as Error).message);}}
 else if(b.action==='portfolio'){const allowed=taskSummaries(l,p).filter(t=>t.latest).map(t=>t.key);if(b.highlights?.some(k=>!allowed.includes(k)))fail('Choose saved work from this lesson.');if((b.text??'').length>2000)fail('Use at most 2000 characters for your reflection.');p.portfolio={reflection:b.text??'',highlights:[...new Set(b.highlights??[])]};}
 else if(b.action==='help'){const key=b.challengeId?'challenge:'+b.challengeId:b.block;if(!key)fail('Choose a task.');if(b.block===cafeStory.id&&l.id!==cafeStory.lessonId)fail('Story not found.',404);if(b.challengeId&&!l.challenges.some(c=>c.id===b.challengeId))fail('Activity not found.',404);if(!p.help.includes(helpKey(key)))p.help.push(helpKey(key));}
 else if(b.action==='grammar'){if(!b.grammarId||!b.answers||!b.requestId)fail('Choose a grammar point and complete every question.');try{const attempt=assessGrammar(l.id,p,b.grammarId,b.answers,b.requestId);p.grammarAttempts??=[];p.grammarAttempts.push(attempt);}catch(e){fail((e as Error).message);}}
 else if(b.action==='story'){if(l.id!==cafeStory.lessonId||!b.answers||!b.requestId)fail('Choose the café mission and complete every turn.');try{const attempt=assessCafe(p,b.answers,b.requestId);p.storyAttempts??=[];p.storyAttempts.push(attempt);}catch(e){fail((e as Error).message);}}
 else if(b.action==='challenge'){const c=l.challenges.find(c=>c.id===b.challengeId);if(!c||!b.responses||!b.requestId)fail('Choose and complete an activity.');p.challengeAttempts??=[];if(p.challengeAttempts.length>=150)fail('Activity history is full. Export your record.');try{assertAttemptAvailable(activityAttempts(p.challengeAttempts,c.id).length);p.challengeAttempts.push(assessChallenge(c,b.responses,b.rationale??'',b.requestId,hasHelp(p,'challenge:'+c.id)));}catch(e){fail((e as Error).message);}}
 else if(b.action==='attempt'){if(!b.block||!b.answers||!b.requestId)fail("Complete the task.");if(p.attempts.length>=150)fail("This lesson’s attempt history is full. Export your results.");try{p.attempts.push(assess(l,p,b.block,b.answers,b.requestId));}catch(e){fail((e as Error).message);}if(b.block==='transfer'&&p.reviewVersion!==COURSE_VERSION){p.reviewDue=Date.now()+86400000;p.reviewVersion=COURSE_VERSION;}}
 else if(b.action==='writing-check')fail('The writing task has been updated. Reload this lesson before checking. No attempt was used.',409);
 else if(b.action==='writing-book-check'){if(!b.text?.trim()||!b.requestId)fail('Write your text before checking.');try{saveBookWritingCheck(l,p,b.text,b.requestId);}catch(e){fail((e as Error).message);}}
 else if(b.action==='draft-book')saveBookDraft(p,b.text??'',b.requestId??crypto.randomUUID());
 else if(b.action==='pair-book')p.bookPairNotes=b.text??'';
 else if(b.action==='draft')p.draft=b.text??'';
 else if(b.action==='writing'){if(!b.text?.trim())fail("Write your text first.");if(writingVersions(p).length>=5)fail("All 5 writing versions have been saved. You can still edit or save your draft and discuss it with your teacher.");p.revisions.push({text:b.text,created:Date.now(),version:COURSE_VERSION,requestId:b.requestId});p.draft=b.text;}
 else if(b.action==='pair')p.pairNotes=b.text??'';
 else if(b.action==='observe'){if(!isTeacherUser(u))fail("Only the teacher can save a speaking observation.",403);if(!b.criteria)fail("Select the criteria.");p.observation={criteria:b.criteria,note:b.text??'',teacher:u.userId,created:Date.now(),version:COURSE_VERSION};}
 else if(b.action==='review'){if(!p.reviewDue||p.reviewVersion!==COURSE_VERSION||Date.now()<p.reviewDue)fail("This review is not due yet.");p.reviews??=[];p.reviews.push({created:Date.now(),recalled:!!b.recalled});const intervals=[1,3,7,14];p.reviewDue=Date.now()+86400000*(b.recalled?intervals[Math.min(p.reviews.length,3)]:1);}
 state.lessons[l.id]=p;state.revision++;const changed=await db().prepare('UPDATE members SET draft=? WHERE id=? AND draft=?').bind(JSON.stringify(state),row.id,row.draft).run();if(!changed.meta.changes)return reply({error:"Your record changed at the same time in another tab. Refresh and submit again."},409);return reply({progress:state});}catch(e){return err(e);}}
