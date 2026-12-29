import {recordings} from './recordings.ts';
export function splitUtterances(text:string){
 const matches=[...text.matchAll(/(?<!\w)([A-Z][A-Za-zé]*(?:\s+[A-Za-z]+)?):\s*/g)];
 if(!matches.length)return [{speaker:'Narrator',text:text.trim()}];
 return matches.map((m,i)=>({speaker:m[1],text:text.slice(m.index!+m[0].length,matches[i+1]?.index??text.length).trim()})).filter(x=>x.text);
}
export async function recordingFor(text:string){
 const buffer=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 const hash=Array.from(new Uint8Array(buffer),x=>x.toString(16).padStart(2,'0')).join('');
 return recordings.find(x=>x.textHash===hash)??null;
}
