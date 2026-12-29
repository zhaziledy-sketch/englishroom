import {randomBytes,scrypt as derive,timingSafeEqual,createHash} from 'node:crypto';
const options={N:32768,r:8,p:1,maxmem:64*1024*1024};
function scrypt(value:string,salt:string){return new Promise<Buffer>((resolve,reject)=>derive(value,salt,64,options,(e,key)=>e?reject(e):resolve(key)));}
export async function hashPassword(value:string){const salt=randomBytes(16).toString('hex'),key=await scrypt(value,salt);return `scrypt1:${salt}:${key.toString('hex')}`;}
export async function verifyPassword(value:string,encoded:string){const [format,salt,hex]=encoded.split(':');if(format!=='scrypt1'||!/^[a-f0-9]{32}$/.test(salt??'')||!/^[a-f0-9]{128}$/.test(hex??''))return false;const key=await scrypt(value,salt);return timingSafeEqual(key,Buffer.from(hex,'hex'));}
export const tokenHash=(value:string)=>createHash('sha256').update(value).digest('hex');
export function sameSecret(a:string,b:string){return timingSafeEqual(Buffer.from(tokenHash(a),'hex'),Buffer.from(tokenHash(b),'hex'));}
export function teacherSetupAllowed(username:string,code:string,config:{username?:string;code?:string}){return username===(config.username||'teacher').toLowerCase()&&!!config.code&&config.code.length>=24&&sameSecret(code,config.code);}
export const SESSION_SECONDS=14*24*60*60;
export const sessionToken=()=>randomBytes(32).toString('hex');
