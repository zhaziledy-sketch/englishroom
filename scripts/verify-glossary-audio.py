# Decode every glossary MP3 and check that it contains a non-silent audio signal.
import array,concurrent.futures,json,math,pathlib,subprocess
ROOT=pathlib.Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'lib/glossary-audio.json').read_text())
if manifest.get('partial'):raise SystemExit('The complete catalogue is not ready.')
files={r['file']:r for r in manifest['entries'].values()}
def verify(item):
 file,record=item;path=ROOT/'public'/file.lstrip('/')
 if path.stat().st_size!=record['bytes']:raise ValueError('Size mismatch: '+file)
 pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','s16le','-ar','16000','-ac','1','-'])
 samples=array.array('h',pcm)
 if not samples:raise ValueError('No decoded samples: '+file)
 peak=max(abs(x) for x in samples);rms=math.sqrt(sum(x*x for x in samples)/len(samples))
 if peak<1000 or rms<100:raise ValueError('Quiet or silent recording: '+file)
 return {'seconds':len(samples)/16000,'peak':peak,'rms':rms}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(verify,files.items()))
print(json.dumps({'decoded':len(results),'minSeconds':round(min(r['seconds'] for r in results),3),'maxSeconds':round(max(r['seconds'] for r in results),3),'minPeak':min(r['peak'] for r in results),'minRms':round(min(r['rms'] for r in results),1)}))
