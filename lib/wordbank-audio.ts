import extra from './wordbank-audio.json' with {type:'json'};
import {wordRecording,type WordRecording} from './glossary-audio.ts';
const recordings:Record<string,WordRecording>=extra.entries;
// Punctuation and display ellipses are silent; articles, inflections and every written word remain significant.
export function spokenWordbankForm(text:string){return text.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.…?!,;:()–—-]+/g,' ').replace(/\s+/g,' ').trim();}
export function exactWordbankRecording(term:string):WordRecording|null{
 const k=term.trim().toLowerCase(),recording=(Object.hasOwn(recordings,k)?recordings[k]:null)??wordRecording(term);
 return recording&&spokenWordbankForm(recording.spoken)===spokenWordbankForm(term)?recording:null;
}
