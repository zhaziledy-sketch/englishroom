import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GlossaryPlayer,type WordMedia,type WordPlayerState} from '../lib/glossary-player.ts';
class Media extends EventTarget{
 src='';currentTime=0;playbackRate=1;preservesPitch=false;ended=false;paused=true;error:MediaError|null=null;defer=false;pending:{resolve:()=>void;reject:()=>void}[]=[];
 play(){this.paused=false;this.ended=false;if(!this.defer)return Promise.resolve();return new Promise<void>((resolve,reject)=>this.pending.push({resolve,reject:()=>reject(new Error('aborted'))}));}
 pause(){this.paused=true;}
}
function fixture(){const media=new Media();const states:WordPlayerState[]=[];const player=new GlossaryPlayer(media as unknown as WordMedia,s=>states.push(s));return {media,states,player,last:()=>states.at(-1)!};}
test('word audio switches the single player, supports slower speed and preserves pitch',async()=>{
 const {media,player,last}=fixture();await player.play('one','/one.mp3',1);assert.equal(last().active,'one');assert.equal(last().loading,false);assert.equal(media.preservesPitch,true);
 await player.play('two','/two.mp3',.75);assert.equal(media.src,'/two.mp3');assert.equal(media.playbackRate,.75);assert.equal(last().active,'two');assert.equal(media.paused,false);
 await player.play('two','/two.mp3',.75);assert.equal(media.paused,true);assert.equal(last().active,null);assert.equal(media.currentTime,0);
});
test('a stopped pending play cannot bring back a stale active word',async()=>{
 const {media,player,last}=fixture();media.defer=true;const pending=player.play('one','/one.mp3',1);player.stop();media.pending[0].resolve();await pending;assert.equal(last().active,null);assert.equal(last().error,'');
});
test('a late failure for the first word cannot replace the next word state',async()=>{
 const {media,player,last}=fixture();media.defer=true;const first=player.play('one','/one.mp3',1);const second=player.play('two','/two.mp3',1);
 media.pending[0].reject();await first;assert.equal(last().active,'two');assert.equal(last().error,'');media.pending[1].resolve();await second;assert.equal(last().active,'two');assert.equal(last().loading,false);
});
test('end, playback errors and external pause reset the visible state; a failed word can retry',async()=>{
 const {media,player,last}=fixture();await player.play('one','/one.mp3',1);media.ended=true;media.dispatchEvent(new Event('ended'));assert.equal(last().active,null);
 await player.play('one','/one.mp3',1);media.error={code:2,message:'network'} as MediaError;media.dispatchEvent(new Event('error'));assert.match(last().error,/could not load/);
 media.error=null;await player.play('one','/one.mp3',1);assert.equal(last().error,'');media.pause();media.dispatchEvent(new Event('pause'));assert.equal(last().active,null);
});
test('disposing the player removes callbacks and stops audio',async()=>{
 const {media,player,states}=fixture();await player.play('one','/one.mp3',1);player.dispose();const count=states.length;media.ended=true;media.dispatchEvent(new Event('ended'));await player.play('two','/two.mp3',1);assert.equal(states.length,count);assert.equal(media.paused,true);
});
