import React from 'react';
import {MAX_ATTEMPTS,attemptsLeft} from '@/lib/attempt-policy';
export default function AttemptMeter({used,label='attempts'}:{used:number;label?:string}){const left=attemptsLeft(used);return <div className={'attempt-meter '+(!left?'attempt-meter-full':'')} role="status"><span><b>{used}</b> / {MAX_ATTEMPTS} {label} used</span><span>{left} remaining</span></div>}
