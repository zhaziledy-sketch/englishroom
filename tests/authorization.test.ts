import {test} from 'node:test';
import assert from 'node:assert/strict';
import {teacherIdentity} from '../lib/authorization.ts';
test('platform learner sign-in does not grant teacher role',()=>{assert.equal(teacherIdentity({userId:'learner-a',email:'student@example.com'}),false);assert.equal(teacherIdentity({userId:'local-preview-teacher',email:'student@example.com'}),false);});
test('only assigned teacher or explicitly local development identity can teach',()=>{assert.equal(teacherIdentity({userId:'owner',email:'teacher@example.invalid',role:'teacher'}),true);assert.equal(teacherIdentity({userId:'local-preview-teacher',email:'local'},true),true);});

test('an email address alone never grants the teacher role',()=>{assert.equal(teacherIdentity({userId:'student',email:'teacher@example.invalid',role:'student'}),false);});
