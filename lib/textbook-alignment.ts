import alignment from './textbook-alignment.json' with {type:'json'};
export const textbook=alignment;
export const textbookUnits=alignment.units;
export function textbookForLesson(id:string){return textbookUnits.filter(u=>u.lessonId===id);}
export function textbookTitle(id:string){return (alignment.lessonTitles as Record<string,string>)[id];}
