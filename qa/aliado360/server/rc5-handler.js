import {monthlyClosing} from '../public/closing.js';
import {z} from 'zod';
import {config} from './security.js';
export {config} from './security.js';
const COOKIE='__Host-aliado_session', MAX_BODY=4096;
const select='period_start,pue_cents,ppd_cents,prior_cents,retained_cents,sat_cents,ordinary,reconciled,revision,updated_at';
const periodRx=/^202[67]-(0[1-9]|1[0-2])$/;
const jwtRx=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const apiError=(status,message)=>Object.assign(new Error(message),{status});
function cookie(token,maxAge){return COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+maxAge;}
function readCookie(req){
 const found=String(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));
 if(found.length!==1)return null;
 const token=found[0].slice(COOKIE.length+1);
 return token.length<=3500&&jwtRx.test(token)?token:null;
}
function respond(res,status,obj){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(obj));}
function originCheck(req,allowedOrigin){
 const host=req.headers.host;
 const expected=allowedOrigin??(typeof host==='string'&&/^[a-z0-9.-]+(?::\d+)?$/i.test(host)?'https://'+host:null);
 if(!expected||req.headers.origin!==expected)throw apiError(403,'Origen no autorizado.');
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')throw apiError(403,'Origen no autorizado.');
}
async function readBody(req){
 if(!/^application\/json(?:;|$)/i.test(String(req.headers['content-type']||'')))throw apiError(415,'Se requiere JSON.');
 if(Number(req.headers['content-length']||0)>MAX_BODY)throw apiError(413,'Solicitud demasiado grande.');
 let value=req.body;
 if(value===undefined){
  let bytes=0,chunks=[];for await(const chunk of req){bytes+=Buffer.byteLength(chunk);if(bytes>MAX_BODY)throw apiError(413,'Solicitud demasiado grande.');chunks.push(Buffer.from(chunk));}value=Buffer.concat(chunks).toString();
 }
 if(Buffer.isBuffer(value))value=value.toString('utf8');
 if(typeof value==='string'){if(Buffer.byteLength(value)>MAX_BODY)throw apiError(413,'Solicitud demasiado grande.');try{value=JSON.parse(value)}catch{throw apiError(400,'JSON inválido.');}}
 if(!value||typeof value!=='object'||Array.isArray(value)||Buffer.byteLength(JSON.stringify(value))>MAX_BODY)throw apiError(400,'Solicitud inválida.');
 return value;
}
const exactly=(obj,keys)=>Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function validateInput(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||!exactly(input,['period','pue','ppd','prior','retained','sat','ordinary','reconciled'])||typeof input.ordinary!=='boolean'||typeof input.reconciled!=='boolean')throw apiError(400,'Captura inválida.');
 try{return monthlyClosing(input)}catch{throw apiError(400,'Importes o periodo inválidos.');}
}
function encodeRow(input,result){return {period_start:input.period+'-01',pue_cents:result.pue,ppd_cents:result.ppd,prior_cents:result.prior,retained_cents:result.retained,sat_cents:result.sat,ordinary:input.ordinary,reconciled:input.reconciled};}
function decodeRow(row,period){
 if(!row||row.period_start!==period+'-01'||!Number.isSafeInteger(row.revision)||row.revision<1)throw apiError(502,'Respuesta de datos inválida.');
 const amount=n=>{if(!Number.isSafeInteger(n)||n<0)throw apiError(502,'Respuesta de datos inválida.');return (n/100).toFixed(2);};
 const input={period,pue:amount(row.pue_cents),ppd:amount(row.ppd_cents),prior:amount(row.prior_cents),retained:amount(row.retained_cents),sat:row.sat_cents===null?'':amount(row.sat_cents),ordinary:row.ordinary,reconciled:row.reconciled};
 const result=validateInput(input);return {input,revision:row.revision,result};
}
export function createHandler({env=process.env,request=globalThis.fetch,allowedOrigin}={}){
 return async(req,res)=>{
  try{
   const u=new URL(req.url,'https://aliado.invalid'),action=u.searchParams.get('action');
   if(u.searchParams.getAll('action').length!==1||[...u.searchParams.keys()].some(k=>k!=='action'&&!(action==='load'&&k==='period'))||u.searchParams.getAll('period').length>1||!['session','login','logout','load','save','access-config'].includes(action))throw apiError(404,'Ruta no disponible.');
   const wanted=['login','logout','save'].includes(action)?'POST':'GET';
   if(req.method!==wanted){res.setHeader('Allow',wanted);throw apiError(405,'Método no permitido.');}
   if(wanted==='POST')originCheck(req,allowedOrigin);
   const captchaRequired=env.REQUIRE_TURNSTILE==='true';
   const validSiteKey=typeof env.TURNSTILE_SITE_KEY==='string'&&/^[A-Za-z0-9_-]{10,100}$/.test(env.TURNSTILE_SITE_KEY);
   if(action==='access-config'){if(captchaRequired&&!validSiteKey)throw apiError(503,'Protección de acceso no configurada.');return respond(res,200,{turnstileRequired:captchaRequired,siteKey:captchaRequired?env.TURNSTILE_SITE_KEY:null});}
   const token=readCookie(req);
   // Missing credentials are classified before configuration lookup.
   if(!token&&!['login','logout'].includes(action))throw apiError(401,'Inicia sesión.');
   if(action==='logout'&&!token){res.setHeader('Set-Cookie',cookie('',0));return respond(res,200,{authenticated:false});}
   const {url,key}=config(env);
   async function upstream(path,{method='GET',access,body,prefer}={}){
    const headers={apikey:key,Accept:'application/json'};
    if(access)headers.Authorization='Bearer '+access;
    if(body!==undefined)headers['Content-Type']='application/json';
    if(prefer)headers.Prefer=prefer;
    let r;try{r=await request(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000),redirect:'error'});}catch{throw apiError(503,'Servicio temporalmente no disponible.');}
    let data=null;try{if(r.status!==204)data=await r.json();}catch{}
    return {status:r.status,ok:r.ok,data};
   }
   async function verified(access){
    const r=await upstream('/auth/v1/user',{access});
    if(r.status===401||r.status===403)throw apiError(401,'Sesión vencida o inválida.');
    if(!r.ok)throw apiError(503,'No se pudo verificar la sesión.');
    if(typeof r.data?.id!=='string'||r.data.is_anonymous!==false)throw apiError(403,'Se requiere una cuenta identificada.');
    const session=await upstream('/rest/v1/rpc/aliado_session_active',{method:'POST',access,body:{}});
    if(!session.ok)throw apiError(503,'No se pudo verificar la sesión activa.');
    if(session.data!==true)throw apiError(401,'Sesión terminada.');
    return r.data.id;
   }
   if(action==='login'){
    const body=await readBody(req);
    if(!z.object({email:z.email().max(254),password:z.string().min(1).max(128),captchaToken:z.string().min(1).max(2048).optional()}).strict().safeParse(body).success)throw apiError(400,'Credenciales inválidas.');
    if(captchaRequired&&(!validSiteKey||!body.captchaToken))throw apiError(validSiteKey?400:503,'Completa la verificación antibot.');
    // Supabase Auth validates Turnstile via its native CAPTCHA integration (single-use token).
    const r=await upstream('/auth/v1/token?grant_type=password',{method:'POST',body:{email:body.email,password:body.password,...(captchaRequired?{gotrue_meta_security:{captcha_token:body.captchaToken}}:{})}});
    if(r.status===429)throw apiError(429,'Demasiados intentos. Intenta más tarde.');
    if(r.status===400||r.status===401||r.status===403)throw apiError(401,'Credenciales inválidas o cuenta no confirmada.');
    if(!r.ok)throw apiError(503,'Inicio de sesión no disponible.');
    const access=r.data?.access_token,expires=r.data?.expires_in;
    if(typeof access!=='string'||access.length>3500||!jwtRx.test(access)||!Number.isFinite(expires)||expires<1)throw apiError(502,'Sesión no válida.');
    await verified(access);
    res.setHeader('Set-Cookie',cookie(access,Math.min(1800,Math.floor(expires))));
    return respond(res,200,{authenticated:true});
   }
   if(action==='logout'){
    res.setHeader('Set-Cookie',cookie('',0));
    try{const r=await upstream('/auth/v1/logout?scope=local',{method:'POST',access:token});return respond(res,200,{authenticated:false,revoked:r.ok});}catch{return respond(res,200,{authenticated:false,revoked:false});}
   }
   const owner=await verified(token);
   // Identity comes only from verified Supabase Auth. RLS remains the independent boundary.
   if(action==='session')return respond(res,200,{authenticated:true});
   if(action==='load'){
    const period=u.searchParams.get('period');if(!periodRx.test(period||''))throw apiError(400,'Periodo inválido.');
    const params=new URLSearchParams({select,period_start:'eq.'+period+'-01',user_id:'eq.'+owner,limit:'1'});
    const r=await upstream('/rest/v1/resico_monthly_closures?'+params,{access:token});
    if(!r.ok)throw apiError(r.status===401?401:r.status===403?403:503,'No se pudo recuperar el cierre.');
    if(!Array.isArray(r.data)||r.data.length>1)throw apiError(502,'Respuesta de datos inválida.');
    return respond(res,200,{closing:r.data.length?decodeRow(r.data[0],period):null});
   }
   const body=await readBody(req);
   if(!exactly(body,['input','expectedRevision'])||!(body.expectedRevision===null||(Number.isSafeInteger(body.expectedRevision)&&body.expectedRevision>0&&body.expectedRevision<2147483647)))throw apiError(400,'Solicitud de guardado inválida.');
   const result=validateInput(body.input),row=encodeRow(body.input,result),period=body.input.period;
   let path='/rest/v1/resico_monthly_closures',method='POST';
   const params=new URLSearchParams({select});
   if(body.expectedRevision!==null){method='PATCH';params.set('period_start','eq.'+row.period_start);params.set('user_id','eq.'+owner);params.set('revision','eq.'+body.expectedRevision);delete row.period_start;}
   const r=await upstream(path+'?'+params,{method,access:token,body:row,prefer:'return=representation'});
   if(r.status===409)throw apiError(409,'Existe una versión previa. Recupera el cierre antes de actualizar.');
   if(!r.ok)throw apiError(r.status===401?401:r.status===403?403:503,'No se pudo guardar el cierre.');
   if(!Array.isArray(r.data)||r.data.length!==1){if(method==='PATCH'&&Array.isArray(r.data)&&r.data.length===0)throw apiError(409,'El cierre cambió. Recupera su última versión.');throw apiError(502,'Respuesta de datos inválida.');}
   return respond(res,method==='POST'?201:200,{closing:decodeRow(r.data[0],period)});
  }catch(e){if(e.status===401)res.setHeader('Set-Cookie',cookie('',0));return respond(res,e.status||500,{error:e.status?e.message:'No se pudo completar la operación.'});}
 };
}
