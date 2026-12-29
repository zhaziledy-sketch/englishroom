export const saveStudentAccount='INSERT INTO student_accounts(id,name,created,updated) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,updated=excluded.updated';
