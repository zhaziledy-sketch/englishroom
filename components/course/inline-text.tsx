import React from 'react';
import {inlineParts} from '../../lib/inline-format.ts';
export default function InlineText({text}:{text:string}){
 return <span className="grammar-rich-text">{inlineParts(text).map((part,i)=>part.kind==='strong'?<strong key={i}>{part.text}</strong>:part.kind==='em'?<em key={i}>{part.text}</em>:<React.Fragment key={i}>{part.text}</React.Fragment>)}</span>;
}
