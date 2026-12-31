import {createClient} from '@supabase/supabase-js';
import {z} from 'zod';
export const SUPABASE_URL='https://muwhpvdillphgkuwsaec.supabase.co';
export const COOKIE='__Host-aliado_session';
export const jwtRx=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
export const apiError=(status,message)=>Object.assign(new Error(message),{status});
export function config(env){
 const url=env.SUPABASE_URL,key=env.SUPABASE_PUBLISHABLE_KEY;
 if(url!==SUPABASE_URL||typeof key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw apiError(503,'Integración no configurada.');
 return {url,key};
}
export function respond(res,status,obj){
 res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(obj));
}
export function sameOrigin(req,allowedOrigin){
 const host=req.headers.host,expected=allowedOrigin??(typeof host==='string'&&/^[a-z0-9.-]+(?::\d+)?$/i.test(host)?'https://'+host:null);
 if(!expected||req.headers.origin!==expected||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))throw apiError(403,'Origen no autorizado.');
}
export function getAccess(req,allowedOrigin){
 // A bearer request may omit Origin (server-to-server); browsers with a cookie require same-origin.
 const auth=req.headers.authorization;
 const cookies=String(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));
 if(auth!==undefined){
  if(typeof auth!=='string'||!auth.startsWith('Bearer ')||cookies.length)throw apiError(401,'Inicia sesión.');
  const token=auth.slice(7);
  if(token.length>3500||!jwtRx.test(token))throw apiError(401,'Inicia sesión.');
  if(req.headers.origin||req.headers['sec-fetch-site'])sameOrigin(req,allowedOrigin);
  return token;
 }
 if(cookies.length!==1)throw apiError(401,'Inicia sesión.');
 const token=cookies[0].slice(COOKIE.length+1);
 if(token.length>3500||!jwtRx.test(token))throw apiError(401,'Inicia sesión.');
 sameOrigin(req,allowedOrigin);
 return token;
}
export function scopedClient({env,token,request=globalThis.fetch,clientFactory=createClient}){
 const {url,key}=config(env);
 // Fixed origin, no redirect, never forward credentials outside Supabase.
 return clientFactory(url,key,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{headers:{Authorization:'Bearer '+token},fetch:(input,options={})=>{
   const dest=new URL(typeof input==='string'||input instanceof URL?input:input.url);
   if(dest.origin!==url)throw apiError(503,'Destino no autorizado.');
   return request(input,{...options,redirect:'error',signal:AbortSignal.timeout(12000)});
  }}
 });
}
export async function verifiedClient({env,token,request,clientFactory}){
 const client=scopedClient({env,token,request,clientFactory});
 const {data,error}=await client.auth.getUser(token);
 if(error){if([400,401,403].includes(error.status))throw apiError(401,'Sesión inválida.');throw apiError(503,'Verificación no disponible.');}
 const u=data?.user;
 if(!u||!z.uuid().safeParse(u.id).success||u.is_anonymous!==false)throw apiError(403,'Cuenta identificada requerida.');
 const session=await client.rpc('aliado_session_active');
 if(session.error)throw apiError(503,'No se pudo verificar la sesión activa.');
 if(session.data!==true)throw apiError(401,'Sesión terminada.');
 return {client,userId:u.id};
}
export async function readJSON(req,max=4096){
 if(!/^application\/json(?:;|$)/i.test(String(req.headers['content-type']||'')))throw apiError(415,'Se requiere JSON.');
 const cl=req.headers['content-length'];if(cl!==undefined&&(!/^\d+$/.test(String(cl))||Number(cl)>max))throw apiError(413,'Solicitud demasiado grande.');
 let value=req.body;
 if(value===undefined){let n=0,parts=[];for await(const c of req){n+=Buffer.byteLength(c);if(n>max)throw apiError(413,'Solicitud demasiado grande.');parts.push(Buffer.from(c));}value=Buffer.concat(parts);}
 if(Buffer.isBuffer(value))value=value.toString('utf8');
 if(typeof value==='string'){if(Buffer.byteLength(value)>max)throw apiError(413,'Solicitud demasiado grande.');try{value=JSON.parse(value)}catch{throw apiError(400,'JSON inválido.');}}
 if(!value||typeof value!=='object'||Array.isArray(value)||Buffer.byteLength(JSON.stringify(value))>max)throw apiError(400,'Solicitud inválida.');
 return value;
}
export function parse(schema,x){const r=schema.safeParse(x);if(!r.success)throw apiError(400,'Datos inválidos.');return r.data;}
