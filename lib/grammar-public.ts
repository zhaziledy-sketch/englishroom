import data from './grammar-public.json' with {type:'json'};
import type {LessonProgress} from './learning.ts';
export const GRAMMAR_VERSION=1;
export type GrammarQuestion={prompt:string;options:string[];section?:string};
export type GrammarTopic={id:string;code:string;lessonId:string;title:string;source:{file:string;pdfPage:number};use:string;rules:string[];forms:{label:string;pattern:string;example:string}[];mistake:{wrong:string;correct:string;explanation:string};activate:string;deeper:{heading:string;text:string;example:string}[];writing:string;questions:GrammarQuestion[];extraPractice:{id:string;title:string;questions:GrammarQuestion[]}};
export type GrammarTask={id:string;topicId:string;title:string;questions:GrammarQuestion[]};
export const grammarTopics:GrammarTopic[]=data;
export function grammarForLesson(lessonId:string){return grammarTopics.filter(t=>t.lessonId===lessonId);}
export function grammarById(id:string){return grammarTopics.find(t=>t.id===id);}
export function grammarTasksForLesson(lessonId:string):GrammarTask[]{return grammarForLesson(lessonId).flatMap(g=>[{id:g.id,topicId:g.id,title:g.code+' · '+g.title+' · Quick check',questions:g.questions},{id:g.extraPractice.id,topicId:g.id,title:g.code+' · '+g.title+' · More practice',questions:g.extraPractice.questions}]);}
export function grammarTaskById(id:string){const g=grammarTopics.find(t=>t.id===id||t.extraPractice.id===id);return g?grammarTasksForLesson(g.lessonId).find(t=>t.id===id):undefined;}
export function grammarAttemptsFor(p:LessonProgress|undefined,topicId:string){return p?.grammarAttempts?.filter(a=>a.block===topicId&&a.version===GRAMMAR_VERSION)??[];}
