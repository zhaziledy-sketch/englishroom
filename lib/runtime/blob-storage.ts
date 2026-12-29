import {get,head,put,BlobNotFoundError} from '@vercel/blob';
export function recordingsConfigured(){return !!process.env.BLOB_READ_WRITE_TOKEN||!!(process.env.BLOB_STORE_ID&&process.env.VERCEL_OIDC_TOKEN);}
function keyAllowed(key:string){return /^speaking\/course-profile-[a-f0-9]{64}\/course-\d{2}\/[a-f0-9-]{36}$/.test(key);}
function check(key:string){if(!keyAllowed(key))throw Error('Invalid recording key.');}
export const recordingStorage={
 async head(key:string){check(key);try{const r=await head(key);return {size:r.size};}catch(e){if(e instanceof BlobNotFoundError)return null;throw e;}},
 async get(key:string,options?:{range:{offset:number;length:number}}){check(key);const result=await get(key,{access:'private',useCache:false});if(!result||result.statusCode!==200)return null;if(options?.range){const data=new Uint8Array(await new Response(result.stream).arrayBuffer()),{offset,length}=options.range;return {body:data.slice(offset,offset+length)};}return {body:result.stream};},
 async put(key:string,bytes:Uint8Array,options:{httpMetadata:{contentType:string}}){check(key);return put(key,Buffer.from(bytes),{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:options.httpMetadata.contentType});}
};
