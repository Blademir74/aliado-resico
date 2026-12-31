// Health checks never contact upstream or expose credentials, user records, or stack traces.
import pkg from '../package.json' with {type:'json'};
import {config} from './rc5-handler.js';
export function createHealthHandler({env=process.env}={}){
 return (req,res)=>{
  const reply=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(data));};
  if(req.method!=='GET'){res.setHeader('Allow','GET');return reply(405,{error:'Método no permitido.'});}
  const u=new URL(req.url,'https://aliado.invalid');
  if(u.pathname!=='/api/health'||[...u.searchParams.keys()].some(k=>k!=='check')||u.searchParams.getAll('check').length>1)return reply(404,{error:'Ruta no disponible.'});
  const check=u.searchParams.get('check')||'live';
  if(check!=='live'&&check!=='config')return reply(404,{error:'Ruta no disponible.'});
  const commit=/^[a-f0-9]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA||'')?env.VERCEL_GIT_COMMIT_SHA:undefined;
  const build={version:pkg.version,...(commit?{commit}:{})};
  if(check==='live')return reply(200,{status:'alive',...build});
  // Only checks local configuration format and target; NOT DB/API uptime, Auth or schema.
  try{config(env);return reply(200,{status:'configured',...build});}
  catch{return reply(503,{status:'unconfigured',...build});}
 };
}
