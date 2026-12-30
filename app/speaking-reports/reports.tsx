'use client';
import {useEffect,useState} from 'react';
import {ChevronLeft,RefreshCw,AudioLines,ChevronDown} from 'lucide-react';

type Report={run:string;name:string;username:string;updated:number;source:string;device:string;heard:string;errors:string[];
 rows:{id:string;saved:boolean;restored:boolean;played:boolean;issue:string}[]};
type List={total:number;reports:Report[];titles:Record<string,string>};
export default function Reports(){
 const [list,setList]=useState<List>(),[q,query]=useState(''),[onlyErrors,filter]=useState(false);
 const [offset,move]=useState(0),[tick,refresh]=useState(0),[err,error]=useState(''),[busy,loading]=useState(true);
 useEffect(()=>{
  const ac=new AbortController();
  async function read(){
   try{
    const res=await fetch('/api/speaking-reports?'+new URLSearchParams({q,offset:String(offset),issues:onlyErrors?'1':'0'}),{cache:'no-store',signal:ac.signal});
    if(res.status===401||res.status===403){setList(undefined);location.reload();return}
    if(!res.ok)throw Error();
    const value=await res.json() as List;
    if(!ac.signal.aborted){setList(value);error('')}
   }catch{if(!ac.signal.aborted)error('Не удалось обновить отчёты. Проверьте подключение.')}
   finally{if(!ac.signal.aborted)loading(false)}
  }
  loading(true);
  const delay=setTimeout(read,250);
  const timer=setInterval(()=>{if(!document.hidden)void read()},30000);
  return()=>{ac.abort();clearTimeout(delay);clearInterval(timer)}
 },[q,onlyErrors,offset,tick]);
 return <main className="voice-inbox" lang="ru">
 <header><a href="/?view=account"><ChevronLeft size={18}/>English Room</a><a href="/classroom">Teacher Workspace</a></header>
 <div className="vi-cover"><AudioLines size={32}/><div><small>КАБИНЕТ ПРЕПОДАВАТЕЛЯ</small><h1>Диагностика Speaking</h1></div></div>
 <section className="vi-tools">
 <label>Найти отчёт<input type="search" value={q} onChange={e=>{query(e.target.value);move(0)}} placeholder="Имя, логин, iPhone, Android…"/></label>
 <div><button aria-pressed={onlyErrors} onClick={()=>{filter(!onlyErrors);move(0)}}>Только с ошибками</button>
 <button onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/>Обновить</button></div>
 <p role="status">{busy?'Обновляем…':'Отчётов: '+(list?.total??0)} · Автообновление каждые 30 секунд</p>
 {err&&<p role="alert">{err}</p>}</section>
 {list&&!list.total&&!busy&&<article>{q||onlyErrors?'По этим условиям отчётов нет.':'Пока нет отчётов. Новые результаты появятся здесь после запуска диагностики студентом.'} <a href="/speaking-check">Открыть диагностику</a></article>}
 {list?.reports.map(r=>{
  const total=r.rows.length;
  const counts=[r.rows.filter(x=>x.saved).length,r.rows.filter(x=>x.restored).length,r.rows.filter(x=>x.played).length];
  const sound=r.heard==='Нет'||r.heard==='Не во всех';
  const problem=sound||r.errors.length>0||r.rows.some(x=>x.issue);
  const done=counts[2]===total&&r.heard==='Да';
  return <article key={r.run}><details>
   <summary><div className="vi-line"><strong>{r.name}</strong><ChevronDown size={19}/></div>
   <p>@{r.username} · {new Date(r.updated).toLocaleString('ru-RU')}</p>
   <p>{r.device} · {r.source||'Источник не определён'}</p>
   <b className={problem?'warn':done?'fine':''}>{sound?'Есть проблема со звуком':problem?(done?'Пройдено после ошибок':'Обнаружены ошибки'):done?'Проверка пройдена':counts[2]===total?'Ожидаем подтверждение звука':'Проверка не завершена'}</b>
   <div className="vi-grid">{['Сохранено','После входа','Плеер'].map((title,i)=><span key={title}>{title}<strong>{counts[i]}/{total}</strong></span>)}</div>
   <p>Студент слышит голос: {r.heard||'нет ответа'}</p>
   </summary>
   {r.errors.length>0&&<div className="vi-errors"><strong>Ошибки за время проверки</strong><ul>{r.errors.map((msg,i)=><li key={i}>{msg}</li>)}</ul></div>}
   <h2>Последний результат по урокам</h2>
   {r.rows.map((row,i)=><div className="vi-row" key={row.id}><span>{i+1}. {list.titles[row.id]||row.id}</span>
    <b className={row.issue?'warn':row.played?'fine':''}>{row.issue||(!row.saved?'Не сохранено':!row.restored?'Сохранено · нужен вход':row.played?'Воспроизведено':'Восстановлено · звук не проверен')}</b></div>)}
  </details></article>
 })}
 {list&&(offset>0||list.total>20)&&<footer><button disabled={!offset} onClick={()=>move(offset-20)}>Назад</button>
 {offset+1}–{Math.min(offset+20,list.total)} из {list.total}
 <button disabled={offset+20>=list.total} onClick={()=>move(offset+20)}>Далее</button></footer>}
 </main>
}
