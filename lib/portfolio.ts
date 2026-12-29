import type {LessonProgress} from './learning.ts';
export type WritingVersion={id:string;text:string;created:number};
export function saveBookDraft(p:LessonProgress,text:string,id:string,now=Date.now()){
 if(text.length>5000)throw new Error('Use at most 5000 characters.');if(!p.bookWritingVersions?.length&&p.bookWritingDraft?.trim()&&p.bookWritingDraft!==text)p.bookWritingVersions=[{id:'preserved-'+id,text:p.bookWritingDraft,created:now}];p.bookWritingDraft=text;p.bookWritingUpdated=now;if(!text.trim()||p.bookWritingVersions?.at(-1)?.text===text)return;
 const versions=[...(p.bookWritingVersions??[]),{id,text,created:now}];p.bookWritingVersions=versions.length>30?[versions[0],...versions.slice(-29)]:versions;
}
export function portfolioWriting(p?:LessonProgress){const versions=[...(p?.bookWritingVersions??[]),...(p?.bookWritingChecks??[]).map(c=>({id:c.id,text:c.text,created:c.created}))].sort((a,b)=>a.created-b.created);let previous:string|undefined;return versions.filter(v=>{if(previous===v.text)return false;previous=v.text;return true;});}
export function escapePortfolio(text:string){return text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));}
