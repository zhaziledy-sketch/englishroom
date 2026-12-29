export type DeviceDraft={version:1;text:string;base:string};
export function encodeDeviceDraft(text:string,base:string){return JSON.stringify({version:1,text,base} satisfies DeviceDraft);}
export function restoreDeviceDraft(raw:string|null,online:string):{text:string;recovery:string|null}{
 if(raw===null)return {text:online,recovery:null};let d:DeviceDraft|undefined;
 try{const v=JSON.parse(raw);if(v?.version===1&&typeof v.text==='string'&&typeof v.base==='string')d=v;}catch{}
 if(d){if(d.text===online)return {text:online,recovery:null};if(d.base===online)return {text:d.text,recovery:null};return {text:online,recovery:d.text};}
 return raw===online?{text:online,recovery:null}:{text:online,recovery:raw};
}
