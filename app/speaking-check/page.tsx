'use client';
import {useTeacherReport} from './use-teacher-report';
import {useEffect,useRef,useState} from 'react';
import {Mic,Headphones,Download,RotateCcw,CheckCircle2,ChevronLeft,AudioLines} from 'lucide-react';
import {audioMime,uploadAudioMime} from '@/lib/speaking-recordings';
import './check.css';

type Lesson={id:string;n:number;title:string};
type Clip={lesson:string;clip:string;created:number;size:number;mime:string;reentered:boolean};
type State={owner:string;lessons:Lesson[];clips:Clip[]};
type Results=Record<string,string>;
const api='/api/speaking?diagnostic=1';
const login='/login?return_to=%2Fspeaking-check';
const status=(e:unknown)=>e instanceof Error?e.message:'Ошибка устройства';
async function request(path:string,init:RequestInit={}){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),20000);
 try{
  const r=await fetch(path,{...init,cache:'no-store',signal:abort.signal});
  if(!r.ok)throw Error('HTTP '+r.status+({401:' · Войдите снова',413:' · Слишком большой файл',507:' · Хранилище заполнено'}[r.status]??''));
  return await r.json();
 }catch(e){if(e instanceof TypeError)throw Error('Нет связи с сервером');if((e as Error).name==='AbortError')throw Error('Сервер не ответил за 20 секунд');throw e}
 finally{clearTimeout(timer)}
}
function micError(e:unknown){
 const name=(e as Error).name;
 if(name==='NotAllowedError')return 'Разрешите доступ к микрофону в настройках сайта и повторите запись.';
 if(name==='NotFoundError')return 'Микрофон не найден. Выберите файл с диктофона.';
 if(name==='NotReadableError')return 'Микрофон занят. Закройте другие приложения с записью звука.';
 return 'Запись недоступна ('+name+'). Откройте сайт в Safari или Chrome либо выберите файл.';
}
function listen(a:HTMLAudioElement,path:string){
 return new Promise<void>((resolve,reject)=>{
  const finish=(error?:string)=>{
   clearTimeout(timer);a.ontimeupdate=null;a.onerror=null;a.onended=null;a.pause();
   if(error)reject(Error(error));else resolve();
  };
  const timer=setTimeout(()=>finish('Плеер не ответил за 15 секунд'),15000);
  a.ontimeupdate=()=>{if(a.currentTime>=0.7)finish()};
  a.onended=()=>finish(a.currentTime>0.1?undefined:'Слишком короткая запись');
  a.onerror=()=>finish('Ошибка аудио '+(a.error?.code??'')+' · проверьте сеть и формат');
  a.src=path;
  a.play().catch(e=>finish(e.name==='NotAllowedError'?'Нажмите ▶ у урока для запуска':'Ошибка воспроизведения: '+e.name));
 });
}

export default function Check(){
 const [data,setData]=useState<State>(),[signedOut,setSignedOut]=useState(false);
 const [err,error]=useState(''),[busy,work]=useState(''),[rec,setRec]=useState(false);
 const [sample,setSample]=useState<Blob>(),[preview,setPreview]=useState(''),[source,setSource]=useState('');
 const [results,show]=useState<Results>({}),[failures,fail]=useState<Results>({});
 const [heard,hear]=useState(''),[report,setReport]=useState(''),[device,setDevice]=useState('');
 const player=useRef<HTMLAudioElement>(null),recorder=useRef<MediaRecorder|null>(null);
 const mic=useRef<MediaStream|null>(null),alive=useRef(false),timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
 const playing=useRef(false);
 const {sync,flush}=useTeacherReport(data,source,heard,err,results,failures);
 function release(){if(timeout.current)clearTimeout(timeout.current);mic.current?.getTracks().forEach(t=>t.stop());mic.current=null}
 function stop(){if(recorder.current?.state==='recording')recorder.current.stop();release()}
 async function refresh(){
  const d=await request(api) as State;
  if(!Array.isArray(d.lessons)||!Array.isArray(d.clips))throw Error('Не удалось загрузить список уроков.');
  setData(d);setSignedOut(false);
  if(d.clips.length){
   try{
    const saved=JSON.parse(localStorage.getItem('er-check-last')??'null');
    if(saved&&d.clips.some(c=>c.clip===saved.id)){fail(saved.failures);setSource(saved.source)}
   }catch{}
  }
  return d;
 }
 useEffect(()=>{
  alive.current=true;
  setDevice(navigator.userAgent+' · '+innerWidth+'×'+innerHeight);
  refresh().catch(e=>status(e).includes('401')?setSignedOut(true):error(status(e)));
  const hide=()=>{if(document.hidden){stop();playing.current=false}};
  document.addEventListener('visibilitychange',hide);
  return ()=>{alive.current=false;playing.current=false;stop();document.removeEventListener('visibilitychange',hide)};
 },[]);
 useEffect(()=>{if(!sample){setPreview('');return}const src=URL.createObjectURL(sample);setPreview(src);return()=>URL.revokeObjectURL(src)},[sample]);
 function useSample(blob:Blob,label:string){
  if(!blob.size||blob.size>192*1024||!audioMime(blob.type)){setSample(undefined);error('Нужна короткая запись WebM, M4A, MP3, Ogg или WAV до 192 КБ.');return}
  setSample(blob);setSource(label);error('');setReport('');
 }
 async function record(){
  error('');work('Открываем микрофон…');setSample(undefined);setReport('');
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new DOMException('','NotSupportedError');
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   mic.current=stream;
   if(!alive.current||document.hidden){release();work('');return}
   const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(m=>MediaRecorder.isTypeSupported(m));
   let r:MediaRecorder;
   try{r=new MediaRecorder(stream,{audioBitsPerSecond:48000,...(mime?{mimeType:mime}:{})})}catch{r=new MediaRecorder(stream)}
   recorder.current=r;
   const chunks:Blob[]=[];
   let failed=false;
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   r.onerror=()=>{failed=true;error('Запись прервана. Повторите попытку.');setRec(false);work('');release()};
   r.onstop=()=>{
    release();if(!alive.current||failed)return;
    setRec(false);work('');
    useSample(new Blob(chunks,{type:audioMime(chunks[0]?.type||r.mimeType)||mime||'audio/webm'}),'Микрофон');
   };
   r.start(500);setRec(true);work('Идёт запись · 3 секунды');timeout.current=setTimeout(stop,3000);
  }catch(e){release();work('');setSource('Ошибка микрофона · '+(e as Error).name);error(micError(e))}
 }
 const clips=data?.clips??[],lessons=data?.lessons??[];
 const clipFor=(l:Lesson)=>clips.find(c=>c.lesson===l.id);
 const ok=clips.filter(c=>results[c.clip]==='OK').length;
 const ready=clips.filter(c=>c.reentered);
 async function save(){
  if(!sample)return;
  error('');show({});fail({});hear('');setReport('');
  const failed:Results={};let first='';
  for(const l of lessons){
   if(!alive.current)break;
   work('Сохраняем · '+l.n+' из '+lessons.length);
   try{
    const f=new FormData(),id=crypto.randomUUID();
    for(const [k,v] of Object.entries({lesson:l.id,id,task:'club-conversation-v1',role:'solo',duration:'0'}))f.set(k,v);
    f.set('audio',sample,'sample');
    await request(api,{method:'POST',body:f});if(!first)first=id;
   }catch(e){failed[l.id]=status(e);fail({...failed})}
  }
  try{localStorage.setItem('er-check-last',JSON.stringify({id:first,source,failures:failed}))}catch{}
  try{await refresh();if(!first)error('Не удалось сохранить запись. Проверьте сеть и повторите попытку.');else setSample(undefined)}
  catch(e){error(status(e))}finally{work('')}
 }
 async function signInAgain(){
  work('Выход…');error('');await flush();
  try{await request('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});location.assign(login)}
  catch(e){error(status(e));work('')}
 }
 async function play(list:Clip[]){
  if(!player.current||busy)return;
  error('');hear('');setReport('');playing.current=true;
  for(const c of list){
   if(!playing.current||!alive.current)break;
   work('Воспроизведение · '+c.lesson);
   const path=api+'&lesson='+encodeURIComponent(c.lesson)+'&id='+encodeURIComponent(c.clip);
   try{await listen(player.current,path);show(old=>({...old,[c.clip]:'OK'}))}
   catch(e){show(old=>({...old,[c.clip]:status(e)}));if(status(e).includes('▶'))break}
  }
  playing.current=false;work('');
 }
 async function clear(){
  work('Удаляем тестовые записи…');await flush();
  try{await request(api,{method:'DELETE'});setData({owner:data!.owner,lessons,clips:[]});setSample(undefined);show({});fail({});hear('');setSource('');error('');try{localStorage.removeItem('er-check-last')}catch{}}
  catch(e){error(status(e))}finally{work('')}
 }
 function summary(){
  return ['English Room · Speaking',new Date().toISOString(),device,'Источник: '+(source||'Не определён'),
   'Сохранено: '+clips.length+'/15 · После входа: '+ready.length+'/15 · Плеер: '+ok+'/15',
   'Слышимость: '+(heard||'Не подтверждена'),err,...lessons.map(l=>{
    const c=clipFor(l);
    return [l.n,l.title,failures[l.id]||'',c?c.mime+' '+c.size+' B · '+new Date(c.created).toISOString():'Не сохранено',
    c?.reentered?'Новый вход подтверждён':'Вход не проверен',c?results[c.clip]||'Не воспроизведено':'—'].join(' | ');
   })].filter(Boolean).join('\n');
 }
 function download(){
  const text=summary();setReport(text);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));
  a.download='English-Room-Speaking.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 }
 return <main className="er-test" lang="ru">
 <header><a href="/"><ChevronLeft size={17}/> English Room</a><span>Speaking · 15 уроков</span></header>
 <section className="er-hero"><AudioLines size={38}/><h1>Проверка голоса</h1>
 <p>Проверим запись, сохранение и звук после повторного входа. Оставьте экран включённым.</p>
 <div className="er-stats">{['Сохранено','После входа','Плеер'].map((x,i)=><div key={x}><b>{[clips.length,ready.length,ok][i]}<small>/15</small></b>{x}</div>)}</div></section>
 {signedOut?<section><h2>Войдите в English Room</h2><p>Используйте свой аккаунт на этом телефоне. Проверка не влияет на оценки и попытки.</p><a className="go" href={login}>Войти</a><a className="alt" href={login+'&mode=register'}>Создать аккаунт студента</a></section>:
 !data&&!err?<p role="status">Загружаем уроки…</p>:null}
 {err&&<section role="alert">{err} <a href="/speaking-check">Обновить страницу</a></section>}
 {data&&<>
 <section><strong>Отчёт для преподавателя</strong>
 <p className="note">Результаты, ошибки, тип устройства и браузер автоматически сохраняются под вашим именем. Голос и пароль в отчёт не входят. Удаление тестовых записей не удаляет отчёт.</p>
 {sync&&<p role="status">{sync}</p>}
 {sync.startsWith('Не отправлено')&&<button className="alt" onClick={()=>void flush()}>Повторить отправку</button>}</section>
 {!clips.length?<section>
 <h2>1. Запишите одну фразу</h2>
 <p>Скажите «Hello, English Room». Не называйте личные данные. Запись остановится через 3 секунды.</p>
 {rec?<button className="go red" onClick={stop}>Остановить запись</button>:<button className="go" disabled={!!busy} onClick={record}><Mic size={19}/>{sample?'Записать заново':'Начать запись'}</button>}
 <details><summary>Если микрофон недоступен</summary><p>Выберите короткую запись диктофона до 192 КБ. В отчёте будет отмечено, что микрофон браузера не проверялся.</p>
 <input aria-label="Выбрать аудио" type="file" accept="audio/*" disabled={!!busy} onChange={e=>{const f=e.target.files?.[0];if(f){const type=uploadAudioMime(f);if(type)useSample(new Blob([f],{type}),'Файл · микрофон не проверен');else {setSample(undefined);error('Формат не поддерживается. Выберите M4A, MP3, WebM, Ogg или WAV.')}}e.target.value=''}}/></details>
 {preview&&<><p>Прослушайте фразу. Если слышно плохо, запишите ещё раз.</p><audio controls src={preview} aria-label="Прослушать пробную запись"/>
 <button className="go" disabled={!!busy} onClick={save}>Сохранить для 15 уроков</button></>}
 <p className="note">Одна фраза сохранится в 15 отдельных тестовых записях. Они доступны только вам в течение 24 часов. Очистка происходит при следующем открытии диагностики. Попытки и портфолио не меняются.</p>
 </section>:ready.length<clips.length?<section>
 <h2>2. Войдите повторно</h2><p>Сохраните открытые работы в других вкладках. Кнопка завершит сеанс на этом устройстве. Войдите в тот же аккаунт, чтобы вернуться сюда.</p>
 <button className="go" disabled={!!busy} onClick={signInAgain}><RotateCcw size={18}/>Выйти и войти снова</button></section>:
 <section><h2>3. Проверьте звук</h2><p>Включите громкость. Вы услышите начало фразы из каждого урока. Если браузер остановит проверку, нажмите ▶ рядом с уроком.</p>
 <button className="go" disabled={!!busy} onClick={()=>play(ready)}><Headphones size={20}/>Проверить звук · {ready.length}</button>
 {ok>0&&<><p>Вы слышали свой голос во всех записях?</p><div className="votes">{['Да','Не во всех','Нет'].map(x=><button key={x} disabled={!!busy} aria-pressed={heard===x} onClick={()=>{hear(x);setReport('')}}>{x}</button>)}</div></>}</section>}
 <audio ref={player} playsInline preload="none"/>
 {busy&&<div className="er-running" role="status">{busy}</div>}
 <section><h2>Отчёт по урокам</h2>
 <p>{ok===lessons.length&&heard==='Да'?'Все записи воспроизведены. Вы подтвердили звук.':'Отчёт содержит результаты, ошибки и сведения о браузере. В нём нет голоса, логина и пароля.'}</p>
 <button className="alt" disabled={!!busy} onClick={download}><Download size={18}/>Скачать отчёт (.txt)</button>
 {report&&<details><summary>Показать текст отчёта</summary><textarea readOnly value={report} aria-label="Отчёт"/></details>}
 <ol>{lessons.map(l=>{
  const c=clipFor(l),out=c&&results[c.clip],problem=failures[l.id]||(out&&out!=='OK'?out:'');
  return <li key={l.id}><span>{l.n}</span><div><strong lang="en">{l.title}</strong><small className={problem?'bad':out==='OK'?'good':''}>{problem||(!c?'Не проверено':!c.reentered?'Сохранено · войдите снова':out==='OK'?'Сохранено · воспроизведено':'Восстановлено · проверьте звук')}</small></div>
  {c?.reentered&&<button aria-label={'Воспроизвести урок '+l.n} disabled={!!busy} onClick={()=>play([c])}>{out==='OK'?<CheckCircle2 size={20}/>:'▶'}</button>}</li>
 })}</ol>
 {clips.length>0&&<details><summary>Удалить тестовые записи</summary><p>Учебные записи останутся в вашем аккаунте.</p><button className="alt" disabled={!!busy} onClick={clear}>Удалить только тестовые записи</button></details>}
 </section></>}
 {!data&&err&&<button className="alt" onClick={download}>Скачать отчёт об ошибке</button>}
 </main>
}
