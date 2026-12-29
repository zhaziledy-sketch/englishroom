import {test} from 'node:test';
import assert from 'node:assert/strict';
import {submitAssessment,issueCertificate} from '../lib/final-grammar.ts';
import {assessments,scopedProgress,finalGrammarSummary} from '../lib/final-grammar-public.ts';
import questions from '../lib/final-grammar-content.json' with {type:'json'};
import {course,publicCourseLesson} from '../lib/course.ts';
import {assessChallenge} from '../lib/challenges.ts';
import {certificatePdf} from '../lib/certificate-pdf.ts';
import {PDFDocument} from 'pdf-lib';
import type {Progress} from '../lib/learning.ts';
test('three cumulative tests retain independent attempt budgets and reject stale/incomplete submissions',()=>{
 let p:Progress={revision:0,lessons:{}};
 for(const s of assessments){const answers=questions.slice(0,s.total).map(q=>q.answer);assert.throws(()=>submitAssessment(p,p.revision,s.id,[],crypto.randomUUID()));for(let i=0;i<5;i++){const id=crypto.randomUUID();p=submitAssessment(p,p.revision,s.id,answers,id);assert.equal(submitAssessment(p,0,s.id,answers,id),p);}assert.equal(finalGrammarSummary(scopedProgress(p,s.id)).best,s.total);assert.throws(()=>submitAssessment(p,p.revision,s.id,answers,crypto.randomUUID()));}
 assert.equal(p.finalGrammarAttempts?.length,5);assert.equal(p.checkpointAttempts?.length,10);assert.throws(()=>submitAssessment(p,0,assessments[0].id,[],crypto.randomUUID()),/CONFLICT/);
});
test('certificate gate uses actual final score, supports Kazakh name and idempotent requests',async()=>{
 let p:Progress={revision:0,lessons:{}};assert.throws(()=>issueCertificate(p,0,'Test Student',crypto.randomUUID()));let answers=questions.map(q=>q.answer);for(let i=0;i<13;i++)answers[i]=(answers[i]+1)%questions[i].options.length;p=submitAssessment(p,0,assessments[2].id,answers,crypto.randomUUID());assert.equal(p.finalGrammarAttempts![0].score,47);assert.throws(()=>issueCertificate(p,p.revision,'Test Student',crypto.randomUUID()));answers[12]=questions[12].answer;p=submitAssessment(p,p.revision,assessments[2].id,answers,crypto.randomUUID());assert.throws(()=>issueCertificate(p,p.revision,'<script>',crypto.randomUUID()));const id=crypto.randomUUID();p=issueCertificate(p,p.revision,'Әйгерім Құрманғазықызы',id);assert.equal(p.certificate?.score,48);assert.equal(issueCertificate(p,0,'Other name',id),p);const bytes=await certificatePdf(p.certificate!);assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);
});
test('all 15 reading labs have valid keys and public projection hides answers',()=>{
 for(const l of course){const c=l.challenges.find(c=>c.id.startsWith('reading-lab-'))!;assert.ok(c);assert.equal(c.prompts.length,3);const a=c.prompts.map(p=>p.accepted[0]);assert.equal(assessChallenge(c,a,'',crypto.randomUUID()).score,3);const pub=publicCourseLesson(l).challenges.find(x=>x.id===c.id)!;assert.ok(pub.prompts.every(p=>!('accepted' in p)&&!('reason' in p)));}
});
