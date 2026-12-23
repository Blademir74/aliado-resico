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
