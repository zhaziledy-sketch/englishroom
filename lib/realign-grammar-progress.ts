import topics from './grammar-public.json' with {type:'json'};
import {freshLesson,type Progress} from './learning.ts';
export function realignGrammarProgress(progress:Progress):Progress{
 const destination=new Map(topics.flatMap(g=>[[g.id,g.lessonId],[g.extraPractice.id,g.lessonId]]));if(!Object.entries(progress.lessons).some(([source,p])=>p.grammarAttempts?.some(a=>destination.has(a.block)&&destination.get(a.block)!==source)))return progress;let changed=false;const next=structuredClone(progress);
 for(const [source,p] of Object.entries(next.lessons))for(const attempt of [...p.grammarAttempts??[]]){const target=destination.get(attempt.block);if(!target||target===source)continue;const dest=next.lessons[target]??=freshLesson();dest.grammarAttempts??=[];if(!dest.grammarAttempts.some(a=>a.id===attempt.id))dest.grammarAttempts.push(attempt);p.grammarAttempts=p.grammarAttempts!.filter(a=>a.id!==attempt.id);changed=true;}
 if(!changed)return progress;for(const p of Object.values(next.lessons))p.grammarAttempts?.sort((a,b)=>a.created-b.created);next.revision++;return next;
}
