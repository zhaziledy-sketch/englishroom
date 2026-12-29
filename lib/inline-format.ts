export type InlinePart={kind:'text'|'strong'|'em';text:string};
// A deliberately small text format. No HTML, links, attributes or executable markup.
export function inlineParts(value:string):InlinePart[]{
 const result:InlinePart[]=[];const pattern=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;let start=0;
 for(const match of value.matchAll(pattern)){const index=match.index!;if(index>start)result.push({kind:'text',text:value.slice(start,index)});result.push({kind:match[1]?'strong':'em',text:match[1]??match[2]});start=index+match[0].length;}
 if(start<value.length)result.push({kind:'text',text:value.slice(start)});
 return result;
}
export function plainInline(value:string){return inlineParts(value).map(p=>p.text).join('');}
