import {createClient} from '@libsql/client';
import {migrateDatabase} from './migration-runner.mjs';
const url=process.env.TURSO_DATABASE_URL;
if(!url){console.log('Database not connected: migrations will run after Storage is configured and the project is redeployed.');process.exit(0);}
if(process.env.NODE_ENV==='production'&&url.startsWith('file:'))throw Error('A persistent remote database is required in production.');
const client=createClient({url,authToken:process.env.TURSO_AUTH_TOKEN});
try{await migrateDatabase(client);console.log('Database migrations complete.');}finally{client.close();}
