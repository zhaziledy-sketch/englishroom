import {saveBookDraft} from './portfolio.ts';
import {assessWriting,WRITING_RUBRIC_VERSION,type WritingCheck} from './writing-assessment.ts';
import type {CourseLesson} from './course.ts';
import type {LessonProgress} from './learning.ts';
export function saveWritingCheck(lesson:CourseLesson,progress:LessonProgress,text:string,id:string,now=Date.now()):WritingCheck{
 const prior=progress.writingChecks?.find(a=>a.id===id);if(prior)return prior;
 if((progress.writingChecks?.filter(a=>a.version===WRITING_RUBRIC_VERSION).length??0)>=5)throw new Error('All 5 automatic checks have been used for this lesson. You can still edit your draft and ask your teacher for feedback.');
 const check={id,text,created:now,version:WRITING_RUBRIC_VERSION,assessment:assessWriting(lesson,text)};
 progress.writingChecks??=[];progress.writingChecks.push(check);progress.draft=text;return check;
}

// Separate evidence and budget for the revised textbook-linked task.
export function saveBookWritingCheck(lesson:CourseLesson,progress:LessonProgress,text:string,id:string,now=Date.now()):WritingCheck{
 const prior=progress.bookWritingChecks?.find(c=>c.id===id);if(prior)return prior;
 const holder={...progress,writingChecks:progress.bookWritingChecks,draft:progress.bookWritingDraft??''};
 const check=saveWritingCheck(lesson,holder,text,id,now);
 saveBookDraft(progress,text,id,now);progress.bookWritingChecks=holder.writingChecks;return check;
}
