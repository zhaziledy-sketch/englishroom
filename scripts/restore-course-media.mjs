import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),bundle=path.join(root,'course-media');
const m=JSON.parse(fs.readFileSync(path.join(bundle,'manifest.json'),'utf8'));
const safe=p=>typeof p==='string'&&p.startsWith('public/')&&!p.split('/').some(s=>s==='..'||s==='')&&!/[\\\n]/.test(p);
if(m.format!==1||!Array.isArray(m.files)||!m.files.every(f=>safe(f.path)))throw Error('Invalid media manifest.');
const missing=m.files.filter(f=>!fs.existsSync(path.join(root,f.path)));
if(!missing.length){console.log('Course media: all resources present.');process.exit(0);}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const parts=m.parts.map(p=>{if(!/^assets-[0-9]{3}\.part$/.test(p.file))throw Error('Invalid media part.');const b=fs.readFileSync(path.join(bundle,p.file));if(b.length!==p.bytes||sha(b)!==p.sha256)throw Error('Invalid media part checksum.');return b;});
const archive=Buffer.concat(parts);if(sha(archive)!==m.archiveSha256)throw Error('Invalid archive checksum.');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'english-room-media-'));
try{
 const file=path.join(temp,'media.tar.gz');fs.writeFileSync(file,archive);
 const entries=execFileSync('tar',['-tzf',file],{encoding:'utf8',maxBuffer:10*1024*1024}).trim().split('\n'),expected=new Set(m.files.map(f=>f.path));
 if(entries.length!==expected.size||entries.some(e=>!safe(e)||!expected.has(e)))throw Error('Unexpected archive path.');
 const unpacked=path.join(temp,'unpacked');fs.mkdirSync(unpacked);execFileSync('tar',['-xzf',file,'-C',unpacked]);
 for(const f of m.files){const p=path.join(unpacked,f.path);if(!fs.lstatSync(p).isFile())throw Error('Invalid media entry.');const b=fs.readFileSync(p);if(b.length!==f.bytes||sha(b)!==f.sha256)throw Error('Invalid extracted media checksum.');}
 for(const f of missing){const target=path.join(root,f.path);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(unpacked,f.path),target,fs.constants.COPYFILE_EXCL);}
 console.log(`Course media: restored ${missing.length} verified resources.`);
}finally{fs.rmSync(temp,{recursive:true,force:true});}
