import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealthHandler} from '../server/health-handler.js';
import {deploymentOrigin,probeDeployment} from '../scripts/deployment-probe.mjs';
import fs from 'node:fs/promises';
const good={SUPABASE_URL:'https://muwhpvdillphgkuwsaec.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',VERCEL_GIT_COMMIT_SHA:'a'.repeat(40)};
function invoke(env,url='/api/health',method='GET'){
 const res={headers:{},setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(body){this.body=JSON.parse(body);}};
 createHealthHandler({env})({url,method},res);return res;
}
test('health liveness is independent of backend and never leaks env',()=>{
 const r=invoke({...good,PRIVATE:'do-not-expose'});assert.equal(r.statusCode,200);assert.equal(r.body.status,'alive');assert.equal(r.body.commit,'a'.repeat(40));assert.deepEqual(Object.keys(r.body).sort(),['commit','status','version']);assert.equal(r.headers['cache-control'],'no-store');assert.doesNotMatch(JSON.stringify(r.body),/fixture|supabase|do-not-expose/);
});
test('config probe fails closed if URL or key is absent, wrong or privileged',()=>{
 for(const env of [{},{...good,SUPABASE_URL:'https://evil.example'},{...good,SUPABASE_PUBLISHABLE_KEY:'sb_secret_fixture'}]){const r=invoke(env,'/api/health?check=config');assert.equal(r.statusCode,503);assert.equal(r.body.status,'unconfigured');}
 const r=invoke(good,'/api/health?check=config');assert.equal(r.statusCode,200);assert.equal(r.body.status,'configured');
});
test('health rejects unsupported method and ambiguous query',()=>{
 assert.equal(invoke({},'/api/health','POST').statusCode,405);
 for(const path of ['/api/health?check=x','/api/health?check=live&check=config','/api/health?secret=x'])assert.equal(invoke({},path).statusCode,404);
 assert.equal(invoke({VERCEL_GIT_COMMIT_SHA:'not-a-sha'}).body.commit,undefined);
});
test('deployment smoke restricts destination and does not forward bypass on local',async()=>{
 for(const url of ['https://a.vercel.app','http://aliado.vercel.app','https://vercel.app.evil.example','https://a.vercel.app/path','https://u:p@a.vercel.app','https://a.vercel.app?q=x','https://a.vercel.app:444'])assert.throws(()=>deploymentOrigin(url));
 assert.equal(deploymentOrigin('https://aliadoresico.vercel.app/'),'https://aliadoresico.vercel.app');assert.equal(deploymentOrigin('http://127.0.0.1:4173',true),'http://127.0.0.1:4173');
 const manifest=JSON.parse(await fs.readFile('manifest.json','utf8'));
 const request=()=>{throw Error('network not allowed');};
 await assert.rejects(probeDeployment({base:'https://aliadoresico.vercel.app',manifest,request}),/SHA completo/);
 await assert.rejects(probeDeployment({base:'http://127.0.0.1:4173',manifest,local:true,bypass:'fixture',request}),/No se envía bypass/);
 for(const base of ['https://aliadoresico.vercel.app','https://aliadoresico-git-qa-aliado360-rc5-blademirs-projects.vercel.app'])await assert.rejects(probeDeployment({base,manifest,expectedCommit:'a'.repeat(40),bypass:'fixture',request}),/Bypass solo en Preview único/);
});
test('probe rejects platform protection wall and tampered artifact',async()=>{
 const manifest=JSON.parse(await fs.readFile('manifest.json','utf8'));
 const args={base:'https://aliadoresico.vercel.app',manifest,expectedCommit:'a'.repeat(40)};
 await assert.rejects(probeDeployment({...args,request:async()=>new Response('Login',{status:401})}),/HTTP 200/);
 const cfg=JSON.parse(await fs.readFile('vercel.json','utf8'));const headers=Object.fromEntries(cfg.headers[0].headers.map(x=>[x.key,x.value]));
 await assert.rejects(probeDeployment({...args,request:async()=>new Response('altered',{status:200,headers})}),/SHA256 coincide/);
});
