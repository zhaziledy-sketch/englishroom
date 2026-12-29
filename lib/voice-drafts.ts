export type VoiceDraft={blob:Blob;duration:number;id:string;role:string};
export async function voiceDraft(key:string,value?:VoiceDraft|null,removeId?:string){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('english-room-voice',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('drafts');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
 try{
  return await new Promise<VoiceDraft|undefined>((resolve,reject)=>{
   const tx=db.transaction('drafts',value===undefined?'readonly':'readwrite');
   const store=tx.objectStore('drafts');
   const read=store.get(key);
   read.onsuccess=()=>{
    if(value===null&&read.result?.id===removeId)store.delete(key);
    if(value)store.put(value,key);
   };
   tx.oncomplete=()=>resolve(read.result);
   tx.onabort=()=>reject(tx.error);
  });
 }finally{db.close()}
}
