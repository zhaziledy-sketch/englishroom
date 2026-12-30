'use client';
import {useEffect,useRef,useState} from 'react';
type Info={owner:string;lessons:{id:string;n:number}[];clips:{lesson:string;clip:string;reentered:boolean}[]};
type Results=Record<string,string>;
type Item={id:string;saved:boolean;restored:boolean;played:boolean;issue:string};
type Packet={owner:string;run:string;seq:number;source:string;heard:string;device:string;rows:Item[];errors:string[]};
function deviceName(){
 const ua=navigator.userAgent;
 const model=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':'Другое';
 const browser=/Edg/.test(ua)?'Edge':/Chrome|CriOS/.test(ua)?'Chrome':/Firefox|FxiOS/.test(ua)?'Firefox':/Safari/.test(ua)?'Safari':'Браузер';
 return model+' · '+browser+' · '+innerWidth+'×'+innerHeight;
}
function read<T>(key:string):T|null{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
function write(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}

export function useTeacherReport(data:Info|undefined,source:string,heard:string,err:string,results:Results,failures:Results){
 const [sync,setSync]=useState('');
 const pending=useRef(new Map<string,Packet>());
 const last=useRef<Packet|null>(null),sending=useRef<Promise<boolean>|null>(null);
 const owner=data?.owner||'',key='er-voice-reports:'+owner;
 function persist(){write(key,[...pending.current.values()])}
 function flush():Promise<boolean>{
  if(sending.current)return sending.current;
  if(!pending.current.size)return Promise.resolve(true);
  setSync('Отправляем отчёт…');
  sending.current=(async()=>{
   try{
    while(pending.current.size){
     const packet=[...pending.current.values()][0];
     const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),12000);
     try{
      const response=await fetch('/api/speaking-reports',{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify(packet),signal:ac.signal,keepalive:true});
      if(!response.ok)throw Error(String(response.status));
      if(pending.current.get(packet.run)===packet)pending.current.delete(packet.run);
      persist();
     }finally{clearTimeout(timer)}
    }
    setSync('Отчёт сохранён в кабинете преподавателя');return true;
   }catch{setSync('Не отправлено. Проверьте интернет или войдите снова.');return false}
   finally{sending.current=null}
  })();
  return sending.current;
 }
 useEffect(()=>{
  if(!owner)return;
  const queue=read<Packet[]>(key);
  if(Array.isArray(queue))for(const p of queue)if(p?.owner===owner)pending.current.set(p.run,p);
  const retry=()=>{void flush()};
  retry();window.addEventListener('online',retry);window.addEventListener('pagehide',retry);
  const timer=setInterval(retry,30000);
  return()=>{clearInterval(timer);window.removeEventListener('online',retry);window.removeEventListener('pagehide',retry)};
 },[owner]);
 useEffect(()=>{
  if(!owner||!data)return;
  const {clips,lessons}=data;
  if(!clips.length&&!err&&!Object.keys(failures).length){
   if(!source){last.current=null;setSync('')}
   return;
  }
  const marker=clips.map(c=>c.clip).sort()[0];
  if(!last.current&&marker){
   const prev=read<{marker:string;packet:Packet}>(key+':last');
   if(prev?.marker===marker&&prev.packet?.owner===owner)last.current=prev.packet;
  }
  const old=last.current;
  const errors=new Set(old?.errors||[]);
  if(err)errors.add(err.slice(0,240));
  const rows=lessons.map(l=>{
   const c=clips.find(x=>x.lesson===l.id);
   const previous=old?.rows.find(x=>x.id===l.id);
   const value=c?results[c.clip]:'';
   const issue=(failures[l.id]||(value&&value!=='OK'?value:'')).slice(0,240);
   if(issue)errors.add(('Урок '+l.n+' · '+issue).slice(0,240));
   return {id:l.id,saved:!!c,restored:!!c?.reentered,played:!!c?.reentered&&(value==='OK'||(!value&&!!previous?.played)),issue:issue||(!value&&!failures[l.id]&&previous?.saved===!!c?previous?.issue||'':'')};
  });
  const packet:Packet={owner,run:old?.run||crypto.randomUUID(),seq:(old?.seq||0)+1,
   source:(source||old?.source||'').slice(0,80),heard:heard||old?.heard||'',device:deviceName(),rows,errors:[...errors].slice(-40)};
  if(old&&JSON.stringify({...old,seq:packet.seq})===JSON.stringify(packet))return;
  last.current=packet;
  if(marker)write(key+':last',{marker,packet});
  pending.current.set(packet.run,packet);persist();
  setSync('Отправляем отчёт…');
  const timeout=setTimeout(()=>void flush(),220);
  return()=>clearTimeout(timeout);
 },[data,source,heard,err,results,failures,owner]);
 return {sync,flush};
}
