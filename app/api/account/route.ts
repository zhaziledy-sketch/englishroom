import {saveStudentAccount} from '@/lib/account-store';
import {identity,profile} from '@/lib/learner-profile';
import {db,fail} from '@/lib/server';
import {z} from 'zod';
export const dynamic='force-dynamic';
export async function POST(req:Request){try{const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)fail('This request source is not allowed.',403);const raw=await req.text();if(raw.length>2000)fail('The request is too large.',413);const {name}=z.object({name:z.string().trim().min(1).max(80)}).parse(JSON.parse(raw));const u=await identity();await profile(u.userId);await db().prepare(saveStudentAccount).bind(u.userId,name,Date.now(),Date.now()).run();return Response.json({registered:true,name},{headers:{'Cache-Control':'no-store'}});}catch(e){const x=e as {status?:number;message?:string};return Response.json({error:e instanceof z.ZodError?'Enter your name (1–80 characters).':x.status?x.message:'Could not save your profile. Please try again.'},{status:x.status??(e instanceof z.ZodError?400:500),headers:{'Cache-Control':'no-store'}});}}
