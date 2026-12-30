'use client';
import {useEffect,useState} from 'react';
import {House,BookOpen,Headphones,Mic,ArrowUpRight,ArrowRight,ChartNoAxesColumn,UserRound,Flame,Star,Trophy,Target,RotateCcw,GraduationCap,ChevronsRight} from 'lucide-react';
import {dashboardStats} from '@/lib/dashboard';
import type {Progress} from '@/lib/learning';
import type {ProgressLesson} from '@/lib/progress-summary';
import {readBookmark,resumePoint} from '@/lib/resume';
import './dashboard.css';

const sections=[
 {label:'Home',icon:House,links:[['home','Home']]},
 {label:'Learn',icon:BookOpen,links:[['course','All lessons'],['journey','Adventure map'],['final','Tests & certificate'],['references','Reading sources']]},
 {label:'Practice',icon:Target,links:[['review','Smart review'],['mistakes','My mistakes'],['glossary','Glossary']]},
 {label:'Progress',icon:ChartNoAxesColumn,links:[['progress','My progress'],['portfolio','My portfolio']]},
 {label:'Profile',icon:UserRound,links:[['account','My profile'],['writing-inbox','Writing inbox']]}
];
type Navigation={view:string;go:(v:string)=>void;teacher:boolean};
export function MainNav({view,go,teacher,started,name}:Navigation & {started:number;name:string}){
 return <aside className="er-rail"><button className="er-logo" onClick={()=>go('home')}><BookOpen/><span>English Room<small>Interactive English Practice</small></span></button>
 <nav aria-label="Main">{sections.map(({label,links,icon:Icon})=><button key={label} aria-current={links.some(([v])=>v===view)?'page':undefined} onClick={()=>go(links[0][0])}><Icon size={21}/>{label}</button>)}</nav>
 <div className="er-rail-foot">{teacher&&<a href="/classroom"><GraduationCap/> Teach a lesson</a>}
 <p>Elementary · A1–A2</p><progress value={started} max={15} aria-label="Lessons started"/><small>{started} of 15 lessons started</small>
 <button onClick={()=>go('account')}><b>{name.slice(0,1).toUpperCase()}</b>{name}</button></div></aside>
}
export function SubNav({view,go,teacher}:Navigation){
 const links=sections.find(s=>s.links.some(([v])=>v===view))?.links;
 if(!links||links.length<2)return null;
 return <div className="er-sub">{links.map(([id,label])=>id==='writing-inbox'&&!teacher?null:<button key={id} aria-current={view===id?'page':undefined} onClick={()=>go(id)}>{label}</button>)}{teacher&&links.some(([id])=>id==='writing-inbox')&&<a href="/speaking-reports">Speaking reports</a>}{view==='account'&&<a href="/about">About the program</a>}</div>
}
const stages=['Get ready','Reading','Language focus','Listening','Practice','Speaking','Writing','New situation'];
const minutes=[4,8,5,7,7,10,6,3];
type Props={course:ProgressLesson[];progress:Progress;learnerId:string;name:string;due:number;go:(view:string)=>void;open:(id:string,task?:string)=>void};
export default function Dashboard({course,progress,learnerId,name,due,go,open}:Props){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(t)},[]);
 const {report,today,streak,xp,badges,skills,voices}=dashboardStats(course,progress,now);
 const {lesson,task,stage,started}=resumePoint(course,progress,readBookmark(learnerId));
 const current=report.lessons.find(s=>s.lesson.id===lesson.id)!;
 const hour=now.getHours(),greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 const number=String(lesson.n).padStart(2,'0');
 const daily=course[(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)%course.length];
 const [goal,setGoal]=useState(()=>{try{return [1,3,5].find(n=>n===Number(localStorage.getItem('goal-'+learnerId)))??3}catch{return 3}});
 const earned=badges.filter(b=>b.earned);
 return <div className="er-dash">
  <header><div><p>ENGLISH ROOM · INTERACTIVE ENGLISH PRACTICE</p><h1>{greeting}, {name.trim().split(/\s+/)[0]}!</h1></div>
  <div className="er-tally"><span><Flame/>{streak} {streak===1?'day':'days'}</span><span title="10 XP for each core task checked for the first time"><Star/>{xp} XP</span><span><Trophy/>{earned.length} {earned.length===1?'badge':'badges'}</span></div></header>
  <div className="er-focus">
   <section className="er-next">
    <div><small>LESSON {number} / 15</small><h2>{lesson.title}</h2><p>{stages[stage]} · about {minutes[stage]} min</p>
    <div className="er-meter"><progress value={current.checked} max={current.total} aria-label="Lesson progress"/><b>{current.percent}%</b></div>
    <button onClick={()=>open(lesson.id,task)}>{started?'Continue learning':'Start lesson one'} <ArrowRight size={18}/></button></div>
    <img src={'/illustrations/lesson-'+number+'-large.webp'} alt="" fetchPriority="high"/>
   </section>
   <section className="er-goal"><h2>Today’s goal</h2>
    <div className="er-ring" style={{background:'conic-gradient(#138377 '+Math.min(today/goal,1)*360+'deg,#e6f1ef 0)'}}><div><b>{today}/{goal}</b><span>activities</span></div></div>
    <p>{today>=goal?'Goal reached. Great work!':'Finish '+(goal-today)+' more to reach your goal.'}</p>
    <div aria-label="Daily target" role="group">{[1,3,5].map(n=><button key={n} aria-pressed={goal===n} onClick={()=>{setGoal(n);try{localStorage.setItem('goal-'+learnerId,String(n))}catch{}}}>{n}</button>)}</div>
   </section>
  </div>
  <div className="er-section"><h2>Quick practice</h2><button onClick={()=>go('course')}>All lessons <ChevronsRight size={17}/></button></div>
  <div className="er-quick">
   <button onClick={()=>go('review')}><RotateCcw/><span>Smart review<small>{due?due+' ready to review':'See your review schedule'}</small></span><ArrowUpRight/></button>
   <button onClick={()=>open(daily.id,'listening')}><Headphones/><span>Daily listening<small>Lesson {daily.n} · 7 min</small></span><ArrowUpRight/></button>
   <button onClick={()=>open(daily.id,'speaking')}><Mic/><span>Speaking challenge<small>Lesson {daily.n} · 10 min</small></span><ArrowUpRight/></button>
  </div>
  <div className="er-section"><h2>My progress</h2><button onClick={()=>go('progress')}>View details <ArrowRight size={16}/></button></div>
  <section className="er-skills">{skills.filter(s=>!['Practice','Transfer'].includes(s.name)).map(s=><div key={s.name}><b>{s.name}</b><span>{s.name==='Speaking'?voices+' saved · ungraded':s.total?Math.round(100*s.points/s.total)+'%':'Not checked yet'}</span>{s.total>0&&<progress value={s.points} max={s.total} aria-label={s.name}/>}</div>)}</section>
  <details className="er-awards"><summary>Achievements · {earned.length} of {badges.length}</summary><p>Earn 10 XP per new core task. Daily activity counts distinct tasks, checks, recordings and reviews. Repeating the same task today counts once.</p>{badges.map(b=><span key={b.title}>{b.earned?'✓ ':'○ '}{b.title}</span>)}</details>
 </div>
}
