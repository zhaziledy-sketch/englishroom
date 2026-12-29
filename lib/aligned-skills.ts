import data from './aligned-skills.json' with {type:'json'};
import type {Item} from './course.ts';
import type {Challenge} from './challenges.ts';
const shortVariants:Record<string,string[][]>={
 'course-03':[['12','room 12','room twelve'],['tea','a tea','tea to take away','a tea to take away']],
 'course-06':[['drive','driving','she cannot drive'],['a weather report','the weather report','reading the weather report','weather report']],
 'course-09':[['near the river','by the river','near a river'],['on foot','walked','they walked','across the bridge','walked across the bridge']],
 'course-12':[['the railway station','railway station','at the station'],['rain','it is going to rain','dark clouds','there are dark clouds','because it is going to rain']],
 'course-15':[['credit card','card','by card'],['4','four','stop 4','at stop four','at stop 4']]
};
export const SKILLS_VERSION=1;
export const skillPacks=data;
export function skillsForLesson(lessonId:string){return skillPacks.find(s=>s.lessonId===lessonId)!;}
export function listeningActivities(lessonId:string):Challenge[]{const s=skillsForLesson(lessonId);if(!s)return [];const questions=s.listening.questions;function make(suffix:string,kind:Challenge['kind'],qs:Item[]):Challenge{const choices:{id:string;text:string}[]=[],prompts:Challenge['prompts']=[];for(const [i,q] of qs.entries()){if(kind==='short'){prompts.push({text:q.prompt,accepted:[q.options[q.answer],q.options[q.answer].replace(/[.!?]$/,''),...(shortVariants[lessonId]?.[i]??[])],reason:q.why});}else if(kind==='match'){const id='a'+i;choices.push({id,text:q.options[q.answer]});prompts.push({text:q.prompt,accepted:[id],reason:q.why});}else{const opts=q.options.map((text,j)=>({id:'q'+i+'-'+j,text}));choices.push(...opts);prompts.push({text:q.prompt,choices:opts,accepted:['q'+i+'-'+q.answer],reason:q.why});}}return {id:'listening-book-'+lessonId.slice(-2)+'-v1-'+suffix,kind,stage:'listening',title:suffix==='gist'?'First listen: the main idea':'Second listen: key details',instruction:kind==='short'?'Listen again. Type a short answer; you can copy a phrase you hear.':kind==='match'?'Listen again and match each question with an answer. Use each answer once.':'Listen and choose the answer supported by the recording.',source:'Use the recording above. Read the questions before you listen. You may replay the audio.',hint:suffix==='gist'?'Listen for who is speaking and why. Do not try to understand every word.':'Listen for the names, numbers or reasons in the question. Replay the relevant part.',choices,prompts};}const n=Number(lessonId.slice(-2));return [make('gist','decision',questions.slice(0,1)),make('details',(['decision','match','short'] as const)[(n-1)%3],questions.slice(1))];}
