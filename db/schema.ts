import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';
export const lessons = sqliteTable('lessons', {
 id: text('id').primaryKey(), owner: text('owner').notNull(), content: text('content').notNull(), revision: integer('revision').notNull().default(1), updated: integer('updated').notNull()
});
export const sessions = sqliteTable('sessions', {
 id: text('id').primaryKey(), owner: text('owner').notNull(), code: text('code').notNull().unique(), lessonId: text('lesson_id').notNull(), snapshot: text('snapshot').notNull(), stage: integer('stage').notNull().default(0), created: integer('created').notNull()
});
export const members = sqliteTable('members', {
 id: text('id').primaryKey(), sessionId: text('session_id').notNull().references(()=>sessions.id), name: text('name').notNull(), tokenHash: text('token_hash').notNull().unique(), pairId: text('pair_id'), role: text('role'), draft: text('draft').notNull().default('{}'), help: integer('help').notNull().default(0), joined: integer('joined').notNull()
});
export const submissions = sqliteTable('submissions', {
 id: text('id').primaryKey(), memberId: text('member_id').notNull().references(()=>members.id), stage: integer('stage').notNull(), answers: text('answers').notNull(), score: integer('score'), rubric: text('rubric'), feedback: text('feedback'), created: integer('created').notNull()
}, t=>[uniqueIndex('member_stage').on(t.memberId,t.stage)]);
export const writingReviews = sqliteTable('writing_reviews', {
 id:text('id').primaryKey(), studentId:text('student_id').notNull(), teacherId:text('teacher_id').notNull(), sessionId:text('session_id').notNull(), lessonId:text('lesson_id').notNull(), studentName:text('student_name').notNull(), text:text('text').notNull(), prompt:text('prompt').notNull(), attempt:integer('attempt').notNull(), created:integer('created').notNull(), feedback:text('feedback'), reviewed:integer('reviewed')
},t=>[uniqueIndex('writing_student_lesson_attempt').on(t.studentId,t.lessonId,t.attempt)]);
export const studentAccounts = sqliteTable('student_accounts', {id:text('id').primaryKey(),name:text('name').notNull(),created:integer('created').notNull(),updated:integer('updated').notNull()});
export const fullWritingChecks = sqliteTable('full_writing_checks', {id:text('id').primaryKey(),studentId:text('student_id').notNull(),lessonId:text('lesson_id').notNull(),text:text('text').notNull(),status:text('status').notNull(),result:text('result'),created:integer('created').notNull(),updated:integer('updated').notNull()});
