export type SpeakingRecording={storage?:"course"|"blob";id:string;taskId:string;role:string;mime:string;size:number;created:number;duration:number};
export const MAX_RECORDING_BYTES=4*1024*1024;
export const MAX_RECORDINGS=20;
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function audioMime(mime:string){const raw=mime.toLowerCase().split(';')[0].trim();const value=({'audio/x-m4a':'audio/mp4','audio/m4a':'audio/mp4','audio/mp3':'audio/mpeg','audio/wave':'audio/wav'} as Record<string,string>)[raw]??raw;return ['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-wav'].includes(value)?value:null;}
export function audioHeader(bytes:Uint8Array,mime:string){const s=(i:number,n:number)=>String.fromCharCode(...bytes.slice(i,i+n));return mime==='audio/webm'?bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3:mime==='audio/ogg'?s(0,4)==='OggS':mime==='audio/mp4'?s(4,4)==='ftyp':mime==='audio/wav'||mime==='audio/x-wav'?s(0,4)==='RIFF'&&s(8,4)==='WAVE':s(0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224;}
export function recordingTask(lesson:{id:string;challenges:{id:string;stage:string}[]},id:string){return id==='club-conversation-v1'||id==='conversation'||id==='conversation-book-v1'||lesson.challenges.some(c=>c.stage==='speaking'&&c.id===id);}

export function uploadAudioMime(file:{type:string;name:string}){return audioMime(file.type)||(!file.type||file.type==='application/octet-stream'?({mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',ogg:'audio/ogg',webm:'audio/webm',wav:'audio/wav'} as Record<string,string>)[file.name.split('.').at(-1)?.toLowerCase()??'']??null:null);}
