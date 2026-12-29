import {env} from 'cloudflare:workers';
export function fullWritingAvailable(){return !!env.SECRET_OPENAI_API_KEY;}
export async function writingApiKey(){const key=await env.SECRET_OPENAI_API_KEY?.get();return key??'';}
