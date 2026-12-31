import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../server/rc5-handler.js';
const env={SUPABASE_URL:'https://muwhpvdillphgkuwsaec.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture'};
const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const token='aaa.bbb.ccc', origin='https://pilot.example';
const input={period:'2026-12',pue:'30000',ppd:'20000',prior:'185000',retained:'250',sat:'50000',ordinary:true,reconciled:true};
const row={period_start:'2026-12-01',pue_cents:3000000,ppd_cents:2000000,prior_cents:18500000,retained_cents:25000,sat_cents:5000000,ordinary:true,reconciled:true,revision:1,updated_at:'2026-12-20T00:00:00Z'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
function stub({anonymous=false,invalid=false,conflict=false,empty=false,loginStatus=200,revoked=false}={}){
 const calls=[];
 const request=async(url,opts)=>{
  const u=new URL(url);calls.push({u,opts});
  assert.equal(u.origin,env.SUPABASE_URL);assert.equal(opts.headers.apikey,env.SUPABASE_PUBLISHABLE_KEY);
  if(u.pathname==='/auth/v1/token')return json(loginStatus===200?{access_token:token,refresh_token:'NEVER_RETURN',expires_in:3600}:null,loginStatus);
  if(u.pathname==='/auth/v1/user')return invalid?json({},401):json({id:owner,is_anonymous:anonymous,email:'fixture@example.invalid'});
  if(u.pathname==='/rest/v1/rpc/aliado_session_active')return json(!revoked);
  if(u.pathname==='/auth/v1/logout')return new Response(null,{status:204});
  if(u.pathname==='/rest/v1/resico_monthly_closures'){
   assert.equal(opts.headers.Authorization,'Bearer '+token);
   if(opts.method==='POST')return conflict?json({},409):json([row],201);
   assert.equal(u.searchParams.get('user_id'),'eq.'+owner);
   return json(empty?[]:[{...row,revision:opts.method==='PATCH'?2:1}]);
  }
  throw Error('unexpected');
 };
 return {request,calls};
}
async function invoke(action,{method='GET',body,cookie=true,headers={},options={},configuration=env}={}){
 const {request,calls}=stub(options);const handler=createHandler({env:configuration,request,allowedOrigin:origin});
 const h={host:'pilot.example',...(method==='POST'?{origin,'content-type':'application/json','sec-fetch-site':'same-origin'}:{}),...(cookie?{cookie:'__Host-aliado_session='+token}:{}),...headers};
 const req={url:'/api/rc5?action='+action,method,headers:h,body};
 const r={headers:{},setHeader(k,v){this.headers[k.toLowerCase()]=v},end(v){this.data=JSON.parse(v)}};
 await handler(req,r);assert.equal(r.headers['cache-control'],'no-store');return {status:r.statusCode,data:r.data,headers:r.headers,calls};
}
test('anonymous 401, no upstream',async()=>{const r=await invoke('load&period=2026-12',{cookie:false});assert.equal(r.status,401);assert.equal(r.calls.length,0);});
test('incorrect method and foreign origin rejected',async()=>{assert.equal((await invoke('login')).status,405);const r=await invoke('login',{method:'POST',body:{email:'a@b.example',password:'p'},headers:{origin:'https://evil.example'}});assert.equal(r.status,403);assert.equal(r.calls.length,0);});
test('no cross-site or malformed cookie',async()=>{assert.equal((await invoke('save',{method:'POST',headers:{'sec-fetch-site':'cross-site'},body:{}})).status,403);assert.equal((await invoke('session',{headers:{cookie:'__Host-aliado_session=bad'}})).status,401);assert.equal((await invoke('session',{headers:{cookie:'__Host-aliado_session='+token+'; __Host-aliado_session='+token}})).status,401);});
test('login verifies upstream, sets cookie, no token or email in body',async()=>{const r=await invoke('login',{cookie:false,method:'POST',body:{email:'test@example.invalid',password:'fixture'}});assert.equal(r.status,200);assert.equal(r.calls.length,3);assert.deepEqual(r.data,{authenticated:true});assert.match(r.headers['set-cookie'],/Secure; HttpOnly; SameSite=Strict; Max-Age=1800/);assert.doesNotMatch(JSON.stringify(r.data),/NEVER_RETURN|aaa\.bbb\.ccc|fixture/);});
test('login invalid/ratelimit',async()=>{for(const [up,expected] of [[400,401],[429,429],[500,503]])assert.equal((await invoke('login',{method:'POST',body:{email:'test@example.invalid',password:'fixture'},options:{loginStatus:up}})).status,expected);});
test('expired or anonymous authenticated account denied',async()=>{const r=await invoke('session',{options:{invalid:true}});assert.equal(r.status,401);assert.match(r.headers['set-cookie'],/Max-Age=0/);assert.equal((await invoke('session',{options:{anonymous:true}})).status,403);});
test('load and explicit verified owner filtering',async()=>{const r=await invoke('load&period=2026-12');assert.equal(r.status,200);assert.equal(r.data.closing.result.payable,30000);assert.equal(r.data.closing.revision,1);assert.equal((await invoke('load&period=2026-12',{options:{empty:true}})).data.closing,null);});
test('save rejects mass assignment and invalid input',async()=>{for(const b of [{input:{...input,user_id:owner},expectedRevision:null},{input:{...input,pue:'-1'},expectedRevision:null},{input,expectedRevision:0},{input,expectedRevision:null,user_id:owner}]){const r=await invoke('save',{method:'POST',body:b});assert.equal(r.status,400);assert.equal(r.calls.length,2);}});
test('insert only allowlisted columns and no derived values',async()=>{const r=await invoke('save',{method:'POST',body:{input,expectedRevision:null}});assert.equal(r.status,201);const sent=JSON.parse(r.calls.at(-1).opts.body);assert.equal(sent.period_start,'2026-12-01');assert.equal(sent.pue_cents,3000000);assert.equal(Object.keys(sent).length,8);assert.equal(sent.user_id,undefined);assert.equal(sent.revision,undefined);});
test('update via optimistic concurrency, stale writes blocked',async()=>{const r=await invoke('save',{method:'POST',body:{input,expectedRevision:1}});assert.equal(r.status,200);assert.equal(r.calls.at(-1).opts.method,'PATCH');assert.equal(r.calls.at(-1).u.searchParams.get('revision'),'eq.1');assert.equal(r.data.closing.revision,2);assert.equal((await invoke('save',{method:'POST',body:{input,expectedRevision:1},options:{empty:true}})).status,409);assert.equal((await invoke('save',{method:'POST',body:{input,expectedRevision:null},options:{conflict:true}})).status,409);});
test('logout clears cookie even without token',async()=>{for(const cookie of [true,false]){const r=await invoke('logout',{method:'POST',body:{},cookie});assert.equal(r.status,200);assert.match(r.headers['set-cookie'],/Max-Age=0/);}});
test('configuration fails closed for wrong project or privileged key',async()=>{for(const configuration of [{}, {...env,SUPABASE_URL:'https://other.supabase.co'},{...env,SUPABASE_PUBLISHABLE_KEY:'sb_secret_fixture'}]){const r=await invoke('session',{configuration});assert.equal(r.status,503);assert.equal(r.calls.length,0);}});
test('request size and content type bounded',async()=>{assert.equal((await invoke('login',{method:'POST',body:{email:'a@b.example',password:'x'},headers:{'content-length':'4097'}})).status,413);assert.equal((await invoke('login',{method:'POST',body:{},headers:{'content-type':'text/plain'}})).status,415);});

test('revoked session fails closed even if Auth getUser accepts JWT',async()=>{const r=await invoke('session',{options:{revoked:true}});assert.equal(r.status,401);assert.equal(r.calls.length,2);});
test('Turnstile config returns public site key only; enforces token when enabled',async()=>{
 const configuration={...env,REQUIRE_TURNSTILE:'true',TURNSTILE_SITE_KEY:'sitekey_fixture',TURNSTILE_SECRET_KEY:'NEVER_RETURN'};
 const cfg=await invoke('access-config',{cookie:false,configuration});assert.equal(cfg.status,200);assert.deepEqual(cfg.data,{turnstileRequired:true,siteKey:'sitekey_fixture'});
 const missing=await invoke('login',{cookie:false,method:'POST',configuration,body:{email:'test@example.invalid',password:'fixture'}});assert.equal(missing.status,400);assert.equal(missing.calls.length,0);
 const ok=await invoke('login',{cookie:false,method:'POST',configuration,body:{email:'test@example.invalid',password:'fixture',captchaToken:'fixture_token'}});assert.equal(ok.status,200);assert.equal(JSON.parse(ok.calls[0].opts.body).gotrue_meta_security.captcha_token,'fixture_token');
 assert.equal((await invoke('access-config',{cookie:false,configuration:{...env,REQUIRE_TURNSTILE:'true'}})).status,503);
});
