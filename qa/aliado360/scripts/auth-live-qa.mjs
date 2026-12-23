/**
 * Live A/B authentication gate. Run only against the owner's isolated QA Preview.
 * Secret input is JSON on stdin from auth-live-qa.ps1; no credentials, tokens or
 * upstream payloads are printed, saved, sent to other hosts or accepted as argv.
 */
import {pathToFileURL} from 'node:url';
const SUPABASE='https://muwhpvdillphgkuwsaec.supabase.co';
const MAILS=['qa-a-20261222@example.com','qa-b-20261222@example.com'];
const PERIOD='2026-12', DATE=PERIOD+'-01', ALT='2026-11-01';
const COOKIE='__Host-aliado_session';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const jwt=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const SHA=/^[a-f0-9]{40}$/;
const err=(label)=>new Error(label);
function guard(ok,label){if(!ok)throw err(label);}
export function validatedTarget(base,commit){
 let u;try{u=new URL(base)}catch{throw err('URL_PREVIEW_INVALIDA');}
 guard(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname==='/'&&/^aliadoresico-[a-z0-9]{8,16}-blademirs-projects\.vercel\.app$/.test(u.hostname),'URL_PREVIEW_NO_ES_INMUTABLE_DEL_PROYECTO');
 guard(SHA.test(commit||''),'SHA_COMPLETO_REQUERIDO');
 return u.origin;
}
export function validatedSecrets(x){
 guard(x&&typeof x==='object'&&!Array.isArray(x),'ENTRADA_INVALIDA');
 guard(typeof x.key==='string'&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(x.key),'SOLO_CLAVE_PUBLICABLE');
 guard(typeof x.bypass==='string'&&x.bypass.length>=12&&x.bypass.length<=300&&!/[\r\n]/.test(x.bypass),'BYPASS_QA_REQUERIDO');
 guard([x.a,x.b].every(p=>typeof p==='string'&&p.length>=12&&p.length<=128)&&x.a!==x.b,'CONTRASENAS_QA_DISTINTAS_Y_FUERTES');
 return x;
}
function strictJSON(r,label){
 guard((r.headers.get('content-type')||'').includes('application/json'),label+'_NO_JSON');
 return r.json().catch(()=>{throw err(label+'_JSON_INVALIDO')});
}
const input=(pue)=>({period:PERIOD,pue,ppd:'2000.00',prior:'0.00',retained:'0.00',sat:'',ordinary:true,reconciled:true});
const payload=(pue,revision=null)=>({input:input(pue),expectedRevision:revision});
const row=(pue)=>({period_start:ALT,pue_cents:pue,ppd_cents:0,prior_cents:0,retained_cents:0,ordinary:true,reconciled:true});
/**
 * Inject request only in unit tests. Network target is fixed/validated and redirects forbidden.
 * The two fixed emails are reserved example-domain fixtures, never arbitrary identities.
 */
export async function runLiveGate({base,commit,secrets,request=globalThis.fetch,onCheck=()=>{}}){
 const origin=validatedTarget(base,commit),s=validatedSecrets(secrets);
 const report={status:'NO_GO',commit,preview:origin,checks:[],period:PERIOD,fixtureAccounts:2,fixtureWrites:0,cleanup:'ADMIN_SCOPED_REQUIRED_IF_WRITES',replay:'NOT_TESTED'};
 const check=(ok,label)=>{report.checks.push({check:label,pass:!!ok});onCheck(label,!!ok);guard(ok,label);};
 const note=(ok,label)=>{report.checks.push({check:label,pass:!!ok});onCheck(label,!!ok);};
 const sessions=[];
 let failure=null;
 async function send(url,opts){
  try{return await request(url,{...opts,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(12000)});}
  catch{throw err('RED_O_TIMEOUT');}
 }
 async function app(action,{method='GET',body,token,bypass=true,originHeader=origin}={}){
  const headers={Accept:'application/json',...(bypass?{'x-vercel-protection-bypass':s.bypass}:{}),...(token?{Cookie:COOKIE+'='+token}:{}),...(method==='POST'?{Origin:originHeader,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json'}:{})};
  return send(origin+(action.startsWith('/')?action:'/api/rc5?action='+action),{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 }
 async function db(path,{token,method='GET',body}={}){
  const headers={Accept:'application/json',apikey:s.key,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json',Prefer:'return=representation'})};
  return send(SUPABASE+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 }
 const api=async(label,action,opts,expected)=>{
  const r=await app(action,opts);check(r.status===expected,label+'_HTTP_'+expected);
  check((r.headers.get('cache-control')||'').includes('no-store'),label+'_NO_STORE');
  return {r,data:await strictJSON(r,label)};
 };
 const own=async(label,session,amount,revision)=>{
  const {data}=await api(label,'load&period='+PERIOD,{token:session.token},200);
  check(data.closing?.input?.period===PERIOD&&data.closing?.input?.pue===amount&&data.closing?.revision===revision,label+'_VALORES');
 };
 function directPath(user,period=DATE,select='user_id,period_start,pue_cents,revision'){
  return '/rest/v1/resico_monthly_closures?'+new URLSearchParams({select,user_id:'eq.'+user,period_start:'eq.'+period});
 }
 async function login(email,password,label){
  const {r,data}=await api(label,'login',{method:'POST',body:{email,password}},200);
  check(data.authenticated===true&&Object.keys(data).length===1,label+'_NO_EXPOSICION_TOKEN');
  const header=r.headers.get('set-cookie')||'';
  const match=header.match(/^__Host-aliado_session=([^;]+);/i);
  check(!!match&&jwt.test(match[1])&&match[1].length<=3500&&/;\s*Path=\/(?:;|$)/i.test(header)&&/;\s*Secure(?:;|$)/i.test(header)&&/;\s*HttpOnly(?:;|$)/i.test(header)&&/;\s*SameSite=Strict(?:;|$)/i.test(header)&&!/(?:^|;)\s*Domain=/i.test(header),label+'_COOKIE_SEGURA');
  const age=Number(header.match(/Max-Age=(\d+)/i)?.[1]);check(age>0&&age<=1800,label+'_COOKIE_DURACION');
  const token=match[1],session={token,id:null,label};sessions.push(session);
  const auth=await db('/auth/v1/user',{token});check(auth.status===200,label+'_JWT_AUTH_REAL');
  const authData=await strictJSON(auth,label+'_AUTH');
  check(uuid.test(authData.id||'')&&authData.email?.toLowerCase()===email&&authData.is_anonymous===false,label+'_IDENTIDAD_CONFIRMADA');
  session.id=authData.id;
  await api(label+'_SESION','session',{token},200);
  return session;
 }
 async function logout(session){
  if(!session?.token)return;
  const token=session.token;
  const result=await api(session.label+'_LOGOUT','logout',{method:'POST',token,body:{}},200);
  check(result.data.authenticated===false&&/Max-Age=0/i.test(result.r.headers.get('set-cookie')||''),session.label+'_BORRA_COOKIE');
  note(result.data.revoked===true,session.label+'_REVOCACION_UPSTREAM');
  session.token=null;
  return token;
 }
 try{
  // The secret is never tested against any route except the validated immutable Preview.
  const publicProbe=await app('/api/health',{bypass:false});
  check([401,403,302,303,307,308].includes(publicProbe.status),'PREVIEW_PROTEGIDO_SIN_BYPASS');
  const health=await app('/api/health');check(health.status===200,'HEALTH_HTTP_200');
  const h=await strictJSON(health,'HEALTH');
  check(h.status==='alive'&&h.commit===commit&&/^7\.\d+\.0-qa\.\d+$/.test(h.version||''),'SHA_Y_VERSION_QA');
  const cfg=await app('/api/health?check=config');check(cfg.status===200,'CONFIG_HTTP_200');
  const config=await strictJSON(cfg,'CONFIG');
  check(config.status==='configured'&&config.commit===commit&&config.version===h.version,'CONFIG_PREVIEW');
  await api('ANON','load&period='+PERIOD,{},401);
  await api('JWT_INVALIDO','session',{token:'aaa.bbb.ccc'},401);
  await api('ORIGEN_AJENO','save',{method:'POST',body:{},originHeader:'https://invalid.example'},403);
  const a=await login(MAILS[0],s.a,'A'),b=await login(MAILS[1],s.b,'B');
  check(a.id!==b.id,'DOS_IDENTIDADES_REALES_DISTINTAS');
  // Abort rather than overwrite any pre-existing capture. Do not create arbitrary users.
  for(const session of [a,b]){
   const {data}=await api(session.label+'_PRECONDICION','load&period='+PERIOD,{token:session.token},200);
   check(data.closing===null,session.label+'_PERIODO_VACIO');
   const alt=await db(directPath(session.id,ALT),{token:session.token});
   check(alt.status===200,session.label+'_ALTERNO_HTTP_200');
   check((await strictJSON(alt,session.label+'_ALTERNO')).length===0,session.label+'_ALTERNO_VACIO');
  }
  // Distinct fixture values, now persisted via actual BFF; no secret/service role.
  const createA=await api('A_INSERTA','save',{method:'POST',token:a.token,body:payload('31000.00')},201);report.fixtureWrites++;
  check(createA.data.closing?.revision===1,'A_REVISION_1');
  await own('A_RECUPERA',a,'31000.00',1);
  const {data:bEmpty}=await api('B_NO_VE_A','load&period='+PERIOD,{token:b.token},200);
  check(bEmpty.closing===null,'B_NO_VE_A_FILA');
  const bReadA=await db(directPath(a.id),{token:b.token});check(bReadA.status===200,'RLS_B_GET_A_HTTP_200');
  check((await strictJSON(bReadA,'RLS_B_GET_A')).length===0,'RLS_B_GET_A_CERO');
  const bUpdateA=await db(directPath(a.id),{token:b.token,method:'PATCH',body:{pue_cents:1}});
  check(bUpdateA.status===200,'RLS_B_PATCH_A_HTTP_200');
  check((await strictJSON(bUpdateA,'RLS_B_PATCH_A')).length===0,'RLS_B_PATCH_A_CERO');
  const inject=await app('save',{method:'POST',token:b.token,body:{...payload('1.00'),user_id:a.id}});check(inject.status===400,'BFF_RECHAZA_OWNER_INYECTADO');
  const directInsert=await db('/rest/v1/resico_monthly_closures?select=period_start',{token:b.token,method:'POST',body:{...row(1),user_id:a.id}});
  check(directInsert.status===403,'RLS_RECHAZA_OWNER_INYECTADO');
  const createB=await api('B_INSERTA','save',{method:'POST',token:b.token,body:payload('42000.00')},201);report.fixtureWrites++;
  check(createB.data.closing?.revision===1,'B_REVISION_1');
  await own('B_RECUPERA',b,'42000.00',1);
  await own('A_INTEGRIDAD',a,'31000.00',1);
  const aReadB=await db(directPath(b.id),{token:a.token});check(aReadB.status===200,'RLS_A_GET_B_HTTP_200');
  check((await strictJSON(aReadB,'RLS_A_GET_B')).length===0,'RLS_A_GET_B_CERO');
  const aUpdateB=await db(directPath(b.id),{token:a.token,method:'PATCH',body:{pue_cents:1}});
  check(aUpdateB.status===200,'RLS_A_PATCH_B_HTTP_200');
  check((await strictJSON(aUpdateB,'RLS_A_PATCH_B')).length===0,'RLS_A_PATCH_B_CERO');
  await api('A_ACTUALIZA','save',{method:'POST',token:a.token,body:payload('32000.00',1)},200);
  await api('A_REVISION_OBSOLETA','save',{method:'POST',token:a.token,body:payload('33000.00',1)},409);
  await own('A_REVISION_2',a,'32000.00',2);
  await own('B_NO_MODIFICADO',b,'42000.00',1);
  // Application logout must remove browser cookie; verify stolen-JWT replay separately.
  const oldA=await logout(a),oldB=await logout(b);
  await api('POST_LOGOUT_SIN_COOKIE','session',{},401);
  let replayBlocked=true;
  for(const [label,token,id] of [['A',oldA,a.id],['B',oldB,b.id]]){
   const r=await app('session',{token});
   const appBlocked=r.status===401||r.status===403;note(appBlocked,label+'_REPLAY_BFF_BLOQUEADO');
   const direct=await db(directPath(id),{token});
   const directBlocked=direct.status===401||direct.status===403||(direct.status===200&&(await strictJSON(direct,label+'_REPLAY_REST')).length===0);
   note(directBlocked,label+'_REPLAY_REST_BLOQUEADO');replayBlocked&&=appBlocked&&directBlocked;
  }
  report.replay=replayBlocked?'BLOCKED':'ACTIVE_UNTIL_EXPIRY_OR_UNCERTAIN';
  report.status=report.checks.every(x=>x.pass)?'QA_AUTH_PERSISTENCIA_A_B_OK':'NO_GO_REPLAY_O_REVOCACION';
 }catch(e){failure=/^[A-Z0-9_]+$/.test(e?.message||'')?e.message:'FALLO_NO_CLASIFICADO';report.failure=failure;}
 finally{
  // Cleanly log out any active synthetic test sessions; no account deletes or broad SQL.
  for(const session of sessions.filter(x=>x.token)){
   try{const r=await app('logout',{method:'POST',token:session.token,body:{}});note(r.status===200,session.label+'_LOGOUT_CONTINGENCIA');}
   catch{note(false,session.label+'_LOGOUT_CONTINGENCIA');}
   session.token=null;
  }
  report.passed=report.checks.filter(x=>x.pass).length;report.failed=report.checks.filter(x=>!x.pass).length;
  report.cleanup=report.fixtureWrites?'ADMIN_REMOVE_ONLY_TWO_QA_USERS_FIXTURE_PERIODS':'VERIFY_NO_FIXTURES_BEFORE_RETRY';
 }
 return report;
}
async function readSecrets(){
 let size=0,parts=[];for await(const part of process.stdin){size+=part.length;guard(size<=8192,'ENTRADA_DEMASIADO_GRANDE');parts.push(part);}
 let parsed;try{parsed=JSON.parse(Buffer.concat(parts).toString('utf8').replace(/^\uFEFF/,''))}catch{throw err('ENTRADA_JSON_INVALIDA');}
 return parsed;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [, ,base,commit]=process.argv;validatedTarget(base,commit);
  const secrets=await readSecrets();
  const report=await runLiveGate({base,commit,secrets,onCheck:(name,pass)=>console.log((pass?'OK ':'FAIL ')+name)});
  console.log('AUTH_LIVE_QA='+JSON.stringify(report));process.exitCode=report.status==='QA_AUTH_PERSISTENCIA_A_B_OK'?0:2;
 }catch(e){console.log('AUTH_LIVE_QA='+JSON.stringify({status:'NO_GO',failure:/^[A-Z0-9_]+$/.test(e?.message||'')?e.message:'ENTRADA_INVALIDA'}));process.exitCode=2;}
}
