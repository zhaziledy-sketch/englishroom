import {test} from 'node:test';import assert from 'node:assert/strict';
import {focusVocabularyFound} from '../lib/writing-vocabulary.ts';
test('focus vocabulary recognises taught verb and noun inflections but never partial or invented words',()=>{
 assert.deepEqual(focusVocabularyFound(['apples','bananas','carrots','bottle'],'An apple, two bananas, a carrot and two bottles.'),['apples','bananas','carrots','bottle']);
 assert.deepEqual(focusVocabularyFound(['book','visit','rent','try'],'She booked a visit and rented bikes. She tries again.'),['book','visit','rent','try']);
 for(const text of ['homework','workshop','workingness','work-like',"book's cover",'breakfasting'])assert.deepEqual(focusVocabularyFound(['work','book','have breakfast'],text),[],text);
 assert.deepEqual(focusVocabularyFound(['shelf (shelves)','Can I have…?'],'Can I have two shelves?'),['shelf (shelves)','Can I have…?']);
 assert.deepEqual(focusVocabularyFound(['do homework'],'She does her homework.'),['do homework']);
});
