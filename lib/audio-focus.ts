// A glossary word and a lesson recording should never compete for attention.
export function pauseOtherAudio(active?:HTMLAudioElement){if(typeof document==='undefined')return;document.querySelectorAll('audio').forEach(a=>{if(a!==active)a.pause();});}
