import React from 'react';
import {BookOpen,Sparkles} from 'lucide-react';
export default function ProgramIdentity({heading=false,aboutPage=false}:{heading?:boolean;aboutPage?:boolean}){
 const Title=heading?'h1':'p';
 return <header className={'er-program-identity '+(heading?'er-program-identity-full':'')} aria-label="English Room · Interactive English Practice"><div><div className="er-program-kicker"><span className="er-brand-mark"><BookOpen size={17}/></span>YOUR ENGLISH, IN PRACTICE</div><Title className="er-program-title" aria-label="English Room · Interactive English Practice">English Room <span className="er-title-dot">·</span> <span className="er-program-subtitle">Interactive English Practice</span></Title><p className="er-program-description">A little practice. A wider world.</p></div><a className="er-about-program" href={aboutPage?'/?view=course':'/about'}><Sparkles size={16}/>{aboutPage?'Explore the lessons':'About the program'}</a></header>;
}
