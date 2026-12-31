// Sólo umbrales legales por ejercicio; no dictamen de elegibilidad ni cálculo integral.
export const LIMITS = Object.freeze({2026:Object.freeze({PF:3500000,PM:35000000}),2027:Object.freeze({PF:5000000,PM:50000000})});
export function threshold(person,income,year=2026){
 const limit=LIMITS[year]?.[person];
 if(!Number.isFinite(limit)||typeof income!=='number'||!Number.isFinite(income)||income<0||income>1e12)throw new RangeError('Perfil, ingresos o ejercicio inválidos');
 income=Math.round(income*100)/100;
 const percent=100*income/limit;
 return {year,limit,percent,remaining:Math.max(0,limit-income),state:income>limit?'EXCEDE_LIMITE':income===limit?'EN_LIMITE':income>=limit*94/100?'CRITICO':income>=limit*90/100?'ALTO':income>=limit*80/100?'PREVENTIVO':'DENTRO_LIMITES'};
}
