'use client';
import {voiceDraft} from '@/lib/voice-drafts';
import React,{useEffect,useRef,useState} from 'react';
import {Mic,Square,Download,Save} from 'lucide-react';
import {audioMime,uploadAudioMime,MAX_RECORDING_BYTES,type SpeakingRecording} from '@/lib/speaking-recordings';
type Draft={blob:Blob;url:string;id:string;duration:number;role:string};
export default function SpeakingRecorder({learnerId,lessonId,taskId,role='solo',onSaved}:{learnerId:string;lessonId:string;taskId:string;role?:string;onSaved:()=>void}){
 const [draft,setDraft]=useState<Draft|null>(null),[recording,setRecording]=useState(false),[pending,setPending]=useState(false),[saving,setSaving]=useState(false),[seconds,setSeconds]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState(''),[saved,setSaved]=useState<SpeakingRecording[]>([]);
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timer=useRef<ReturnType<typeof setInterval>|null>(null),mounted=useRef(true),urlRef=useRef(''),operation=useRef(false),active=useRef(false);
 const draftKey=JSON.stringify([learnerId,lessonId,taskId]);
 const [deviceAudio,setDeviceAudio]=useState(false),[direct,setDirect]=useState(true);
 useEffect(()=>{const supported=!!navigator.mediaDevices?.getUserMedia&&typeof MediaRecorder!=='undefined';setDirect(supported);setDeviceAudio(!supported)},[]);
 const [finishing,setFinishing]=useState(false);
 const [local,setLocal]=useState(false);
 useEffect(()=>{
  let current=true;
  voiceDraft(draftKey).then(d=>{
   if(!current||!d||urlRef.current)return;
   urlRef.current=URL.createObjectURL(d.blob);setDraft({...d,url:urlRef.current});
   setLocal(true);setNotice('Recovered your recording from this device. Listen before saving.');
  }).catch(()=>{});
  return ()=>{current=false};
 },[draftKey]);
 useEffect(()=>{
  function warn(e:BeforeUnloadEvent){if(recording||(draft&&!local&&!saved.some(r=>r.id===draft.id))){e.preventDefault();e.returnValue=true}}
  window.addEventListener('beforeunload',warn);
  return ()=>window.removeEventListener('beforeunload',warn);
 },[recording,draft,local,saved]);
 function release(){stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(timer.current){clearInterval(timer.current);timer.current=null;}}
 function stop(){
  if(recorder.current?.state!=='recording')return;
  setFinishing(true);
  recorder.current.stop();
  release();
 }
 useEffect(()=>{
  function onHide(){if(document.hidden)stop();}
  document.addEventListener('visibilitychange',onHide);
  return ()=>document.removeEventListener('visibilitychange',onHide);
 },[]);
 useEffect(()=>{mounted.current=true;fetch('/api/speaking?lesson='+lessonId,{cache:'no-store'}).then(async r=>{const j=await r.json() as {error?:string;recordings:SpeakingRecording[]};if(!r.ok)throw new Error(j.error??'Could not load recordings.');if(mounted.current)setSaved(current=>current.length>j.recordings.length?current:j.recordings)}).catch(e=>{if(mounted.current)setError(e.message)});return()=>{mounted.current=false;if(recorder.current?.state==='recording')recorder.current.stop();release();if(urlRef.current)URL.revokeObjectURL(urlRef.current)}},[lessonId]);
 function useBlob(blob:Blob,duration:number){
 const item={blob,id:crypto.randomUUID(),duration,role};
 if(mounted.current)setLocal(false);
 voiceDraft(draftKey,item).then(()=>{if(mounted.current)setLocal(true)}).catch(()=>{if(mounted.current)setError('Device storage unavailable. Download or save before leaving.')});
 if(!mounted.current)return;
 if(urlRef.current)URL.revokeObjectURL(urlRef.current);urlRef.current=URL.createObjectURL(blob);setDraft({...item,url:urlRef.current});setNotice('Ready to listen. Save to your course account or download a copy.');}
 async function start(){if(operation.current||active.current||saving)return;operation.current=true;setPending(true);setError('');setNotice('');try{if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('Recording is unavailable in this browser. Use a recent Chrome, Edge or Safari, or upload an audio file below.');const media=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current||document.hidden){media.getTracks().forEach(t=>t.stop());if(mounted.current)setNotice('Return to this page and start recording again.');return;}stream.current=media;const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(m=>MediaRecorder.isTypeSupported(m));let mr:MediaRecorder;
 try{mr=new MediaRecorder(media,{audioBitsPerSecond:48000,...(mime?{mimeType:mime}:{})})}
 catch{mr=new MediaRecorder(media)}recorder.current=mr;const chunks:BlobPart[]=[];let bytes=0;const started=Date.now();mr.ondataavailable=e=>{if(e.data.size){chunks.push(e.data);bytes+=e.data.size;if(bytes>=MAX_RECORDING_BYTES&&mr.state==='recording')stop();}};mr.onerror=()=>{release();active.current=false;setFinishing(false);if(mounted.current){setRecording(false);setError('Recording stopped unexpectedly. Try again or upload an audio file.')}};mr.onstop=()=>{release();active.current=false;if(mounted.current){setRecording(false);setFinishing(false)}const blob=new Blob(chunks,{type:(chunks[0] instanceof Blob && audioMime(chunks[0].type)) || audioMime(mr.mimeType) || mime || 'audio/webm'});if(!blob.size||blob.size>MAX_RECORDING_BYTES){setError('Recording was empty or larger than 4 MB. Please record a shorter answer.');return;}useBlob(blob,Math.min(180,Math.round((Date.now()-started)/1000)));};mr.start(500);active.current=true;setSeconds(0);setRecording(true);timer.current=setInterval(()=>{const n=Math.floor((Date.now()-started)/1000);setSeconds(n);if(n>=180)stop();},250);}catch(e){release();setDeviceAudio(true);setError((e as DOMException).name==='NotFoundError'?'No microphone was found. Connect a microphone or upload an audio file below.':(e as DOMException).name==='NotAllowedError'?'Microphone access was not allowed. Enable it in your browser and try again, or upload an audio file.':(e as Error).message)}finally{operation.current=false;if(mounted.current)setPending(false)}}
 async function save(){if(!draft||saving||active.current||operation.current)return;setSaving(true);setError('');setNotice('');try{const form=new FormData();form.set('lesson',lessonId);form.set('task',taskId);form.set('role',draft.role);form.set('id',draft.id);form.set('duration',String(draft.duration));form.set('audio',draft.blob,'response');const r=await fetch('/api/speaking',{method:'POST',body:form});const j=await r.json() as {error?:string;recordings:SpeakingRecording[]};if(!r.ok)throw new Error(j.error??'Could not load recordings.');setSaved(j.recordings);void voiceDraft(draftKey,null,draft.id).catch(()=>{});setNotice('Recording saved to your course account. It will be available when you return.');onSaved();}catch(e){setError((e as Error).message)}finally{setSaving(false)}}
 async function upload(file?:File){setError('');if(!file)return;const mime=uploadAudioMime(file);if(file.size>MAX_RECORDING_BYTES||!file.size||!mime){setError('Choose WebM, Ogg, M4A, MP3 or WAV audio, up to 4 MB.');return;}useBlob(new Blob([file],{type:mime}),0);}
 const recordings=saved.filter(r=>r.taskId===taskId),alreadySaved=!!draft&&saved.some(r=>r.id===draft.id);const extension=draft?.blob.type.includes('mp4')?'m4a':draft?.blob.type.includes('ogg')?'ogg':draft?.blob.type.includes('wav')?'wav':draft?.blob.type.includes('mpeg')?'mp3':'webm';
 return <section className="speaking-recorder" aria-label="Record your speaking answer"><p className="c-eyebrow">YOUR VOICE · THIS TASK</p><h3>Record your answer</h3><p>Speak about the task above. You can record up to 3 minutes. Listen, then save your answer or try again. To sync to your account, choose <b>Save recording</b>. Saved audio is private to your course account.</p>{deviceAudio&&<div className="c-info"><label className="c-field" style={{minWidth:0}}>Record with your phone if prompted, then tap Save recording. If a file picker opens, choose a saved voice memo.<input type="file" capture="user" accept="audio/*" disabled={recording||pending||saving} onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/></label></div>}<div className="c-actions">{recording?<button className="c-btn c-primary recording-active" disabled={finishing} onClick={stop}><Square size={18}/>Stop recording · {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</button>:direct&&<button className="c-btn c-primary" disabled={pending||saving} onClick={start}><Mic size={18}/>{pending?'Opening microphone…':draft?'Record again':'Start recording'}</button>}</div><p role="status">{finishing?'Preparing your audio…':recording?'Microphone is recording. Stay on this page and tap Stop when you finish.':notice}</p>{draft&&<div className="recording-draft">{!alreadySaved&&<button className="c-text-link" disabled={saving||recording||pending} onClick={async()=>{
 try{await voiceDraft(draftKey,null,draft.id);URL.revokeObjectURL(draft.url);urlRef.current='';setDraft(null);setLocal(false);setNotice('Draft removed.')}catch{setError('Could not remove the local copy.')}
 }}>Discard draft</button>}<p>Recorded role: {draft.role}</p><audio controls preload="metadata" src={draft.url} aria-label="Listen to your new recording"/><div className="c-actions"><button className="c-btn c-primary" disabled={recording||pending||saving||alreadySaved} onClick={save}><Save size={17}/>{saving?'Saving audio…':alreadySaved?'Recording saved':'Save recording'}</button><a className="c-btn c-outline" href={draft.url} download={lessonId+'-speaking.'+extension}><Download size={17}/>Download my recording</a></div><p>{alreadySaved?'Saved online.':local?'Draft on this device. A new recording replaces it.':'Download a copy before leaving.'}</p></div>}<label className="c-field">Or upload your recorded answer (up to 4 MB)<input type="file" accept="audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav,audio/x-wav" disabled={recording||pending||saving} onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/></label>{error&&<p className="c-validation" role="alert">{error}</p>}<h4>My saved recordings for this task ({recordings.length})</h4>{recordings.length===0?<p>No saved audio yet.</p>:recordings.map((r,i)=><article className="saved-recording" key={r.id}><b>Recording {i+1} · Role {r.role}</b><span>{new Date(r.created).toLocaleString('en-GB')}{r.duration>0?' · '+r.duration+' seconds':''}</span><audio controls preload="none" src={'/api/speaking?lesson='+lessonId+'&id='+r.id} aria-label={'Play saved recording '+(i+1)}/><a className="c-inline-btn" href={'/api/speaking?lesson='+lessonId+'&id='+r.id+'&download=1'}>Download saved recording {i+1}</a></article>)}<p className="c-muted">Up to 20 saved recordings per lesson. Audio is saved as speaking practice; it does not automatically receive a speaking score.</p><a className="c-inline-btn" href="/speaking-check">Check microphone and playback</a></section>;
}
