// Standalone large illustrations avoid enlarging a 512px atlas fragment.
export function animeForLesson(n:number){
 if(!Number.isInteger(n)||n<1||n>15)return null;
 return {file:`/illustrations/lesson-${String(n).padStart(2,'0')}-large.webp`,width:1536,height:1024};
}
