export type WordPlayerState={active:string|null;loading:boolean;error:string};
export const emptyWordPlayer=():WordPlayerState=>({active:null,loading:false,error:''});
export type WordMedia=Pick<HTMLAudioElement,'src'|'currentTime'|'playbackRate'|'preservesPitch'|'ended'|'paused'|'error'|'play'|'pause'|'addEventListener'|'removeEventListener'>;
export class GlossaryPlayer{
 private run=0;private disposed=false;private state=emptyWordPlayer();
 private ended=()=>{if(this.media.ended&&this.state.active){this.run++;this.update(emptyWordPlayer());}};
 private paused=()=>{if(this.media.paused&&this.state.active){this.run++;this.update(emptyWordPlayer());}};
 private failed=()=>{if(this.media.error&&this.state.active){this.run++;this.media.pause();this.update({active:null,loading:false,error:'The pronunciation could not load. Check your connection and press Listen again.'});}};
 private media:WordMedia;private notify:(s:WordPlayerState)=>void;
 constructor(media:WordMedia,notify:(s:WordPlayerState)=>void){this.media=media;this.notify=notify;media.addEventListener('ended',this.ended);media.addEventListener('pause',this.paused);media.addEventListener('error',this.failed);}
 private update(s:WordPlayerState){this.state=s;if(!this.disposed)this.notify(s);}
 stop(){this.run++;this.media.pause();this.media.currentTime=0;this.update(emptyWordPlayer());}
 async play(id:string,file:string,rate:number){
  if(this.disposed)return;if(this.state.active===id){this.stop();return;}
  const run=++this.run;this.media.pause();this.update({active:id,loading:true,error:''});this.media.src=file;this.media.currentTime=0;this.media.playbackRate=rate;this.media.preservesPitch=true;
  try{await this.media.play();if(run===this.run&&!this.disposed)this.update({active:id,loading:false,error:''});}
  catch{if(run===this.run&&!this.disposed)this.update({active:null,loading:false,error:'Audio could not start. Press Listen again to retry.'});}
 }
 dispose(){this.disposed=true;this.run++;this.media.removeEventListener('ended',this.ended);this.media.removeEventListener('pause',this.paused);this.media.removeEventListener('error',this.failed);this.media.pause();}
}
