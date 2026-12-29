import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inlineParts,plainInline} from '../lib/inline-format.ts';
import content from '../lib/grammar-content.json' with {type:'json'};
import {course} from '../lib/course.ts';
test('grammar emphasis preserves text, apostrophes and adjacent contractions',()=>{
 assert.deepEqual(inlineParts("I**'m working**. Use *am + -ing*."),[{kind:'text',text:'I'},{kind:'strong',text:"'m working"},{kind:'text',text:'. Use '},{kind:'em',text:'am + -ing'},{kind:'text',text:'.'}]);
 assert.equal(plainInline('**There is** water. *There are two cups.*'),'There is water. There are two cups.');
 assert.equal(plainInline('<script>alert(1)</script>'),'<script>alert(1)</script>');
 assert.deepEqual(inlineParts('**unfinished'),[{kind:'text',text:'**unfinished'}]);
});
test('all 36 topics have complete emphasis and separate worked examples with no raw markers',()=>{
 for(const g of content){assert.ok(g.rules.every(r=>inlineParts(r).some(p=>p.kind==='strong')),g.code);assert.equal(g.deeper.length,3);for(const n of g.deeper){assert.ok(inlineParts(n.text).some(p=>p.kind==='strong'));assert.ok(inlineParts(n.example).some(p=>p.kind==='strong'),g.code+' '+n.heading);assert.ok(n.example.length>20);}
 for(const value of [...g.rules,...g.deeper.flatMap(n=>[n.text,n.example]),...g.forms.map(f=>f.pattern)]){assert.ok(!plainInline(value).includes('*'),g.code+': '+value);assert.ok(!/[<>]/.test(value),g.code);}}
});
test('all 15 lesson explanations use grammar emphasis without changing plain examples into markup',()=>{
 for(const l of course){assert.ok(inlineParts(l.explanation).some(p=>p.kind==='strong'),l.id);assert.ok(inlineParts(l.explanation).some(p=>p.kind==='em'),l.id);assert.ok(inlineParts(l.example).some(p=>p.kind==='strong'),l.id);assert.ok(!plainInline(l.explanation+l.example).includes('*'));}
});
test('clarified possessive tasks state the owner instead of grading an unspecified viewpoint',()=>{
 const g=content.find(g=>g.code==='1C')!;assert.ok(g.questions[2].prompt.includes('for they'));assert.ok(g.extraPractice.questions[0].prompt.includes('for we'));assert.equal(g.questions[2].options[g.questions[2].answer],'Their');assert.equal(g.extraPractice.questions[0].options[g.extraPractice.questions[0].answer],'Our');
});

test('older feedback wording is clarified for display without rewriting saved evidence',async()=>{
 const {feedbackCopy}=await import('../lib/feedback-copy.ts');const saved={why:'I takes am.',score:3,answers:[0,1,1]};const before=JSON.stringify(saved);assert.equal(plainInline(feedbackCopy(saved.why)),'Use am with I.');assert.equal(JSON.stringify(saved),before);assert.equal(plainInline(feedbackCopy("She is contracts to she's.")),"Use the short form she's for she is.");assert.equal(feedbackCopy('Unchanged helpful feedback.'),'Unchanged helpful feedback.');
});
