# Run only with authorization to send these lesson texts to Microsoft Speech.
# Requires edge-tts, ffmpeg, ffprobe and Node.js >=22.13.
# Example: python3 scripts/generate-course-audio.py
import asyncio,json,re,hashlib,subprocess,os,pathlib,wave
import edge_tts
from edge_tts.communicate import SSL_CTX
if os.environ.get('SSL_CERT_FILE'):SSL_CTX.load_verify_locations(cafile=os.environ['SSL_CERT_FILE'])
ROOT=pathlib.Path(__file__).resolve().parents[1]
WORK=ROOT/'.sites-runtime/audio-generation';WORK.mkdir(parents=True,exist_ok=True)
OUT=ROOT/'public/audio';OUT.mkdir(parents=True,exist_ok=True)
lessons=json.loads(subprocess.check_output(['node','--experimental-strip-types','--input-type=module','-e',"import {course} from './lib/course.ts'; console.log(JSON.stringify(course.map(l=>({id:l.id,title:l.title,dialogue:l.audio,phrases:l.chunks.map(x=>x[0]).join('. ')}))));"],cwd=ROOT,text=True))
VOICES=['en-GB-RyanNeural','en-GB-SoniaNeural']
limit=asyncio.Semaphore(3)

def parts(text,kind):
 if kind=='phrases':
  # Each chunk or slash-separated variant is a separate repeatable phrase.
  phrases=[]
  for p in re.split(r'\.\s+|\s*/\s*',text):
   p=p.replace('…','').strip(' .')
   if p:phrases.append({'speaker':'Model','text':p+('.' if p[-1] not in '?!.' else ''),'voice':VOICES[1]})
  return phrases
 matches=list(re.finditer(r'(?<!\w)([A-Z][A-Za-zé]*(?:\s+[A-Za-z]+)?):\s*',text))
 if not matches:return [{'speaker':'Narrator','text':text,'voice':VOICES[1]}]
 chunks=[];roles={}
 for i,m in enumerate(matches):
  role=m.group(1)
  if role=='Assistant' and 'Café assistant' in roles:role='Café assistant'
  if role not in roles:roles[role]=VOICES[len(roles)%2]
  end=matches[i+1].start() if i+1<len(matches) else len(text)
  words=text[m.end():end].strip()
  if words:chunks.append({'speaker':role,'text':words,'voice':roles[role]})
 return chunks

def run(args):
 r=subprocess.run(args,capture_output=True,text=True)
 if r.returncode:raise RuntimeError(r.stderr[-500:])

def duration(file):
 return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(file)],text=True))

async def generate(l,kind):
 async with limit:
  text=l[kind];source_hash=hashlib.sha256(text.encode()).hexdigest();path=OUT/f'{l["id"]}-{kind}-{source_hash[:12]}.mp3'
  turns=parts(text,kind);folder=WORK/f'{l["id"]}-{kind}-{source_hash[:12]}';folder.mkdir(exist_ok=True)
  if not path.exists():
   wavs=[]
   for i,turn in enumerate(turns):
    mp3=folder/f'{i:02}.mp3';wav=folder/f'{i:02}.wav'
    if not mp3.exists() or mp3.stat().st_size<1000:
     await asyncio.wait_for(edge_tts.Communicate(turn['text'],turn['voice'],rate='-12%',max_retries=1).save(str(mp3)),timeout=60)
    run(['ffmpeg','-v','error','-y','-i',str(mp3),'-ar','24000','-ac','1',str(wav)]);wavs.append(wav)
   combined=folder/'combined.wav'
   with wave.open(str(combined),'wb') as dest:
    dest.setnchannels(1);dest.setsampwidth(2);dest.setframerate(24000)
    dest.writeframes(b'\0'*int(24000*.2)*2)
    for i,wav in enumerate(wavs):
     with wave.open(str(wav),'rb') as src:dest.writeframes(src.readframes(src.getnframes()))
     pause=.85 if kind=='phrases' else .5
     dest.writeframes(b'\0'*int(24000*pause)*2)
   run(['ffmpeg','-v','error','-y','-i',str(combined),'-af','loudnorm=I=-18:TP=-2:LRA=7','-ar','24000','-ac','1','-codec:a','libmp3lame','-b:a','96k',str(path)])
  result={'lessonId':l['id'],'kind':kind,'file':'/audio/'+path.name,'textHash':source_hash,'sourceText':text,'engine':'Microsoft Edge neural TTS','accent':'en-GB','voices':sorted(set(t['voice'] for t in turns)),'rate':'-12%','duration':round(duration(path),2),'bytes':path.stat().st_size,'turns':turns}
  (folder/'record.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
  print(json.dumps({'lesson':l['id'],'kind':kind,'seconds':result['duration'],'turns':len(turns)}),flush=True)
  return result

async def main():
 result=await asyncio.gather(*(generate(l,k) for l in lessons for k in ['dialogue','phrases']),return_exceptions=True)
 success=[r for r in result if isinstance(r,dict)]
 (WORK/'recordings.json').write_text(json.dumps(success,ensure_ascii=False,indent=2))
 errors=[str(r) for r in result if isinstance(r,Exception)]
 print(json.dumps({'recordings':len(success),'errors':errors}),flush=True)
 if errors:raise SystemExit(1)
asyncio.run(main())
