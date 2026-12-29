import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {readSession,type SignedInUser} from '@/lib/runtime/auth-store';
export type ChatGPTUser=SignedInUser;
export const AUTH_COOKIE='english_room_session';
export async function getChatGPTUser():Promise<ChatGPTUser|null>{const token=(await cookies()).get(AUTH_COOKIE)?.value;if(!token)return null;return readSession(token);}
export async function requireChatGPTUser(returnTo:string){const user=await getChatGPTUser();if(user)return user;redirect(chatGPTSignInPath(returnTo));}
export function safeReturnPath(value:string){if(!value.startsWith('/')||value.startsWith('//'))return '/';try{const u=new URL(value,'https://english-room.invalid');return u.origin==='https://english-room.invalid'?u.pathname+u.search+u.hash:'/';}catch{return '/';}}
export function chatGPTSignInPath(returnTo:string){return '/login?return_to='+encodeURIComponent(safeReturnPath(returnTo));}
export function chatGPTSignOutPath(){return '/login';}
