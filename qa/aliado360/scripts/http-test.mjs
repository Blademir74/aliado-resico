import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {once} from 'node:events';
const port=4174,base='http://127.0.0.1:'+port;
const child=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
let count=0;
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('QA server unavailable')),4000);child.stdout.once('data',()=>{clearTimeout(timeout);resolve();});child.once('error',e=>{clearTimeout(timeout);reject(e);});child.once('exit',code=>{clearTimeout(timeout);reject(Error('server exit '+code));});});
 for(const path of ['/','/styles.css','/app.js','/fiscal-core.js','/rules.js','/cfdi.js','/closing.js','/account.js','/reconcile.js']){const r=await fetch(base+path);assert.equal(r.status,200);count++;for(const [h,v] of [['content-security-policy',"connect-src 'self'"],['x-content-type-options','nosniff'],['x-frame-options','DENY'],['x-robots-tag','noindex']]){assert.ok(r.headers.get(h)?.includes(v));count++;}await r.arrayBuffer();}
 for(const [path,method,status] of [['/api/health','GET',404],['/api/rc5?action=session','GET',401],['/api/rc5?action=load&period=2026-12','GET',401],['/api/rc5?action=login','POST',403],['/.env','GET',404],['/package.json','GET',404],['/','POST',405]]){const r=await fetch(base+path,{method});assert.equal(r.status,status);await r.arrayBuffer();count++;}
 console.log(count+' comprobaciones HTTP OK.');
}finally{if(child.exitCode===null){child.kill();await once(child,'exit');}}
