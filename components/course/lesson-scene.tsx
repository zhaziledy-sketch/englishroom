'use client';
import React from 'react';
import {Pause,Play,MessageCircle} from 'lucide-react';
import {sceneForLesson,momentForLesson} from '@/lib/lesson-scenes';
import {animeForLesson} from '@/lib/lesson-anime';
import './lesson-scene.css';
export default function LessonScene({lessonNumber,playing,onToggle}:{lessonNumber:number;playing:boolean;onToggle:()=>void}){
 const scene=sceneForLesson(lessonNumber),art=animeForLesson(lessonNumber),moment=momentForLesson(lessonNumber);if(!scene||!art||!moment)return null;
 return <section className={'lesson-scene ls-theme-'+scene.colour} data-playing={playing?'true':'false'} aria-label="Your club moment">
  <div className="ls-description"><span className="ls-eyebrow"><MessageCircle size={16}/>Your club moment</span><p className="ls-quote" lang="en">“{moment.line}”</p><p className="ls-cue">{moment.prompt}</p></div>
  <div className="ls-anime-window"><img className="ls-anime-illustration" src={art.file} alt={'University club friends. '+scene.caption} width={art.width} height={art.height} decoding="async" fetchPriority="high"/></div>
  <button type="button" className="ls-motion" onClick={onToggle} aria-pressed={!playing}>{playing?<Pause size={15}/>:<Play size={15}/>} {playing?'Pause animation':'Play animation'}</button>
 </section>;
}
