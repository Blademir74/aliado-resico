// RC4: worksheet for ordinary RESICO PF, 2026 only. Amounts are user-reconciled, not SAT data.
const RATE_BANDS=Object.freeze([[2500000,100],[5000000,110],[8333333,150],[20833333,200],[350000000,250]].map(Object.freeze));
export const RULE_VERSION='MX-RESICO-PF-2026-113E-v1';
export const LEGAL_SOURCES=Object.freeze(['LISR art. 113-E y 113-J','RMF 2026 regla 3.13.7 (DOF 28/12/2025)','SAT: complemento para recepción de pagos']);
const LIMIT=350000000;
function cents(v){
 if(typeof v!=='string'||!/^\d{1,8}(\.\d{1,2})?$/.test(v))throw new RangeError('Captura los importes en pesos MXN con hasta dos decimales, sin comas.');
 const [whole,fraction='']=v.split('.');
 const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(!Number.isSafeInteger(n)||n>LIMIT)throw new RangeError('Importe fuera del alcance de esta hoja de trabajo.');
 return n;
}
export function monthlyClosing(input){
 if(!input||!/^2026-(0[1-9]|1[0-2])$/.test(input.period))throw new RangeError('Esta versión de reglas solo permite ejercicios 2026.');
 const {period}=input;
 const pue=cents(input.pue),ppd=cents(input.ppd),prior=cents(input.prior),retained=cents(input.retained);
 const sat=input.sat===''?null:cents(input.sat);
 if(period==='2026-01'&&prior!==0)throw new RangeError('En enero el acumulado de meses anteriores debe ser cero.');
 const base=pue+ppd,annual=prior+base,delta=sat===null?null:base-sat;
 const facts={period,rule: RULE_VERSION,pue,ppd,prior,retained,sat,base,annual,delta};
 // The legal threshold is inclusive; do not calculate if reported accumulated income exceeds it.
 if(annual>LIMIT||base>LIMIT)return {...facts,status:'REVISAR_LIMITE',rateBps:null,gross:null,payable:null,excess:null};
 // Ordinary PF only; exemptions/mixed cases/credit notes/foreign currency must be resolved first.
 if(input.ordinary!==true||input.reconciled!==true)return {...facts,status:'SIN_RECONCILIAR',rateBps:null,gross:null,payable:null,excess:null};
 const rateBps=base===0?0:RATE_BANDS.find(([cap])=>base<=cap)[1];
 // Integer arithmetic in centavos, half-up. A single rate on the entire base, not marginal tax.
 const gross=Math.floor((base*rateBps+5000)/10000);
 const payable=Math.max(0,gross-retained),excess=Math.max(0,retained-gross);
 const status=sat===null?'FALTA_CONTRASTAR_SAT':delta!==0?'DIFERENCIA_SAT':excess>0?'REVISAR_RETENCION':'LISTO_PARA_REVISION';
 return {...facts,rateBps,gross,payable,excess,status};
}
export const CLOSE_STATUS=Object.freeze({
 REVISAR_LIMITE:'Revisión de permanencia requerida',
 SIN_RECONCILIAR:'Falta comprobar supuestos y cobros',
 FALTA_CONTRASTAR_SAT:'Falta contrastar con SAT',
 DIFERENCIA_SAT:'Diferencia por conciliar',
 REVISAR_RETENCION:'Retención excedente por revisar',
 LISTO_PARA_REVISION:'Listo para revisión del contador'
});
const asPesos=n=>n===null?'No determinado':(n/100).toFixed(2);
export function closingReport(r){
 if(!r||!Object.hasOwn(CLOSE_STATUS,r.status)||r.gross===null)throw new RangeError('Primero concilia y calcula la hoja.');
 return ['ALIADO RESICO 360 | PAPEL DE TRABAJO ISR (QA)','Periodo: '+r.period,'Regla: '+r.rule,'Estado: '+CLOSE_STATUS[r.status],
  'Importes MXN (sin IVA):','PUE efectivamente cobrados: '+asPesos(r.pue),'PPD cobrados y conciliados con REP: '+asPesos(r.ppd),
  'Base del mes: '+asPesos(r.base),'Acumulado anterior: '+asPesos(r.prior),'Acumulado actual: '+asPesos(r.annual),
  'Base manual del SAT: '+asPesos(r.sat),'Diferencia vs SAT: '+asPesos(r.delta),'Tasa de referencia: '+(r.rateBps/100).toFixed(2)+'%',
  'ISR causado estimado: '+asPesos(r.gross),'Retenciones confirmadas por usuario: '+asPesos(r.retained),
  'ISR neto orientativo (sin otros conceptos): '+asPesos(r.payable),'Retención excedente por revisar (no saldo a favor certificado): '+asPesos(r.excess),
  'Fuentes: '+LEGAL_SOURCES.join('; '),'No es declaración, resolución, prueba de validez fiscal ni consulta al SAT. IVA no calculado.',
  'Las cifras fueron capturadas y conciliadas por el usuario; revisar cancelaciones, ajustes y evidencia con el contador.'].join('\n')+'\n';
}
