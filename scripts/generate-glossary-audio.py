# Generate English-only glossary pronunciation using the existing course voice provider.
# Requires edge-tts (verified with 7.4.2), ffmpeg and ffprobe. Never reads or transmits learner records.
import asyncio,hashlib,json,os,pathlib,re,subprocess
import edge_tts
from edge_tts.communicate import SSL_CTX
if os.environ.get('SSL_CERT_FILE'):SSL_CTX.load_verify_locations(cafile=os.environ['SSL_CERT_FILE'])
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'public/audio/glossary';OUT.mkdir(parents=True,exist_ok=True)
WORK=ROOT/'.sites-runtime/glossary-generation';WORK.mkdir(parents=True,exist_ok=True)
VOICE='en-GB-SoniaNeural';RATE='-10%';limit=asyncio.Semaphore(int(os.environ.get('GLOSSARY_AUDIO_JOBS','3')))
terms={}
for lesson in json.loads((ROOT/'lib/glossary.json').read_text()):
 for entry in lesson['entries']:terms.setdefault(entry[0].strip().lower(),entry[0])
for entry in json.loads((ROOT/'lib/reading-glossary.json').read_text()):
 terms.setdefault(entry['term'].strip().lower(),entry['term'])
completed=0

def duration(path):
 return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(path)],text=True))

async def generate(key,term):
 global completed
 async with limit:
  spoken=re.sub(r'\s+',' ',term.replace('…','').replace('...','').replace('’',"'")).strip(' .')
  digest=hashlib.sha256((VOICE+'|'+RATE+'|'+spoken).encode()).hexdigest()[:16]
  target=OUT/('word-'+digest+'.mp3')
  valid=target.exists() and target.stat().st_size>=1000
  if valid:
   try:valid=duration(target)>=0.2
   except (subprocess.SubprocessError,ValueError):valid=False
  if not valid:
   raw=WORK/(digest+'.mp3')
   await asyncio.wait_for(edge_tts.Communicate(spoken,VOICE,rate=RATE,max_retries=1).save(str(raw)),timeout=60)
   normalised=WORK/(digest+'-normalised.mp3')
   subprocess.run(['ffmpeg','-v','error','-y','-i',str(raw),'-af','loudnorm=I=-18:TP=-2:LRA=7,apad=pad_dur=0.18','-ar','24000','-ac','1','-codec:a','libmp3lame','-b:a','64k',str(normalised)],check=True)
   normalised.replace(target)
  seconds=duration(target)
  if seconds<0.2:raise RuntimeError('Incomplete audio for '+term)
  completed+=1
  if completed%25==0 or completed==len(terms):print(json.dumps({'completed':completed,'total':len(terms)}),flush=True)
  return key,{'spoken':spoken,'file':'/audio/glossary/'+target.name,'duration':round(seconds,3),'bytes':target.stat().st_size}

async def main():
 records=await asyncio.gather(*(generate(k,t) for k,t in terms.items()))
 manifest={'version':1,'accent':'en-GB','voice':VOICE,'provider':'Microsoft Edge neural TTS','rate':RATE,'entries':dict(records)}
 (ROOT/'lib/glossary-audio.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'complete':len(records),'bytes':sum(r['bytes'] for k,r in records)}),flush=True)
asyncio.run(main())
