import test from 'node:test';
import assert from 'node:assert/strict';
import {runLiveGate,validatedTarget,validatedSecrets} from '../scripts/auth-live-qa.mjs';

const base='https://aliadoresico-123456789-blademirs-projects.vercel.app/';
const commit='a'.repeat(40);
const secrets={key:'sb_publishable_fake_test_only',bypass:'fake_bypass_123456',a:'fake_password_alpha',b:'fake_password_bravo'};
const ids=['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002'];
const tokens=['aaa.bbb.ddd','bbb.ccc.ddd'];
const emails=['qa-a-20261222@example.com','qa-b-20261222@example.com'];
function fixture({replay=false,publicPreview=false,wrongSHA=false,existing=false}={}){
 const active=new Set(),rows=new Map();let requests=0,logins=0;
 if(existing)rows.set(0,{input:{period:'2026-12',pue:'5.00'},revision:1});
 const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store',...headers}});
 async function request(target,opts){
  requests++;
  const url=new URL(target),h=opts.headers,method=opts.method,body=opts.body?JSON.parse(opts.body):null;
  assert.equal(opts.redirect,'manual');
  if(url.origin==='https://muwhpvdillphgkuwsaec.supabase.co'){
   assert.equal(h.apikey,secrets.key);assert.equal(h['x-vercel-protection-bypass'],undefined);assert.equal(h.Cookie,undefined);
   const user=tokens.indexOf(h.Authorization?.slice(7));
   if(user<0||(!active.has(user)&&!replay))return json({},401);
   if(url.pathname==='/auth/v1/user')return json({id:ids[user],email:emails[user],is_anonymous:false});
   assert.equal(url.pathname,'/rest/v1/resico_monthly_closures');
   if(method==='POST')return json({},403);
   const owner=url.searchParams.get('user_id'),period=url.searchParams.get('period_start');
   if(owner!=='eq.'+ids[user]||period!=='eq.2026-12-01')return json([]);
   return json(rows.has(user)?[{pue_cents:100,revision:1}]:[]);
  }
  assert.equal(url.origin,new URL(base).origin);
  assert.equal(h.apikey,undefined);assert.equal(h.Authorization,undefined);
  if(!h['x-vercel-protection-bypass'])return json({},publicPreview?200:401);
  assert.equal(h['x-vercel-protection-bypass'],secrets.bypass);
  if(url.pathname==='/api/health')return json({status:url.searchParams.has('check')?'configured':'alive',version:'7.8.0-qa.8',commit:wrongSHA?'b'.repeat(40):commit});
  assert.equal(url.pathname,'/api/rc5');
  const action=url.searchParams.get('action');
  if(method==='POST'&&h.Origin!==new URL(base).origin)return json({},403);
  if(action==='login'){
   const user=emails.indexOf(body.email);assert.ok(user>=0);assert.equal(body.password,user===0?secrets.a:secrets.b);
   logins++;active.add(user);
   return json({authenticated:true},200,{'set-cookie':'__Host-aliado_session='+tokens[user]+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=1800'});
  }
  const user=tokens.indexOf(h.Cookie?.split('=')[1]);
  if(user<0||(!active.has(user)&&!replay))return json({},401);
  if(action==='session')return json({authenticated:true});
  if(action==='logout'){active.delete(user);return json({authenticated:false,revoked:true},200,{'set-cookie':'__Host-aliado_session=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'});}
  if(action==='load')return json({closing:rows.get(user)||null});
  assert.equal(action,'save');
  if(body.user_id)return json({},400);
  const previous=rows.get(user);
  if(previous&&body.expectedRevision!==previous.revision)return json({},409);
  const closing={input:body.input,revision:(previous?.revision||0)+1};rows.set(user,closing);
  return json({closing},previous?200:201);
 }
 return {request,get requests(){return requests},get logins(){return logins},rows,active};
}
test('live gate refuses aliases, unexpected domains, production and private keys',()=>{
 for(const url of ['https://evil.example/','http://aliadoresico-123456789-blademirs-projects.vercel.app/','https://aliadoresico-git-qa-aliado360-rc5-blademirs-projects.vercel.app/','https://aliado-resico.vercel.app/','https://aliadoresico-123456789-blademirs-projects.vercel.app/?secret=x'])assert.throws(()=>validatedTarget(url,commit));
 assert.throws(()=>validatedTarget(base,'abc'));
 assert.throws(()=>validatedSecrets({...secrets,key:'sb_secret_fake'}));
 assert.throws(()=>validatedSecrets({...secrets,b:secrets.a}));
 assert.equal(validatedTarget(base,commit),new URL(base).origin);
});
test('live gate exercises two real-flow mock users, negative access, persistence and revocation without leaking secrets',async()=>{
 const f=fixture();
 const r=await runLiveGate({base,commit,secrets,request:f.request});
 assert.equal(r.status,'QA_AUTH_PERSISTENCIA_A_B_OK',JSON.stringify(r));
 assert.equal(r.failed,0);assert.equal(r.fixtureWrites,2);assert.equal(r.replay,'BLOCKED');
 assert.equal(f.rows.get(0).input.pue,'32000.00');assert.equal(f.rows.get(1).input.pue,'42000.00');assert.equal(f.active.size,0);
 for(const value of [...Object.values(secrets),...ids,...tokens,...emails])assert.ok(!JSON.stringify(r).includes(value));
});
test('live gate detects replay despite a successful logout and refuses authorization',async()=>{
 const f=fixture({replay:true});
 const r=await runLiveGate({base,commit,secrets,request:f.request});
 assert.equal(r.status,'NO_GO_REPLAY_O_REVOCACION');assert.equal(r.replay,'ACTIVE_UNTIL_EXPIRY_OR_UNCERTAIN');assert.equal(r.failed,4);
});
test('live gate stops before login on wrong SHA or public Preview',async()=>{
 for(const [options,error] of [[{wrongSHA:true},'SHA_Y_VERSION_QA'],[{publicPreview:true},'PREVIEW_PROTEGIDO_SIN_BYPASS']]){
  const f=fixture(options);const r=await runLiveGate({base,commit,secrets,request:f.request});
  assert.equal(r.status,'NO_GO');assert.equal(r.failure,error);assert.equal(f.logins,0);assert.equal(r.fixtureWrites,0);
 }
});
test('live gate does not overwrite an existing fixture; closes both sessions',async()=>{
 const f=fixture({existing:true});const r=await runLiveGate({base,commit,secrets,request:f.request});
 assert.equal(r.status,'NO_GO');assert.equal(r.failure,'A_PERIODO_VACIO');assert.equal(r.fixtureWrites,0);
 assert.equal(f.rows.get(0).input.pue,'5.00');assert.equal(f.active.size,0);
});
