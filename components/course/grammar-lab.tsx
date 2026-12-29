'use client';
import {textbookUnits} from '@/lib/textbook-alignment';
import React,{useState} from 'react';
import {BookOpen,Lightbulb,CheckCircle2,RotateCcw,PenLine} from 'lucide-react';
import {grammarForLesson,grammarAttemptsFor,type GrammarTopic,type GrammarTask} from '@/lib/grammar-public';
import {attemptsLeft} from '@/lib/attempt-policy';
import type {LessonProgress} from '@/lib/learning';
import AttemptMeter from './attempt-meter';
import InlineText from './inline-text';
import {feedbackCopy} from '@/lib/feedback-copy';
type Props={lessonId:string;progress?:LessonProgress;initialTopic?:string|null;busy:boolean;onSubmit:(topicId:string,answers:number[],requestId:string)=>Promise<boolean>};
export default function GrammarLab({lessonId,progress,initialTopic,busy,onSubmit}:Props){
 const topics=grammarForLesson(lessonId);
 const [selected,setSelected]=useState(()=>topics.find(t=>t.id===initialTopic||t.extraPractice.id===initialTopic)?.id??topics[0]?.id);
 const topic=topics.find(t=>t.id===selected)??topics[0];if(!topic)return null;
 const checked=topics.reduce((n,t)=>n+[t.id,t.extraPractice.id].filter(id=>grammarAttemptsFor(progress,id).length>0).length,0);
 return <section className="grammar-lab" aria-label="Grammar rules and practice">
  <div className="c-info"><p><b>Student’s Book: {topic.code} · {textbookUnits.find(u=>u.code===topic.code)?.title}</b><br/>Book pp. {textbookUnits.find(u=>u.code===topic.code)?.printedPage}–{(textbookUnits.find(u=>u.code===topic.code)?.printedPage??0)+1} · PDF pp. {textbookUnits.find(u=>u.code===topic.code)?.pdfPage}–{(textbookUnits.find(u=>u.code===topic.code)?.pdfPage??0)+1}</p></div><div className="grammar-lab-heading"><span><BookOpen size={25}/></span><div><p className="c-eyebrow">GRAMMAR LAB</p><h2>Understand it. Build it. Use it.</h2><p className="grammar-reading-key"><strong>Bold</strong> shows a grammar form. <em>Italics</em> show an example. Choose one point for today. Study the rules and examples, then try a practice set. Each point has 12 questions and a writing task. Return to the other points later.</p></div></div>
  <div className="grammar-topic-toolbar"><label>Grammar point<select aria-label="Grammar point" disabled={busy} value={topic.id} onChange={e=>setSelected(e.target.value)}>{topics.map(t=><option key={t.id} value={t.id}>{t.code} · {t.title}</option>)}</select></label><p>{checked}/{topics.length*2} practice sets checked · 5 attempts per set</p></div>
  <GrammarPoint key={topic.id} topic={topic} progress={progress} initialTask={initialTopic} busy={busy} onSubmit={onSubmit}/>
 </section>;
}
function GrammarPoint({topic:t,progress,initialTask,busy,onSubmit}:{topic:GrammarTopic;progress?:LessonProgress;initialTask?:string|null;busy:boolean;onSubmit:Props['onSubmit']}){
 const [extended,setExtended]=useState(initialTask===t.extraPractice.id);
 const task:GrammarTask=extended?{...t.extraPractice,topicId:t.id}:{id:t.id,topicId:t.id,title:'Quick check',questions:t.questions};
 return <div className="grammar-point" id={'task-'+task.id}>
  <div className="grammar-source"><span>{t.code}</span><p>English File Elementary · grammar worksheet · PDF p. {t.source.pdfPage}</p></div>
  <h3>{t.title}</h3><p className="grammar-use"><Lightbulb size={19}/>{t.use}</p>
  <div className="grammar-rule"><h4>The rule</h4><ul>{t.rules.map(r=><li key={r}><InlineText text={r}/></li>)}</ul></div>
  <div className="grammar-deeper"><h4>Understand the details</h4>{t.deeper.map((n,i)=><article key={n.heading}><span className="grammar-note-number" aria-hidden="true">{i+1}</span><div><h5>{n.heading}</h5><p><InlineText text={n.text}/></p><div className="grammar-note-example"><span>Example</span><p lang="en"><em><InlineText text={n.example}/></em></p></div></div></article>)}</div>
  <div className="grammar-forms-wrap"><table className="grammar-forms"><caption>Form and examples</caption><thead><tr><th>Use</th><th>Pattern</th><th>Example</th></tr></thead><tbody>{t.forms.map(f=><tr key={f.label}><th scope="row">{f.label}</th><td><InlineText text={f.pattern}/></td><td lang="en"><em><InlineText text={f.example}/></em></td></tr>)}</tbody></table></div>
  <div className="grammar-watch"><h4>A common mistake</h4><p><span>Avoid</span><s lang="en">{t.mistake.wrong}</s></p><p><span>Use</span><b lang="en">{t.mistake.correct}</b></p><small><InlineText text={t.mistake.explanation}/></small></div>
  <div className="grammar-practice-heading"><div><p className="c-eyebrow">TRY IT</p><h4>Choose your practice.</h4></div><span>12 questions · 2 saved sets</span></div>
  <div className="grammar-set-picker" role="group" aria-label="Practice set">{[{extra:false,id:t.id,label:'Quick check',count:t.questions.length},{extra:true,id:t.extraPractice.id,label:'More practice',count:t.extraPractice.questions.length}].map(s=>{const a=grammarAttemptsFor(progress,s.id).at(-1);return <button key={s.id} aria-pressed={extended===s.extra} disabled={busy} onClick={()=>setExtended(s.extra)}><b>{s.label}</b><span>{s.count} questions · {a?'Latest: '+a.score+'/'+a.total:'Not checked yet'}</span></button>})}</div>
  {extended&&<p className="grammar-set-intro">Work through three short activities: build the form, repair a sentence and use the rule in context. Choose one answer per question. Check the set when all nine answers are ready.</p>}
  <GrammarPractice key={task.id} task={task} progress={progress} busy={busy} onSubmit={(answers,id)=>onSubmit(task.id,answers,id)}/>
  <div className="grammar-writing"><PenLine size={24}/><div><h4>Write it yourself.</h4><p>{t.writing}</p><p className="grammar-writing-hint">Write in your notebook. Check the verb form, word order and meaning against the rules above. This open writing task is for teacher or partner feedback; it does not use a quiz attempt.</p></div></div>
  <div className="grammar-activate"><Lightbulb size={25} aria-hidden="true"/><div><h4>Use it with a partner.</h4><p>{t.activate}</p><small>Try your own words. Your teacher gives feedback on what you say.</small></div></div>
 </div>;
}
function GrammarPractice({task:t,progress,busy,onSubmit}:{task:GrammarTask;progress?:LessonProgress;busy:boolean;onSubmit:(answers:number[],id:string)=>Promise<boolean>}){
 const history=grammarAttemptsFor(progress,t.id),prior=history.at(-1),left=attemptsLeft(history.length);
 const [answers,setAnswers]=useState(()=>prior?.answers??t.questions.map(()=>-1));
 const [shownId,setShownId]=useState<string|null>(()=>prior?.id??null);
 const [requestId,setRequestId]=useState(()=>crypto.randomUUID());const [error,setError]=useState('');const shown=history.find(a=>a.id===shownId);
 async function check(){if(!left)return;const missing=answers.flatMap((a,i)=>a<0?[i+1]:[]);if(missing.length){setError('Choose an answer for question'+(missing.length>1?'s ':' ')+missing.join(', ')+'.');return;}setError('');if(await onSubmit(answers,requestId))setShownId(requestId);}
 function retry(){if(!left)return;setAnswers(shown?.score===shown?.total?t.questions.map(()=>-1):answers.map((a,i)=>shown?.feedback[i]?.correct?a:-1));setShownId(null);setError('');setRequestId(crypto.randomUUID());}
 return <div className="grammar-practice" aria-label={t.title+' questions'}><AttemptMeter used={history.length}/>{t.questions.map((q,i)=><React.Fragment key={t.id+'-'+i}>{q.section&&q.section!==t.questions[i-1]?.section&&<h5 className="grammar-section-heading">{q.section}<span>3 questions</span></h5>}<div className="c-question-card"><fieldset className={'c-question '+(shown?(shown.feedback[i].correct?'is-correct':'needs-work'):'')}><legend><span>{i+1}</span>{q.prompt}</legend>{q.options.map((option,j)=><label key={j} className={answers[i]===j?'chosen':''}><input type="radio" name={t.id+'-'+i} disabled={busy||!!shown||!left} checked={answers[i]===j} onChange={()=>{setAnswers(a=>a.map((v,k)=>i===k?j:v));setError('')}}/><span>{option}</span></label>)}{shown&&<div className="c-feedback"><strong>{shown.feedback[i].correct?'Correct.':'Review this pattern.'}</strong> <InlineText text={feedbackCopy(shown.feedback[i].why)}/>{!shown.feedback[i].correct&&<p><b>Your answer:</b> {q.options[shown.answers[i]]}<br/><b>Model answer:</b> {shown.feedback[i].expected}</p>}</div>}</fieldset></div></React.Fragment>)}
 {error&&<p className="c-validation" role="alert">{error}</p>}{shown?<div className="c-result"><div><CheckCircle2 size={24}/><span><strong>{shown.score}/{shown.total} correct</strong><small>Grammar practice with rules · saved to your progress</small></span></div>{left>0&&<button className="c-btn c-outline" disabled={busy} onClick={retry}><RotateCcw size={16}/>{shown.score===shown.total?'Practise again':'Work on mistakes'} · {left} left</button>}</div>:left>0&&<button className="c-btn c-primary" disabled={busy} onClick={check}>{busy?'Saving…':'Check grammar answers'}</button>}{!left&&<p className="attempt-limit-note">All 5 attempts used for this practice set. Your answers and explanations stay available. Discuss the pattern with your teacher.</p>}{!!history.length&&<details className="c-history"><summary>Grammar attempt history · {history.length}/5</summary>{history.map((a,i)=><p key={a.id}>Attempt {i+1}: {a.score}/{a.total} · {new Date(a.created).toLocaleDateString('en-GB')}</p>)}</details>}</div>;
}
