import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),files=[];
function walk(dir){for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())walk(p);else if(e.isFile()){if(/[\\\n]/.test(p))throw Error('Unsupported filename.');files.push(p);}else throw Error('Media links are not supported.');}}
walk('public');files.sort();if(!files.length)throw Error('No media to package.');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'english-room-pack-')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
try{
 const listing=path.join(temp,'files.txt'),archive=path.join(temp,'media.tar.gz');fs.writeFileSync(listing,files.join('\n')+'\n');execFileSync('tar',['-czf',archive,'-T',listing],{cwd:root});
 const bytes=fs.readFileSync(archive),parts=[],bundle=path.join(root,'course-media');fs.mkdirSync(bundle,{recursive:true});
 for(let start=0,i=0;start<bytes.length;start+=2400000,i++){const file='assets-'+String(i).padStart(3,'0')+'.part',b=bytes.subarray(start,start+2400000);fs.writeFileSync(path.join(bundle,file),b);parts.push({file,bytes:b.length,sha256:sha(b)});}
 const manifest={format:1,archiveSha256:sha(bytes),parts,files:files.map(p=>{const b=fs.readFileSync(path.join(root,p));return {path:p,bytes:b.length,sha256:sha(b)};})};fs.writeFileSync(path.join(bundle,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 const keep=new Set(parts.map(p=>p.file));for(const f of fs.readdirSync(bundle))if(/^assets-[0-9]{3}\.part$/.test(f)&&!keep.has(f))fs.unlinkSync(path.join(bundle,f));
 console.log(`Packaged ${files.length} resources in ${parts.length} parts.`);
}finally{fs.rmSync(temp,{recursive:true,force:true});}
