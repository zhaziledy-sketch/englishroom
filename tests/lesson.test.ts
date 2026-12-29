import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gradeAnswers,normalizeAnswer,studentLesson,lessonSchema} from '../lib/lesson.ts';
import {initialLesson} from '../lib/seed.ts';
test('student projection omits answer keys and recording script',()=>{const projection=studentLesson(initialLesson);assert.equal('listeningScript' in projection,false);assert.equal('accepted' in projection.readingQuestions[0],false);assert.equal('accepted' in projection.listeningQuestions[0],false);assert.equal(projection.reading,initialLesson.reading);});
test('answer scoring accepts configured variants and ignores case, spacing, trailing punctuation',()=>{assert.equal(gradeAnswers(initialLesson.readingQuestions,[' Almaty  ','TUESDAY!','four']),3);assert.equal(gradeAnswers(initialLesson.readingQuestions,['Astana','Tuesday','']),1);assert.equal(gradeAnswers(initialLesson.listeningQuestions,['Mira','Astana','Friday']),3);});
test('normalization does not turn a partial word into a correct answer',()=>{assert.notEqual(normalizeAnswer('alm'),normalizeAnswer('Almaty'));assert.equal(gradeAnswers(initialLesson.readingQuestions,['alm','tues','14']),0);});
test('lesson validation requires all three questions and nonempty keys',()=>{assert.equal(lessonSchema.safeParse(initialLesson).success,true);const missing=structuredClone(initialLesson);missing.readingQuestions[0].accepted=[];assert.equal(lessonSchema.safeParse(missing).success,false);});
