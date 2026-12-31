// Session remains in an HttpOnly cookie. No token, password or fiscal record in browser storage.
export async function accountRequest(action,{period,body}={}){
 const params=new URLSearchParams({action});if(period)params.set('period',period);
 const opts={method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',redirect:'error'};
 if(body!==undefined){opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify(body);}
 let r;try{r=await fetch('/api/rc5?'+params,opts);}catch{throw Object.assign(new Error('Servicio de cuenta no disponible.'),{status:503});}
 let data;try{data=await r.json();}catch{throw Object.assign(new Error('Servicio de cuenta no disponible.'),{status:r.status===401?401:503});}
 if(!r.ok)throw Object.assign(new Error(typeof data.error==='string'?data.error:'Operación no disponible.'),{status:r.status});
 return data;
}

// All authenticated integrations use the same HttpOnly cookie; never obtain a JWT in the DOM.
export async function proxyRequest(kind,body){
 const paths={assistant:'/api/gemini-proxy',document:'/api/document-ocr',metrics:'/api/fiscal-metrics'};
 if(!Object.hasOwn(paths,kind))throw new Error('Operación no disponible.');
 let r;try{r=await fetch(paths[kind],{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});}catch{throw Object.assign(new Error('Servicio no disponible.'),{status:503});}
 let data;try{data=await r.json();}catch{throw Object.assign(new Error('Respuesta no disponible.'),{status:r.status===401?401:503});}
 if(!r.ok)throw Object.assign(new Error(typeof data.error==='string'?data.error:'Operación no disponible.'),{status:r.status});
 return data;
}

// Site key is public; Supabase native CAPTCHA must be enabled separately.
let challengeScript;
export async function mountChallenge(container,siteKey,{onToken,onReset}){
 if(!/^[A-Za-z0-9_-]{10,100}$/.test(siteKey))throw Error('Protección de acceso inválida.');
 if(!window.turnstile){
  if(!challengeScript)challengeScript=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.onload=resolve;script.onerror=()=>reject(Error('No se pudo cargar la verificación.'));document.head.append(script);
  });
  await challengeScript;
 }
 if(!container.isConnected)return null;
 return window.turnstile.render(container,{sitekey:siteKey,callback:onToken,'expired-callback':onReset,'error-callback':onReset});
}
export function resetChallenge(id){if(id!==null&&window.turnstile)window.turnstile.reset(id);}
