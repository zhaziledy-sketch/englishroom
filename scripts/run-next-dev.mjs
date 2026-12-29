import {spawn} from 'node:child_process';
const args=process.argv.slice(2),get=(...names)=>{for(const name of names){const i=args.indexOf(name);if(i>=0)return args[i+1];}return undefined;};
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','--hostname',get('--hostname','--host')??'127.0.0.1','--port',get('--port','-p')??'3000'],{stdio:'inherit',env:process.env});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));child.on('exit',code=>process.exit(code??1));
