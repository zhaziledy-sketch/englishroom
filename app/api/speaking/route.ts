import {checkList,checkClip,writeCheck,deleteChecks} from '@/lib/runtime/speaking-check';
import {saveVoice,loadVoice} from '@/lib/runtime/voice-storage';
import {audioByteRange} from '@/lib/audio-range';
import {recordingStorage,recordingsConfigured} from '@/lib/runtime/blob-storage';
import {identity,profile} from '@/lib/learner-profile';
import {db,fail} from '@/lib/server';
import {course} from '@/lib/course';
import {freshLesson,type Progress} from '@/lib/learning';
import {audioMime,audioHeader,recordingTask,MAX_RECORDING_BYTES,MAX_RECORDINGS,UUID,type SpeakingRecording} from '@/lib/speaking-recordings';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});
function error(e:unknown){const x=e as {message?:string;status?:number};return json({error:x.status?x.message:'Could not save the recording. Your audio is still available on this page; try again or download it.'},x.status??500);}
async function serveRecording(req:Request,head=false){try{const u=await identity(),row=await profile(u.userId),p:Progress=JSON.parse(row.draft),url=new URL(req.url),lessonId=url.searchParams.get('lesson')??'',id=url.searchParams.get('id');const diagnostic=url.searchParams.get('diagnostic')==='1';
if(diagnostic&&!id)return json(await checkList(row.id));
if(!course.some(l=>l.id===lessonId))fail('Lesson not found.',404);const recordings=p.lessons[lessonId]?.speakingRecordings??[];if(!id)return json({recordings});const record=diagnostic?await checkClip(row.id,lessonId,id):recordings.find(r=>r.id===id);if(!record)fail('Recording not found.',404);if(record.storage!=='course'&&!recordingsConfigured())fail('Audio storage is not connected yet.',503);const key='speaking/'+row.id+'/'+lessonId+'/'+record.id,meta=record.storage==='course'?{size:record.size}:await recordingStorage.head(key);if(!meta)fail('Recording not found.',404);const range=audioByteRange(req.headers.get('range'),meta.size);if(range==='invalid')return new Response(null,{status:416,headers:{...headers,'Accept-Ranges':'bytes','Content-Range':'bytes */'+meta.size}});const ext=record.mime==='audio/mp4'?'m4a':record.mime==='audio/mpeg'?'mp3':record.mime.includes('wav')?'wav':record.mime.split('/')[1];const responseHeaders={...headers,'Accept-Ranges':'bytes','Content-Type':record.mime,'Content-Length':String(range?range.length:meta.size),'Content-Disposition':(url.searchParams.has('download')?'attachment':'inline')+'; filename="'+lessonId+'-'+record.id+'.'+ext+'"',...(range?{'Content-Range':`bytes ${range.offset}-${range.offset+range.length-1}/${meta.size}`}:{})};if(head)return new Response(null,{status:range?206:200,headers:responseHeaders});const file=record.storage==='course'?await loadVoice(row.id,lessonId,record.id,record.size,range||undefined):await recordingStorage.get(key,range?{range}:undefined);if(!file)fail('Recording not found.',404);return new Response(file.body,{status:range?206:200,headers:responseHeaders});}catch(e){return error(e);}}
export async function GET(req:Request){return serveRecording(req);}
export async function HEAD(req:Request){return serveRecording(req,true);}

export async function POST(req:Request){try{const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)fail('This request source is not allowed.',403);if(Number(req.headers.get('content-length'))>MAX_RECORDING_BYTES+65536)fail('Audio must be smaller than 4 MB.',413);const body=await req.arrayBuffer();if(body.byteLength>MAX_RECORDING_BYTES+65536)fail('Audio must be smaller than 4 MB.',413);const form=await new Request(req.url,{method:'POST',headers:{'content-type':req.headers.get('content-type')??''},body}).formData();const lessonId=String(form.get('lesson')??''),taskId=String(form.get('task')??''),id=String(form.get('id')??''),role=String(form.get('role')??''),duration=Number(form.get('duration'));const lesson=course.find(l=>l.id===lessonId);if(!lesson||!recordingTask(lesson,taskId)||!UUID.test(id)||!['A','B','C','solo'].includes(role)||!Number.isFinite(duration)||duration<0||duration>185)fail('Check the recording and task.');const file=form.get('audio');if(!(file instanceof File)||file.size===0||file.size>MAX_RECORDING_BYTES)fail('Choose an audio recording smaller than 4 MB.');const mime=audioMime(file.type);if(!mime)fail('Use WebM, Ogg, M4A, MP3 or WAV audio.');const bytes=new Uint8Array(await file.arrayBuffer());if(!audioHeader(bytes,mime))fail('This file does not match its audio format.');const u=await identity();if(new URL(req.url).searchParams.get('diagnostic')==='1'){
  const row=await profile(u.userId);
  await writeCheck(row.id,lessonId,id,mime,bytes);
  return json({saved:true});
}
const useCourse=!recordingsConfigured();const record:SpeakingRecording={storage:useCourse?'course':'blob',id,taskId,role,mime,size:file.size,created:Date.now(),duration};let uploaded=false;for(let i=0;i<3;i++){const row=await profile(u.userId),p:Progress=JSON.parse(row.draft),lp=p.lessons[lessonId]??freshLesson(),saved=lp.speakingRecordings??[];if(saved.some(r=>r.id===id))return json({recordings:saved});if(saved.length>=MAX_RECORDINGS)fail('This lesson already has 20 saved recordings. You can still download your new recording.');if(!useCourse&&!uploaded){await recordingStorage.put('speaking/'+row.id+'/'+lessonId+'/'+id,bytes,{httpMetadata:{contentType:mime}});uploaded=true;}lp.speakingRecordings=[...saved,record];p.lessons[lessonId]=lp;p.revision++;const update=db().prepare('UPDATE members SET draft=? WHERE id=? AND draft=?').bind(JSON.stringify(p),row.id,row.draft);const result=useCourse?await saveVoice(update,row.id,lessonId,id,bytes):await update.run();if(result.meta.changes)return json({recordings:lp.speakingRecordings});}fail('Your record changed in another tab. Try saving again.',409);}catch(e){return error(e);}}

export async function DELETE(req:Request){
 try{
  if(req.headers.get('origin')!==new URL(req.url).origin||new URL(req.url).searchParams.get('diagnostic')!=='1')fail('Invalid request',403);
  const u=await identity(),row=await profile(u.userId);
  await deleteChecks(row.id);
  return json({cleared:true});
 }catch(e){return error(e)}
}
