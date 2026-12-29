'use client';
import ProgramIdentity from '@/components/branding/program-identity';
import {useState} from 'react';
import {BookOpen,GraduationCap} from 'lucide-react';
import text from '@/lib/program-annotation.json';
import {UniversityHeader,AuthorCredits} from '@/components/branding/university';
export default function ProgramAnnotation(){
 const [language,setLanguage]=useState<keyof typeof text>('en'),t=text[language];
 return <main className="program-page er-program-page"><a className="program-home" href="/">English Room</a><ProgramIdentity aboutPage/><UniversityHeader/><header className="program-header"><span className="c-eyebrow">ENGLISH ROOM · ELEMENTARY</span><h1>{t.title}</h1><p>{t.subtitle}</p></header><nav className="program-languages" aria-label="Annotation language">{(Object.keys(text) as (keyof typeof text)[]).map(l=><button key={l} type="button" lang={l} aria-pressed={language===l} onClick={()=>setLanguage(l)}>{text[l].language}</button>)}</nav><article className="program-annotation" lang={language} aria-label={t.abstractLabel}><h2><BookOpen size={24} aria-hidden="true"/>{t.abstractLabel}</h2>{t.paragraphs.map(p=><p key={p}>{p}</p>)}<dl className="program-facts"><div><dt>{t.audienceLabel}</dt><dd>{t.audience}</dd></div><div><dt>{t.aimLabel}</dt><dd>{t.aim}</dd></div><div><dt>{t.formatLabel}</dt><dd>{t.format}</dd></div></dl><h2><GraduationCap size={24} aria-hidden="true"/>{t.outcomesLabel}</h2><ul>{t.outcomes.map(o=><li key={o}>{o}</li>)}</ul><p className="program-keywords"><b>{t.keywordsLabel}:</b> {t.keywords}</p><div className="c-actions"><a className="c-btn c-primary" href="/?view=course">{t.start}</a><a className="c-btn c-outline" href="/">{t.back}</a></div></article><AuthorCredits/></main>
}
