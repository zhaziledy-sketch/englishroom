import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessCafe} from '../lib/cafe-story.ts';
import {cafeStory,storyForLesson,cafeLine} from '../lib/cafe-story-public.ts';
import {freshLesson,activityCount} from '../lib/learning.ts';
import {helpKey} from '../lib/challenges.ts';
import {course} from '../lib/course.ts';
import {lessonSummary,mistakesForLesson,taskStage} from '../lib/progress-summary.ts';
const correct=[1,0,2,1];
test('café checks the order goals and preserves exact replies; sixth attempt is rejected',()=>{
 const p=freshLesson();p.storyAttempts=[];
 for(let i=0;i<5;i++)p.storyAttempts.push(assessCafe(p,correct,'cafe-'+i));
 assert.equal(p.storyAttempts[0].score,4);assert.equal(p.storyAttempts[0].independent,false);
 assert.throws(()=>assessCafe(p,correct,'sixth'),/All 5 attempts/);assert.equal(p.storyAttempts.length,5);
 assert.equal(p.attempts.length,0);assert.equal(activityCount(p),5);
});
test('café rejects missing, fractional and out-of-range choices and records help honestly',()=>{
 const p=freshLesson();for(const answers of [[],[1,0,2],[1,0,2,-1],[1,0,2,3],[1,0,2,1.5]])assert.throws(()=>assessCafe(p,answers,'bad'),/every turn/);
 assert.equal(assessCafe(p,correct,'first').assisted,false);p.help.push(helpKey(cafeStory.id));assert.equal(assessCafe(p,correct,'help').assisted,true);
});
test('story mistakes join the existing review and corrected replies leave it',()=>{
 const l=course.find(l=>l.id===cafeStory.lessonId)!;const p=freshLesson();p.storyAttempts=[assessCafe(p,[0,0,2,1],'wrong')];
 const errors=mistakesForLesson(l,p);assert.equal(errors.length,1);assert.equal(errors[0].given,cafeStory.turns[0].options[0]);assert.equal(errors[0].expected,cafeStory.turns[0].options[1]);assert.equal(errors[0].taskKey,cafeStory.id);
 assert.equal(taskStage(l,cafeStory.id),0);assert.equal(lessonSummary(l,p).total,25);assert.equal(lessonSummary(l,p).checked,1);
 p.storyAttempts.push(assessCafe(p,correct,'fixed'));assert.equal(mistakesForLesson(l,p).length,0);assert.equal(lessonSummary(l,p).corrected,1);
});
test('only lesson three has a story and public scene data has no scoring key',()=>{
 assert.deepEqual(course.filter(l=>storyForLesson(l.id)).map(l=>l.id),['course-03']);
 for(const turn of cafeStory.turns){assert.equal('answer' in turn,false);assert.equal('why' in turn,false);assert.equal('expected' in turn,false);assert.equal(turn.options.length,3);}
});

test('barista follows the selected drink and repeats the matching menu price',()=>{assert.match(cafeLine(1,[0]),/tea with milk/);assert.match(cafeLine(2,[0]),/Anything else/);assert.match(cafeLine(3,[0]),/two pounds/);assert.match(cafeLine(3,[1]),/three pounds/);assert.match(cafeLine(1,[2]),/This is a café/);});
