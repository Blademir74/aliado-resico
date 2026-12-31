import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const FILES=['account.js','app.js','cfdi.js','closing.js','fiscal-core.js','index.html','marca.svg','reconcile.js','rules.js','styles.css'];
export function deploymentOrigin(value,local=false){
 const u=new URL(value);
 assert(!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/', 'Requiere URL raíz sin credenciales, parámetros ni fragmentos');
 if(local)assert(u.protocol==='http:'&&u.hostname==='127.0.0.1'&&u.port,'QA local: solo 127.0.0.1 con puerto');
 else assert(u.protocol==='https:'&&!u.port&&(u.hostname==='aliadoresico.vercel.app'||/^aliadoresico-(?:git-qa-aliado360-rc5|[a-z0-9]{8,16})-blademirs-projects\.vercel\.app$/.test(u.hostname)),'Solo HTTPS del proyecto aliadoresico');
 return u.origin;
}
const digest=b=>createHash('sha256').update(b).digest('hex');
export async function probeDeployment({base,manifest,expectedCommit,expectConfig='configured',local=false,bypass,request=globalThis.fetch}){
 const origin=deploymentOrigin(base,local);
 assert(['configured','unconfigured'].includes(expectConfig),'Estado esperado de configuración inválido');
 assert(local||/^[a-f0-9]{40}$/.test(expectedCommit||''),'Indica SHA completo acreditado mediante ALIADO_EXPECTED_COMMIT');
 assert(!local||!bypass,'No se envía bypass a entorno local');
 assert(!bypass||/^https:\/\/aliadoresico-[a-z0-9]{8,16}-blademirs-projects\.vercel\.app$/.test(origin),'Bypass solo en Preview único del proyecto');
 assert.deepEqual(Object.keys(manifest.files).sort(),FILES,'Manifiesto inesperado');
 assert(/^[0-9]+\.[0-9]+\.[0-9]+-qa\.[0-9]+$/.test(manifest.version),'Versión QA inválida');
 let count=0;
 const check=(condition,label)=>{assert(condition,label);count++;};
 const hit=async(path,{method='GET',headers={},body}={})=>{
  const opts={method,headers:{...(bypass?{'x-vercel-protection-bypass':bypass}:{}),...headers},body,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)};
  try{return await request(origin+path,opts);}catch{throw Error('No se obtuvo respuesta sin redirección: '+path);}
 };
 const headers=(r,path)=>{
  for(const [k,v] of [['content-security-policy',"connect-src 'self'"],['x-content-type-options','nosniff'],['x-frame-options','DENY'],['referrer-policy','no-referrer'],['x-robots-tag','noindex'],['cache-control','no-store']])check(r.headers.get(k)?.includes(v),path+' header '+k);
  const csp=r.headers.get('content-security-policy')||'';
  check(!/unsafe-inline|unsafe-eval/.test(csp)&&csp.includes("default-src 'none'")&&csp.includes("frame-ancestors 'none'"),path+' CSP restrictiva');
  if(!local){const h=r.headers.get('strict-transport-security')||'';check(/max-age=31536000/i.test(h)&&/includeSubDomains/i.test(h)&&/\bpreload\b/i.test(h),path+' HSTS');}
 };
 const json=async(r,path)=>{
  check(r.headers.get('content-type')?.includes('application/json'),path+' JSON de la app, no pantalla de Vercel');
  const data=await r.json();check(data&&typeof data==='object'&&!Array.isArray(data),path+' estructura JSON');return data;
 };
 for(const file of FILES){
  const path=file==='index.html'?'/':'/'+file;
  const r=await hit(path);check(r.status===200,path+' HTTP 200');headers(r,path);
  check(digest(Buffer.from(await r.arrayBuffer()))===manifest.files[file],path+' SHA256 coincide');
 }
 for(const [path,code,status] of [['/api/health',200,'alive'],['/api/health?check=config',expectConfig==='configured'?200:503,expectConfig]]){
  const r=await hit(path);check(r.status===code,path+' estado HTTP');headers(r,path);
  const d=await json(r,path);
  check(d.status===status&&d.version===manifest.version,path+' estado y versión');
  if(!local)check(d.commit===expectedCommit,path+' commit exacto');
  check(Object.keys(d).every(k=>['status','version','commit'].includes(k)),path+' sin detalles internos');
 }
 for(const [path,method,code,h,body] of [
  ['/api/rc5?action=session','GET',401,{},undefined],
  ['/api/rc5?action=load&period=2026-12','GET',401,{},undefined],
  ['/api/rc5?action=save','POST',403,{origin:'https://invalid.example','content-type':'application/json'},'{}'],
  ['/api/rc5?action=login','POST',403,{origin:'https://invalid.example','content-type':'application/json'},'{}'],
  ['/api/health','POST',405,{},undefined]
 ]){
  const r=await hit(path,{method,headers:h,body});check(r.status===code,path+' rechazo esperado');
  const d=await json(r,path);check(typeof d.error==='string'&&Object.keys(d).length===1,path+' sin datos privados');
  check(r.headers.get('cache-control')?.includes('no-store'),path+' no-cache');
  if(code===401)check(d.error==='Inicia sesión.'&&/HttpOnly/i.test(r.headers.get('set-cookie')||''),path+' 401 emitido por aplicación');
 }
 // An anonymous POST must reach the application and fail before provider access.
 for(const path of ['/api/gemini-proxy','/api/document-ocr','/api/fiscal-metrics']){
  const r=await hit(path,{method:'POST',headers:{'content-type':'application/json',origin},body:'{}'});
  check(r.status===401,path+' POST anonymous 401');
  const d=await json(r,path);
  check(d.error==='Inicia sesión.'&&Object.keys(d).length===1,path+' application rejection');
  check(r.headers.get('cache-control')?.includes('no-store'),path+' no-cache');
 }
 for(const path of ['/.env','/package.json','/server/rc5-handler.js','/manifest.json','/RUNBOOK.md']){
  const r=await hit(path);check(r.status===404,path+' no publicado');await r.arrayBuffer();
 }
 return {checks:count,version:manifest.version,commit:expectedCommit||null,configuration:expectConfig,authentication:'negative-only',database:'not-tested',environment:local?'loopback':'vercel'};
}
