// Adding another teacher requires an
// explicit assignment here; platform sign-in alone never grants teacher access.
const teacherEmails=new Set(['teacher@example.invalid']);
export function teacherIdentity(u:{email:string;userId:string},localDevelopment=false){return teacherEmails.has(u.email.toLowerCase())||(localDevelopment&&u.userId==='local-preview-teacher');}
