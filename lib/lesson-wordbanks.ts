import selections from './lesson-wordbanks.json' with {type:'json'};
import support from './wordbank-support.json' with {type:'json'};
import {findGlossary,glossaries} from './glossary.ts';
import {exactWordbankRecording} from './wordbank-audio.ts';
import type {WordlistEntry} from './course.ts';
export type WordbankItem={term:string;meaning:string;ru:string;kk:string;example:string;ipa?:string;file?:number;page?:number;audio?:string;audioTerm?:string};
export type WordbankGroup={title:string;kind:'focus'|'topic'|'phrases'|'reading';entries:WordbankItem[]};
const aliases:Record<string,string>={'a single room':'single room','a double room':'double room','the lift':'lift','To take away.':'To take away, please.','straight on':'go straight on','Changing rooms':'changing room','shelf (shelves)':'shelf','apples':'apple','bananas':'banana','carrots':'carrot'};
const additional:Record<string,{term:string;meaning:string;ru:string;kk:string;example:string}>=support;
const key=(s:string)=>(aliases[s]??s).toLowerCase().replace(/[’‘]/g,"'").trim();
export function lessonWordbank(lessonId:string,focus:WordlistEntry[]):WordbankGroup[]{
 const selection=selections.find(s=>s.lessonId===lessonId);if(!selection)throw new Error('Missing lesson word bank.');
 const own=findGlossary(lessonId),all=[...own,...glossaries.flatMap(l=>l.entries)],seen=new Set<string>();
 function resolve(term:string,source?:WordlistEntry):WordbankItem|null{
  const k=key(term);if(seen.has(k))return null;seen.add(k);
  const def=additional[lessonId+':'+term]??additional[term]??all.find(e=>key(e.term)===k);if(!def)throw new Error('Missing vocabulary support: '+lessonId+' / '+term);
  const recording=exactWordbankRecording(term);
  return {term,meaning:def.meaning,ru:def.ru,kk:def.kk,example:def.example,...(source?{ipa:source.ipa,file:source.file,page:source.page}:{}),...(recording?{audio:recording.file,audioTerm:recording.spoken}:{})};
 }
 const compact=(entries:(WordbankItem|null)[])=>entries.filter((x):x is WordbankItem=>x!==null);
 return [{title:'Focus words · use these in your writing',kind:'focus',entries:compact(focus.map(e=>resolve(e.term,e)))},...selection.groups.map((g,i)=>({title:g.title,kind:(i===0?'topic':'phrases') as 'topic'|'phrases',entries:compact(g.terms.map(t=>resolve(t)))})),{title:'Words from your reading',kind:'reading',entries:compact(own.filter(e=>e.reading).map(e=>resolve(e.term)))}].filter(g=>g.entries.length) as WordbankGroup[];
}
