import {createClient,type Client,type InValue,type ResultSet} from '@libsql/client';
export function databaseConfigured(){return !!process.env.TURSO_DATABASE_URL;}
function unavailable(){return Object.assign(new Error('The course database has not been configured yet.'),{status:503});}
function mapped<T>(r:ResultSet){return {results:r.rows.map(row=>({...row})) as T[],success:true,meta:{changes:r.rowsAffected}};}
export class PortableDatabase{
 readonly client:Client;
 constructor(client:Client){this.client=client;}
 prepare(sql:string){return new PreparedStatement(this,sql,[]);}
 async batch(statements:PreparedStatement[]){if(statements.some(s=>s.db!==this))throw Error('Statements must use the same database.');return (await this.client.batch(statements.map(s=>({sql:s.sql,args:s.args})),'write')).map(r=>mapped<Record<string,unknown>>(r));}
}
export class PreparedStatement{
 readonly db:PortableDatabase; readonly sql:string; readonly args:InValue[];
 constructor(db:PortableDatabase,sql:string,args:InValue[]){this.db=db;this.sql=sql;this.args=args;}
 bind(...args:unknown[]){return new PreparedStatement(this.db,this.sql,args.map(v=>v===undefined?null:v) as InValue[]);}
 async first<T=Record<string,unknown>>(column?:string):Promise<T|null>{const r=await this.db.client.execute({sql:this.sql,args:this.args}),row=r.rows[0];return row?(column?row[column]:{...row}) as T:null;}
 async all<T=Record<string,unknown>>(){return mapped<T>(await this.db.client.execute({sql:this.sql,args:this.args}));}
 async run(){return mapped<Record<string,unknown>>(await this.db.client.execute({sql:this.sql,args:this.args}));}
}
let database:PortableDatabase|undefined;
export function getDatabase(){if(database)return database;const url=process.env.TURSO_DATABASE_URL;if(!url)throw unavailable();if(process.env.NODE_ENV==='production'&&url.startsWith('file:'))throw unavailable();database=new PortableDatabase(createClient({url,authToken:process.env.TURSO_AUTH_TOKEN}));return database;}
