// Conciliación documental local. No verifica firma, vigencia, pago bancario ni base de impuesto.
const CFDI='http://www.sat.gob.mx/cfd/4', TFD='http://www.sat.gob.mx/TimbreFiscalDigital', PAY='http://www.sat.gob.mx/Pagos20';
const RFC=/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
const UUID=/^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;
const MONTH=/^202[67]-(0[1-9]|1[0-2])$/;
const a=(n,k)=>n.getAttribute(k)||'';
const children=(n,ns,name)=>Array.from(n.children||[]).filter(x=>x.namespaceURI===ns&&x.localName===name);
function one(n,ns,name){const x=children(n,ns,name);if(x.length!==1)throw Error('ESTRUCTURA');return x[0];}
function identity(s,regex){const v=s.toUpperCase();if(!regex.test(v))throw Error('IDENTIDAD');return v;}
function date(s){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s))throw Error('FECHA');const d=new Date(s+'Z');if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,19)!==s)throw Error('FECHA');return s;}
function amount(s){if(!/^\d{1,15}(\.\d{1,6})?$/.test(s))throw Error('IMPORTE');return s;}
const currency=s=>{if(!/^[A-Z]{3}$/.test(s))throw Error('MONEDA');return s;};
// Cap for arithmetic on the conservative MXN subset; no binary rounding.
export function mxnCents(s){
 const m=/^(\d{1,9})(?:\.(\d{1,6}))?$/.exec(s||'');
 if(!m||(m[2]||'').slice(2).match(/[1-9]/))return null;
 return Number(m[1])*100+Number((m[2]||'').slice(0,2).padEnd(2,'0'));
}
function positiveInt(s){if(!/^[1-9]\d{0,4}$/.test(s))throw Error('PARCIALIDAD');return Number(s);}
function uuid(s){return identity(s,UUID);}
export function parseLedgerCfdi(xml,rfc,Parser=globalThis.DOMParser){
 if(typeof xml!=='string'||xml.length>1048576||/<!\s*(DOCTYPE|ENTITY)/i.test(xml))throw Error('XML_NO_ADMITIDO');
 if(!RFC.test(rfc))throw Error('RFC');
 const doc=new Parser().parseFromString(xml,'application/xml'), n=doc.documentElement;
 if(doc.getElementsByTagName('parsererror').length||n?.localName!=='Comprobante'||n.namespaceURI!==CFDI||a(n,'Version')!=='4.0')throw Error('CFDI_4');
 const emisor=identity(a(one(n,CFDI,'Emisor'),'Rfc'),RFC), receptor=identity(a(one(n,CFDI,'Receptor'),'Rfc'),RFC);
 if((emisor!==rfc&&receptor!==rfc)||emisor===receptor)throw Error('RFC_AJENO_O_AUTOCOMPROBANTE');
 const complement=children(n,CFDI,'Complemento');
 if(complement.length!==1)throw Error('ESTRUCTURA');
 const id=uuid(a(one(complement[0],TFD,'TimbreFiscalDigital'),'UUID'));
 const fecha=date(a(n,'Fecha')),tipo=a(n,'TipoDeComprobante'),metodo=a(n,'MetodoPago'),moneda=currency(a(n,'Moneda')),total=amount(a(n,'Total'));
 if(!['I','E','P','N','T'].includes(tipo))throw Error('TIPO');
 const related=children(n,CFDI,'CfdiRelacionados').flatMap(x=>children(x,CFDI,'CfdiRelacionado').map(z=>uuid(a(z,'UUID'))));
 if(related.length>100)throw Error('LIMITE');
 const pagos=children(complement[0],PAY,'Pagos');
 const payments=[];
 if(tipo==='P'){
  if(pagos.length!==1||a(pagos[0],'Version')!=='2.0'||moneda!=='XXX'||mxnCents(total)!==0||metodo)throw Error('REP_2');
  const nodes=children(pagos[0],PAY,'Pago');
  if(nodes.length===0||nodes.length>100)throw Error('LIMITE');
  let count=0;
  for(const [index,p] of nodes.entries()){
   const when=date(a(p,'FechaPago')),money=currency(a(p,'MonedaP')),mont=amount(a(p,'Monto'));
   const docs=children(p,PAY,'DoctoRelacionado');
   count+=docs.length;if(!docs.length||count>100)throw Error('LIMITE');
   const entries=docs.map(d=>({
    invoice:uuid(a(d,'IdDocumento')),currency:currency(a(d,'MonedaDR')),equivalence:a(d,'EquivalenciaDR'),
    number:positiveInt(a(d,'NumParcialidad')),previous:amount(a(d,'ImpSaldoAnt')),paid:amount(a(d,'ImpPagado')),remaining:amount(a(d,'ImpSaldoInsoluto')),
    taxObject:a(d,'ObjetoImpDR')
   }));
   payments.push({index,when,currency:money,mont,entries});
  }
 }else if(pagos.length)throw Error('ESTRUCTURA');
 return {uuid:id,fecha,tipo,metodo:metodo||'N/A',moneda,total,emisor,receptor,direccion:emisor===rfc?'Emitido':'Recibido',related,payments};
}
export async function inspectLedgerXml(xml,rfc,Parser=globalThis.DOMParser){
 const item=parseLedgerCfdi(xml,rfc,Parser);
 // SHA-256 of complete imported text: same UUID with different XML is quarantined, not first-wins.
 const hash=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(xml));
 return {...item,fingerprint:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')};
}
const messages=Object.freeze({
 LINK:'Vínculo y cadena conciliables; confirmar vigencia y cobro',
 OUT:'Periodo de pago distinto al seleccionado',
 DUP:'Parcialidad repetida: revisar posible duplicación',
 MISSING:'Falta factura original PPD',
 ID:'Emisor o receptor no coincide',
 TYPE:'Documento relacionado no es factura PPD',
 CURRENCY:'Moneda, equivalencia o precisión fuera de alcance MXN',
 BAL:'Saldo o parcialidad no cuadra',
 CHAIN:'Falta parcialidad previa, saldo o fecha incoherente',
 GROUP:'Monto del Pago no cuadra con documentos relacionados',
 ADJUST:'Nota de crédito/relación: revisar ajustes',
 CONFLICT:'UUID conflictivo: comprobantes excluidos',
 DATE:'Fecha del pago requiere revisión',
 TAX:'Objeto de impuesto no reconocido: revisar'
});
export function describeStatus(k){return messages[k]||k;}
export function reconcileLedger(input,period){
 if(!MONTH.test(period)||!Array.isArray(input)||input.length>100)throw Error('PERIODO_O_LIMITE');
 const map=new Map(), conflicts=new Set();let duplicates=0;
 for(const d of input){
  if(!/^[a-f0-9]{64}$/.test(d.fingerprint||''))throw Error('HUELLA');
  if(conflicts.has(d.uuid))continue;
  const old=map.get(d.uuid);
  if(old){if(old.fingerprint===d.fingerprint)duplicates++;else{conflicts.add(d.uuid);map.delete(d.uuid);}continue;}
  map.set(d.uuid,d);
 }
 const docs=[...map.values()], adjustments=new Set(docs.filter(d=>d.tipo==='E'||d.tipo==='I').flatMap(d=>d.related));
 const rows=docs.map(d=>({...d,revision:d.tipo==='P'?'REP · se revisa por fecha de pago':d.tipo==='E'?'Nota de crédito · revisar aplicación':d.tipo==='I'&&d.metodo==='PPD'?'PPD · vincular cobros':d.tipo==='I'&&d.metodo==='PUE'?'PUE · confirmar cobro real':'Revisar naturaleza contable'}));
 const entries=[],chains=new Map();
 for(const rep of docs.filter(d=>d.tipo==='P')){
  for(const p of rep.payments){
   const paid=p.entries.map(x=>mxnCents(x.paid)), ptotal=mxnCents(p.mont);
   const groupOK=p.currency==='MXN'&&ptotal!==null&&ptotal>0&&p.entries.every((x,i)=>x.currency==='MXN'&&(!x.equivalence||/^1(?:\.0{1,10})?$/.test(x.equivalence))&&paid[i]!==null&&paid[i]>0)&&paid.reduce((s,n)=>s+n,0)===ptotal;
   for(const x of p.entries){
    const invoice=map.get(x.invoice), flags=new Set(), prev=mxnCents(x.previous), received=mxnCents(x.paid), left=mxnCents(x.remaining);
    if(conflicts.has(x.invoice))flags.add('CONFLICT');
    else if(!invoice)flags.add('MISSING');
    else{
     if(invoice.tipo!=='I'||invoice.metodo!=='PPD')flags.add('TYPE');
     if(invoice.emisor!==rep.emisor||invoice.receptor!==rep.receptor)flags.add('ID');
     if(invoice.moneda!==x.currency||invoice.moneda!=='MXN')flags.add('CURRENCY');
     if(p.when<invoice.fecha||p.when>rep.fecha)flags.add('DATE');
     if(adjustments.has(invoice.uuid)||invoice.related.length)flags.add('ADJUST');
    }
    if(p.currency!=='MXN'||x.currency!=='MXN'||(x.equivalence&&!/^1(?:\.0{1,10})?$/.test(x.equivalence))||[prev,received,left].includes(null))flags.add('CURRENCY');
    if([prev,received,left].every(n=>n!==null)&&(received<=0||prev-received!==left))flags.add('BAL');
    if(!groupOK)flags.add('GROUP');
    if(!['01','02','03','04','05','06','07','08'].includes(x.taxObject))flags.add('TAX');
    const e={rep:rep.uuid,invoice:x.invoice,direction:rep.direccion,when:p.when,partial:x.number,currency:x.currency,previous:x.previous,paid:x.paid,remaining:x.remaining,prev,received,left,flags,inPeriod:p.when.startsWith(period+'-')};
    if(entries.length>=2000)throw Error('LIMITE_RELACIONES');entries.push(e);if(!chains.has(x.invoice))chains.set(x.invoice,[]);chains.get(x.invoice).push(e);
   }
  }
 }
 // Conciliation requires a complete sequential chain in the selected import, even when the original invoice predates the target month.
 for(const [id,chain] of chains){
  chain.sort((x,y)=>x.partial-y.partial||x.when.localeCompare(y.when));
  const invoice=map.get(id), total=invoice?.moneda==='MXN'?mxnCents(invoice.total):null;
  let bad=total===null, previous=total, lastDate='';
  const seen=new Set();
  for(const [i,e] of chain.entries()){
   if(seen.has(e.partial)){bad=true;e.flags.add('DUP');}
   seen.add(e.partial);
   if(e.partial!==i+1||e.prev!==previous||e.when<lastDate||e.flags.size)bad=true;
   previous=e.left;lastDate=e.when;
  }
  if(bad)for(const e of chain)e.flags.add('CHAIN');
 }
 // Conflicting REP could conceal an additional partiality. Do not produce a numeric subtotal when any conflict exists.
 if(conflicts.size)for(const e of entries)e.flags.add('CONFLICT');
 const result=entries.map(e=>({...e,status:e.flags.size?[...e.flags].map(describeStatus).join(' · '):e.inPeriod?messages.LINK:messages.OUT,eligible:e.flags.size===0&&e.inPeriod}));
 const inPeriod=result.filter(e=>e.inPeriod), good=inPeriod.filter(e=>e.eligible&&e.direction==='Emitido');
 const summary={period,imported:docs.length,duplicates,conflicts:conflicts.size,conflictUUIDs:[...conflicts],paymentsInPeriod:inPeriod.length,linkedCollections:good.length,pending:inPeriod.filter(e=>e.flags.size).length,grossCents:good.reduce((s,e)=>s+e.received,0),pueReview:docs.filter(d=>d.tipo==='I'&&d.metodo==='PUE'&&d.direccion==='Emitido'&&d.fecha.startsWith(period+'-')).length,notes:docs.filter(d=>d.tipo==='E').length,external:result.length-inPeriod.length};
 return {rows,entries:result,summary};
}
export function paymentRows(ledger){
 return [['UUID REP','UUID factura','Dirección','Fecha de pago','Parcialidad','Moneda DR','Saldo anterior','Importe pagado XML','Saldo insoluto','Periodo seleccionado','Estado documental'],...ledger.entries.map(e=>[e.rep,e.invoice,e.direction,e.when,e.partial,e.currency,e.previous,e.paid,e.remaining,e.inPeriod?'Sí':'No',e.status])];
}
export function controlRows(ledger){
 const s=ledger.summary;return [['Control documental','Resultado'],['Periodo de cobro',s.period],['CFDI únicos',s.imported],['Duplicados idénticos',s.duplicates],['XML rechazados',s.rejected||0],['UUID conflictivos excluidos',s.conflicts],...s.conflictUUIDs.map(x=>['UUID en conflicto',x]),['Relaciones de pago del periodo',s.paymentsInPeriod],['Cobros emitidos estructuralmente vinculados',s.linkedCollections],['Relaciones pendientes',s.pending],['Importe bruto XML de vínculos (MXN; no base ISR)',s.rejected?'No totalizar: lote incompleto':(s.grossCents/100).toFixed(2)],['PUE emitidos del mes a revisar',s.pueReview],['Notas de crédito importadas',s.notes],['Relaciones de otros periodos',s.external],['Alcance','CFDI 4.0 / Pagos 2.0, subset MXN y cadena completa. Verificar SAT, evidencia bancaria, IVA, retenciones y ajustes. No es declaración ni cálculo de ISR.']];
}
