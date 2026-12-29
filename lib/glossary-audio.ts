import manifest from './glossary-audio.json' with {type:'json'};
export type WordRecording={spoken:string;file:string;duration:number;bytes:number};
const catalogue:Record<string,WordRecording>=manifest.entries;
export function wordRecording(term:string){const key=term.trim().toLowerCase();return Object.hasOwn(catalogue,key)?catalogue[key]:null;}
