// Roles come from the verified server-side account, never request headers or form data.
export function teacherIdentity(u:{email:string;userId:string;role?:string},localDevelopment=false){return u.role==='teacher'||(localDevelopment&&u.userId==='local-preview-teacher');}
