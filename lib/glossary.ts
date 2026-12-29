import reading from './reading-glossary.json' with {type:'json'};
import data from './glossary.json' with {type:'json'};
export type GlossaryEntry={term:string;meaning:string;ru:string;example:string;kk:string;set:'core'|'more'|'reading';reading?:boolean;storyTitle?:string;storyTask?:string;readingExample?:string};
export type LessonGlossary={lessonId:string;entries:GlossaryEntry[]};
export const glossaries:LessonGlossary[]=data.map(l=>({lessonId:l.lessonId,entries:l.entries.map(([term,meaning,ru,example,kk],i)=>({term,meaning,ru,example,kk,set:i<20?'core' as const:'more' as const}))}));
for(const item of reading){const lesson=glossaries.find(l=>l.lessonId===item.lessonId)!;const existing=lesson.entries.find(e=>e.term.toLowerCase()===item.term.toLowerCase());if(existing){Object.assign(existing,{reading:true,storyTitle:item.storyTitle,storyTask:item.storyTask,readingExample:item.example});}else lesson.entries.push({...item,set:'reading',reading:true,readingExample:item.example});}
export function findGlossary(lessonId:string){return glossaries.find(l=>l.lessonId===lessonId)?.entries??[];}
export function matchesGlossary(e:GlossaryEntry,query:string){const q=query.trim().toLocaleLowerCase();return !q||[e.term,e.meaning,e.ru,e.kk,e.example,e.readingExample??''].some(v=>v.toLocaleLowerCase().includes(q));}

export const glossaryStats={total:glossaries.reduce((n,l)=>n+l.entries.length,0),distinct:new Set(glossaries.flatMap(l=>l.entries.map(e=>e.term.toLowerCase()))).size};
