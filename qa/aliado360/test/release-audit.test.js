import test from 'node:test';
import assert from 'node:assert/strict';
import {publicAudit,localLoad,localOrigin} from '../scripts/release-audit.mjs';
import {createHash} from 'node:crypto';
const files=['account.js','app.js','cfdi.js','closing.js','fiscal-core.js','index.html','marca.svg','reconcile.js','rules.js','styles.css'];
const sha='a'.repeat(40),version='7.8.0-qa.8';
const manifest={version,files:Object.fromEntries(files.map(x=>[x,createHash('sha256').update(x).digest('hex')]))};
const headers={'content-security-policy':"default-src 'none'; frame-ancestors 'none'",'x-frame-options':'DENY','x-content-type-options':'nosniff','referrer-policy':'no-referrer','strict-transport-security':'max-age=31536000; includeSubDomains; preload','set-cookie':'__Host-aliado_session=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'};
function mock({badConfig=false,changed=false,missing=false}={}){
 return async(url,opts)=>{
  const u=new URL(url);assert.equal(u.origin,'https://aliadoresico.vercel.app');assert.equal(opts.method,'GET');assert.equal(opts.redirect,'manual');assert.equal(opts.headers,undefined);
  if(u.pathname==='/api/health')return new Response(JSON.stringify({status:u.search?(badConfig?'unconfigured':'configured'):'alive',version,commit:sha}),{status:u.search&&badConfig?503:200,headers});
  if(u.pathname.startsWith('/api/'))return new Response(JSON.stringify({error:'Inicia sesión.'}),{status:missing&&u.pathname==='/api/gemini-proxy'?404:401,headers});
  return new Response(changed?'tampered':u.pathname==='/'?'index.html':u.pathname.slice(1),{status:200,headers});
 };
}
test('public audit fixed host, GET, no secrets and no blanket production certificate',async()=>{const r=await publicAudit({commit:sha,manifest,request:mock()});assert.equal(r.requests,16);assert.equal(r.status,'PUBLIC_READ_ONLY_OK_AUTH_AND_SECURITY_REMAIN');assert.equal(r.realAuthTested,false);assert.equal(r.productionWrites,0);});
test('public audit blocks corrupt bundle, missing provider and unconfigured database',async()=>{const r=await publicAudit({commit:sha,manifest,request:mock({badConfig:true,changed:true,missing:true})});assert.equal(r.status,'NO_GO_PUBLIC_GATE');assert.ok(r.failures.includes('/api/health?check=config'));assert.ok(r.failures.includes('/api/gemini-proxy'));assert.ok(r.failures.includes('/'));});
test('stress accepts only loopback, limits exactly 100 clients and 400 GETs',async()=>{for(const u of ['https://aliadoresico.vercel.app/','http://localhost:4173/','http://127.0.0.1:4173/?x=1','http://127.0.0.1:4173/path'])assert.throws(()=>localOrigin(u));let n=0;const r=await localLoad({base:'http://127.0.0.1:4173/',request:async(url,opts)=>{n++;assert.equal(new URL(url).origin,'http://127.0.0.1:4173');assert.equal(opts.method,'GET');return new Response('{}',{status:url.includes('/api/rc5')?401:200});}});assert.equal(n,400);assert.equal(r.status,'LOCAL_LOAD_OK');});
