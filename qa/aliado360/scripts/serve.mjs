import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import {createHandler} from '../server/rc5-handler.js';
import {createHealthHandler} from '../server/health-handler.js';
import {createIntegrationHandler} from '../server/integrations.js';
const health=createHealthHandler({env:{}});
const origin='http://127.0.0.1:'+String(process.env.PORT||4173);
const integrations=Object.fromEntries([['/api/gemini-proxy','assistant'],['/api/document-ocr','document'],['/api/fiscal-metrics','metrics']].map(([p,k])=>[p,createIntegrationHandler(k,{env:{},allowedOrigin:origin})]));
const localHandler=createHandler({env:{},allowedOrigin:'http://127.0.0.1:'+String(process.env.PORT||4173)});
const config=JSON.parse(await fs.readFile('vercel.json','utf8'));
const headers=Object.fromEntries(config.headers[0].headers.map(({key,value})=>[key,value]));
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',svg:'image/svg+xml'};
const files=new Set(['index.html','styles.css','app.js','fiscal-core.js','rules.js','cfdi.js','closing.js','account.js','reconcile.js','marca.svg']);
createServer(async(req,res)=>{
 try{for(const [key,value] of Object.entries(headers))res.setHeader(key,value);if(new URL(req.url,'http://127.0.0.1').pathname==='/api/health')return health(req,res);if(new URL(req.url,'http://127.0.0.1').pathname==='/api/rc5')return await localHandler(req,res);const integration=integrations[new URL(req.url,'http://127.0.0.1').pathname];if(integration)return await integration(req,res);if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,headers);return res.end();}
 const url=new URL(req.url,'http://127.0.0.1');const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
 if(!files.has(file)){res.writeHead(404,headers);return res.end('Not found');}
 const data=await fs.readFile('dist/'+file);res.writeHead(200,{...headers,'Content-Type':types[file.split('.').pop()]});res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(500,headers);res.end();}
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('QA en http://127.0.0.1:'+String(process.env.PORT||4173)));
