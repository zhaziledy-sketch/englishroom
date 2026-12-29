import {courseSummary,type ProgressLesson} from './progress-summary.ts';
import {activityCount,type Progress} from './learning.ts';

export function dashboardStats(course:ProgressLesson[],progress:Progress,now=new Date()){
 const report=courseSummary(course,progress);
 const days=new Map<string,Set<string>>();
 function track(id:string,created:number){
  if(!Number.isFinite(created)||created>now.getTime()+60000)return;
  const key=new Date(created).toDateString();
  if(!days.has(key))days.set(key,new Set());
  days.get(key)!.add(id);
 }
 const skills=['Reading','Grammar','Listening','Practice','Speaking','Writing','Transfer'].map(name=>({name,count:0,points:0,total:0}));
 let voices=0,writings=0;
 for(const s of report.lessons){
  const p=progress.lessons[s.lesson.id];
  for(const t of s.tasks){
   for(const a of t.attempts)track(t.key+'-'+s.lesson.id,a.created);
   if(!t.latest)continue;
   const skill=skills[t.stage-1];
   skill.count++;skill.points+=t.latest.score;skill.total+=t.latest.total;
  }
  for(const a of p?.speakingRecordings??[]){track('voice-'+s.lesson.id,a.created);voices++}
  for(const a of p?.bookWritingChecks??[])track('writing-'+s.lesson.id,a.created);
  const last=p?.bookWritingChecks?.at(-1);
  if(last){writings++;skills[5].points+=last.assessment.score;skills[5].total+=100;skills[5].count++}
  for(const a of p?.errorReviews??[])track('repair-'+a.key,a.created);
 }
 for(const a of [...progress.finalGrammarAttempts??[],...progress.checkpointAttempts??[]])track(a.block,a.created);
 const cursor=new Date(now);
 const today=days.get(cursor.toDateString())?.size??0;
 if(!today)cursor.setDate(cursor.getDate()-1);
 let streak=0;
 while(days.has(cursor.toDateString())){streak++;cursor.setDate(cursor.getDate()-1)}
 const badges=[
  {title:'First step',earned:report.checked>0},
  {title:'Listening explorer',earned:skills[2].count>=10},
  {title:'Confident speaker',earned:voices>=5},
  {title:'Creative writer',earned:writings>=5},
  {title:'Seven days',earned:streak>=7},
  {title:'Graduate',earned:!!progress.certificate}
 ];
 return {report,skills,voices,writings,badges,today,streak,xp:report.checked*10,
  started:course.filter(l=>activityCount(progress.lessons[l.id])>0).length};
}
