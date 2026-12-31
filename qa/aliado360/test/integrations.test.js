import test from 'node:test';
import assert from 'node:assert/strict';
import {createIntegrationHandler,inspectFile,fuelFlag} from '../server/integrations.js';
const origin='https://qa.example',token='aaa.bbb.ccc',userId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const env={SUPABASE_URL:'https://muwhpvdillphgkuwsaec.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture'};
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW0sAAAAASUVORK5CYII=';
const fixture={action:'store',period:'2027-03',mime:'image/png',file:png,synthetic:true};
function fake({active=true,authStatus,anonymous=false}={}){
 const calls=[];
 const client={auth:{getUser:async(t)=>{calls.push(['getUser',t]);return authStatus?{error:{status:authStatus}}:{data:{user:{id:userId,is_anonymous:anonymous}}};}},rpc:async(name)=>{calls.push(['rpc',name]);return {data:active};},
 from:(table)=>{calls.push(['from',table]);return {upsert:async(row,opts)=>{calls.push(['upsert',row,opts]);return {}},select:()=>({eq:(field,id)=>{calls.push(['eq',field,id]);return {maybeSingle:async()=>({data:{cumulative_income:'999.99',fiscal_person:'PF',fiscal_year:2027}})};}})};},
 storage:{from:(bucket)=>{calls.push(['bucket',bucket]);return {upload:async(path,b,opt)=>{calls.push(['upload',path,b.length,opt]);return {}},list:async(path)=>{calls.push(['list',path]);return {data:[{name:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png'},{name:'other'}]}},download:async(path)=>{calls.push(['download',path]);return {data:new Blob([Buffer.from(png,'base64')])}}};}}}
 return {calls,clientFactory:(u,k,opts)=>{assert.equal(u,env.SUPABASE_URL);assert.equal(k,env.SUPABASE_PUBLISHABLE_KEY);assert.equal(opts.global.headers.Authorization,'Bearer '+token);return client;}};
}
async function invoke(kind,body,{headers={},noToken=false,method='POST',options={},environment=env,request=()=>{throw Error('provider called');}}={}){
 const {calls,clientFactory}=fake(options);const handler=createIntegrationHandler(kind,{env:environment,allowedOrigin:origin,clientFactory,request});
 const req={url:'/api/test',method,body,headers:{'content-type':'application/json',...(noToken?{}:{authorization:'Bearer '+token}),...headers}};
 const res={headers:{},setHeader(k,v){this.headers[k.toLowerCase()]=v},end(s){this.data=JSON.parse(s)}};
 await handler(req,res);assert.equal(res.headers['cache-control'],'no-store');return {status:res.statusCode,data:res.data,calls};
}
test('all proxies reject anonymous POST before auth or provider',async()=>{for(const k of ['assistant','document','metrics']){const r=await invoke(k,{}, {noToken:true});assert.equal(r.status,401);assert.deepEqual(r.calls,[]);assert.equal((await invoke(k,{}, {method:'GET'})).status,405);}});
test('verified Bearer and cookie; reject ambiguity, foreign origin, anonymous identity and inactive session',async()=>{
 const q={question:'limite',synthetic:true};const r=await invoke('assistant',q);assert.equal(r.status,200);assert.deepEqual(r.calls,[['getUser',token],['rpc','aliado_session_active']]);
 assert.equal((await invoke('assistant',q,{noToken:true,headers:{cookie:'__Host-aliado_session='+token,origin}})).status,200);
 assert.equal((await invoke('assistant',q,{headers:{cookie:'__Host-aliado_session='+token}})).status,401);
 assert.equal((await invoke('assistant',q,{noToken:true,headers:{cookie:'__Host-aliado_session='+token,origin:'https://foreign.example'}})).status,403);
 assert.equal((await invoke('assistant',q,{options:{active:false}})).status,401);
 assert.equal((await invoke('assistant',q,{options:{anonymous:true}})).status,403);
 assert.equal((await invoke('assistant',q,{options:{authStatus:401}})).status,401);
});
test('assistant validates and stays offline until explicit provider configuration',async()=>{
 assert.equal((await invoke('assistant',{question:'limite',synthetic:true,useAI:true})).status,503);
 assert.equal((await invoke('assistant',{question:'limite',synthetic:false})).status,400);
 assert.equal((await invoke('assistant',{question:'limite',synthetic:true,owner:'x'})).status,400);
});
test('canonical cumulative_income snapshot, owner from Auth, fiscal thresholds derived',async()=>{
 const r=await invoke('metrics',{action:'save',year:2027,person:'PM',income:'123.45'});
 assert.equal(r.status,200);assert.equal(r.data.snapshot.limit,50000000);
 const row=r.calls.find(x=>x[0]==='upsert')[1];
 assert.equal(row.user_id,userId);assert.equal(row.cumulative_income,'123.45');assert.equal(row.fiscal_year,2027);assert.equal(row.income_ytd,undefined);
 assert.equal((await invoke('metrics',{action:'save',year:2027,person:'PM',income:'123.45',user_id:'other'})).status,400);
 assert.equal((await invoke('metrics',{action:'load'})).data.snapshot.income,999.99);
});
test('magic numbers reject masquerading MIME, DTD, invalid base64 and certificates',async()=>{
 assert.equal(inspectFile('image/png',png).ext,'png');
 for(const [mime,data] of [['image/jpeg',png],['application/xml',Buffer.from('<!DOCTYPE x><x/>').toString('base64')],['image/png','not-base64'],['image/png',Buffer.from('file').toString('base64')]])assert.throws(()=>inspectFile(mime,data));
 assert.equal((await invoke('document',{...fixture,mime:'application/x-pem-file'})).status,400);
 assert.equal((await invoke('document',{...fixture,file:'bad!'})).status,400);
 assert.equal(inspectFile('application/xml',Buffer.from('<?xml version="1.0"?><x/>').toString('base64')).ext,'xml');
});
test('private storage paths server-derived, list and download cannot specify another owner',async()=>{
 const r=await invoke('document',fixture);assert.equal(r.status,201);const c=r.calls.find(x=>x[0]==='upload');assert.match(c[1],new RegExp('^'+userId+'/2027/03/'));assert.equal(c[3].upsert,false);
 assert.equal((await invoke('document',{...fixture,path:'other'})).status,400);
 const l=await invoke('document',{action:'list',period:'2027-03'});assert.equal(l.data.files.length,1);assert.equal(l.calls.find(x=>x[0]==='list')[1],userId+'/2027/03');
 assert.equal((await invoke('document',{action:'download',period:'2027-03',id:'../other.png'})).status,400);
 assert.equal((await invoke('document',{action:'download',period:'2027-03',id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png'})).data.file,png);
});
test('OCR requires consent and provider, cash fuel is a conditional alert',async()=>{
 assert.equal((await invoke('document',{...fixture,action:'ocr'})).status,400);
 assert.equal((await invoke('document',{...fixture,action:'ocr',consentAI:true})).status,503);
 assert.equal(fuelFlag({combustible:true,formaPago:'01'}).risk,true);
 assert.equal(fuelFlag({combustible:true,formaPago:'03'}).risk,false);
});
