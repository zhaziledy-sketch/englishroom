import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=JSON.parse(readFileSync(new URL('../docs/redesign-v2/curriculum.json',import.meta.url),'utf8'));
export function verify(d){
 assert.equal(d.version,2);
 assert.equal(d.sessions.length,15);
 const ids=new Set(d.sessions.map(s=>s.id));assert.equal(ids.size,15);
 for(const s of d.sessions){assert.equal(s.duration_minutes,50);assert.equal(s.short_duration_minutes,45);assert.equal(s.status,'design_only');assert.ok(s.can_do.length>10);assert.ok(s.prerequisites.length>10);for(const skill of ['reading','listening','speaking','writing'])assert.ok(s.activities[skill].length>10);assert.ok(s.repair.length>10);assert.ok(s.transfer_check.length>10);}
 const expected=[...Array.from({length:12},(_,i)=>['A','B','C'].map(x=>(i+1)+x)).flat(),...Array.from({length:6},(_,i)=>'PE'+(i+1)),...['1&2','3&4','5&6','7&8','9&10','11&12'].map(x=>'RC'+x)];
 assert.equal(d.book_blocks.length,expected.length);assert.deepEqual(d.book_blocks.map(b=>b.id).sort(),expected.sort());
 for(const b of d.book_blocks){assert.ok(ids.has(b.session));assert.equal(b.content_status,'planned');assert.equal(b.mastery_claim,false);assert.equal(b.pdf_pages[0],b.printed_pages[0]+1);assert.equal(b.pdf_pages[1],b.printed_pages[1]+1);}
 for(const s of d.sessions)for(const id of [...s.focus_topics,...s.context_topics]){const b=d.book_blocks.find(x=>x.id===id);assert.ok(b,`${id} exists`);assert.equal(b.session,s.id);}
}
verify(source);
for(const mutate of [d=>d.book_blocks.pop(),d=>d.book_blocks[0].mastery_claim=true,d=>d.book_blocks[0].pdf_pages[0]+=1,d=>delete d.sessions[0].activities.listening,d=>d.sessions[0].focus_topics.push('99A')]){
 const bad=structuredClone(source);mutate(bad);assert.throws(()=>verify(bad),'invalid fixtures must fail');
}
console.log(`DESIGN_STRUCTURE_VERIFIED: ${source.sessions.length} sessions; ${source.book_blocks.length} mapped book blocks; 4 skills per session; 5 negative controls rejected. Pedagogical quality and classroom efficacy are not certified by this check.`);
