import {identity,profile} from '@/lib/learner-profile';
import {certificatePdf} from '@/lib/certificate-pdf';
import type {Progress} from '@/lib/learning';
export const dynamic='force-dynamic';
export async function GET(){try{const u=await identity(),row=await profile(u.userId),p:Progress=JSON.parse(row.draft);if(!p.certificate)return new Response('Certificate not found.',{status:404});const bytes=await certificatePdf(p.certificate);return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="English_Room_Certificate.pdf"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}catch(e){const status=(e as {status?:number}).status??500;return new Response(status===401?'Sign in first.':'Could not create certificate.',{status});}}
