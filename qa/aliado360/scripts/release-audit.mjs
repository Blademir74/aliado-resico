// Read-only operational gate. No credentials, no external provider calls, no writes.
// Remote: the canonical domain only, sequential GET with no redirects.
// Local: 100 synthetic clients, 4 GET each, exclusively loopback.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const PROD='https://aliadoresico.vercel.app';
const FILES=['account.js','app.js','cfdi.js','closing.js','fiscal-core.js','index.html','marca.svg','reconcile.js','rules.js','styles.css'];
const SHA=/^[a-f0-9]{40}$/;
const publicOrigin=()=>PROD;
export function localOrigin(base){
 const u=new URL(base);
 if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.pathname!=='/'||u.username||u.password||u.search||u.hash)throw Error('SOLO_LOOPBACK');
 return u.origin;
}
const headersOk=(h)=>h.get('content-security-policy')?.includes("frame-ancestors 'none'")&&!/unsafe-inline|unsafe-eval/.test(h.get('content-security-policy')||'')&&h.get('x-frame-options')==='DENY'&&h.get('x-content-type-options')==='nosniff'&&h.get('referrer-policy')==='no-referrer';
const hstsOk=h=>/max-age=31536000/i.test(h.get('strict-transport-security')||'')&&/includeSubDomains/i.test(h.get('strict-transport-security')||'');
const q=(v,x)=>v.length?v[Math.ceil(v.length*x)-1]:null;
function summary(rows){const times=rows.map(x=>x.ms).sort((a,b)=>a-b);return {requests:rows.length,statusExpected:rows.filter(x=>x.httpOk).length,under2300ms:rows.filter(x=>x.ms<2300).length,p50Ms:q(times,.5),p95Ms:q(times,.95),p99Ms:q(times,.99),maxMs:times.at(-1)};}
async function read(origin,path,expected,request){
 const start=performance.now();
 try{const r=await request(origin+path,{method:'GET',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(12000)});const bytes=Buffer.from(await r.arrayBuffer());return {result:{path,status:r.status,httpOk:r.status===expected,ms:Math.round(performance.now()-start)},bytes,headers:r.headers};}
 catch{return {result:{path,status:0,httpOk:false,ms:Math.round(performance.now()-start)},bytes:Buffer.alloc(0),headers:new Headers()};}
}
function safeJSON(bytes){try{return JSON.parse(bytes.toString('utf8'));}catch{return null;}}
export async function publicAudit({commit,manifest,request=globalThis.fetch}){
 if(!SHA.test(commit||'')||!manifest||Object.keys(manifest.files||{}).sort().join(',')!==FILES.join(',')||!FILES.every(f=>/^[a-f0-9]{64}$/.test(manifest.files[f])))throw Error('SHA_Y_MANIFIESTO_REQUERIDOS');
 const routes=[...FILES.map(f=>({path:f==='index.html'?'/':'/'+f,status:200,file:f})),{path:'/api/health',status:200,health:'alive'},{path:'/api/health?check=config',status:200,health:'configured'},{path:'/api/rc5?action=session',status:401,auth:true},{path:'/api/rc5?action=load&period=2026-12',status:401,auth:true},{path:'/api/gemini-proxy',status:401,postOnly:true},{path:'/api/document-ocr',status:401,postOnly:true}];
 const rows=[];
 for(const p of routes){
  const {result,bytes,headers}=await read(publicOrigin(),p.path,p.status,request);
  // GET may correctly be rejected by a POST-only endpoint; this does not prove its POST JWT gate.
  if(p.postOnly){result.httpOk=[401,405].includes(result.status);result.postAuthTested=false;}
  result.headersOk=!!headersOk(headers);result.hsts=!!hstsOk(headers);result.hstsPreload=/\bpreload\b/i.test(headers.get('strict-transport-security')||'');
  if(p.file)result.sha256Match=createHash('sha256').update(bytes).digest('hex')===manifest.files[p.file];
  if(p.health){const d=safeJSON(bytes);result.healthOk=d?.status===p.health&&d?.commit===commit&&d?.version===manifest.version;result.healthStatus=['alive','configured','unconfigured'].includes(d?.status)?d.status:null;}
  if(p.auth){const d=safeJSON(bytes);result.app401=d?.error==='Inicia sesión.';const cookie=headers.get('set-cookie')||'';result.cookieSafe=/HttpOnly/i.test(cookie)&&/Secure/i.test(cookie)&&/SameSite=Strict/i.test(cookie)&&/Max-Age=0/i.test(cookie);}
  rows.push(result);
 }
 const failures=rows.filter(r=>!r.httpOk||r.ms>=2300||!r.headersOk||!r.hsts||!r.hstsPreload||r.sha256Match===false||r.healthOk===false||r.app401===false||r.cookieSafe===false).map(r=>r.path);
 // Even a green public probe is not a launch certification: no real identities, DB or providers.
 return {status:failures.length?'NO_GO_PUBLIC_GATE':'PUBLIC_READ_ONLY_OK_AUTH_AND_SECURITY_REMAIN',target:PROD,commit,version:manifest.version,...summary(rows),failures,rows,productionWrites:0,providerCalls:0,realAuthTested:false};
}
export async function localLoad({base,request=globalThis.fetch}){
 const origin=localOrigin(base),routes=[['/',200],['/app.js',200],['/api/health',200],['/api/rc5?action=session',401]];
 const rows=[],start=performance.now();
 await Promise.all(Array.from({length:100},async()=>{for(const [path,expected] of routes){const {result}=await read(origin,path,expected,request);rows.push(result);}}));
 const stats=summary(rows);
 return {status:stats.statusExpected===400&&stats.under2300ms===400?'LOCAL_LOAD_OK':'LOCAL_LOAD_FAIL',environment:'loopback',syntheticClients:100,...stats,totalMs:Math.round(performance.now()-start),productionWrites:0,providerCalls:0,realAuthTested:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [, ,mode,arg]=process.argv;
  if(!['--public','--local'].includes(mode)||!arg||process.argv.length!==4)throw Error('USO: node scripts/release-audit.mjs --local http://127.0.0.1:4173/ | --public SHA_COMPLETO');
  const result=mode==='--local'?await localLoad({base:arg}):await publicAudit({commit:arg,manifest:JSON.parse(await readFile(new URL('../manifest.json',import.meta.url),'utf8'))});
  console.log('RELEASE_AUDIT='+JSON.stringify(result));process.exitCode=result.status==='LOCAL_LOAD_OK'||result.status==='PUBLIC_READ_ONLY_OK_AUTH_AND_SECURITY_REMAIN'?0:2;
 }catch(e){console.log('RELEASE_AUDIT='+JSON.stringify({status:'NO_GO',failure:/^[A-Z0-9_]+$/.test(e.message)?e.message:'ENTRADA_O_RED_INVALIDA'}));process.exitCode=2;}
}
