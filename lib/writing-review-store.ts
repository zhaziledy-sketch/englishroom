// One aggregate insert enforces five immutable submissions per learner and lesson.
// The unique index also rejects a concurrent duplicate attempt.
export const insertWritingReview='INSERT INTO writing_reviews(id,student_id,teacher_id,session_id,lesson_id,student_name,text,prompt,attempt,created) SELECT ?,?,?,?,?,?,?,?,COALESCE(MAX(attempt),0)+1,? FROM writing_reviews WHERE student_id=? AND lesson_id=? HAVING COUNT(*)<5';
export const updateWritingFeedback='UPDATE writing_reviews SET feedback=?,reviewed=? WHERE id=? AND teacher_id=?';
