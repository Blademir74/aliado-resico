/** Reglas educativas 2026, no cálculo de declaración ni dictamen. */
export { threshold } from './fiscal-core.js';
export function retentionPreview({person,recipient,service,subtotal,iva}){
 if(person!=='PF'||recipient!=='PM'||!['HONORARIOS','ARRENDAMIENTO','COMISION','FLETE','VENTA'].includes(service))throw new RangeError('Caso requiere revisión fiscal');
 if(![subtotal,iva].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1e9))throw new RangeError('Montos inválidos');
 const round=x=>Math.round((x+Number.EPSILON)*100)/100;
 const isr=round(subtotal*.0125);
 const retIva=round(service==='FLETE'?subtotal*.04:['HONORARIOS','ARRENDAMIENTO','COMISION'].includes(service)?iva*2/3:0);
 if(retIva>iva)throw new RangeError('IVA requiere revisión');
 return {isr,iva:retIva,net:round(subtotal+iva-isr-retIva),status:'ESTIMACION_REVISAR',legal:'LISR 113-J; LIVA 1-A; RIVA 3'};
}
export function guidance(message){
 const t=message.toLowerCase();
 let respuestaFiscal='Consulta educativa: identifica tu tipo de persona, periodo y operaciones antes de calcular obligaciones.',fundamentoLegal='LISR 113-E y 206';
 if(/buz[oó]n/.test(t)){respuestaFiscal='Habilita y actualiza el Buzón si te corresponde. SAT indica prórroga de la sanción hasta el 1 de enero de 2027; el importe publicado es $3,850 a $11,540 MXN. Revisa excepciones.';fundamentoLegal='CFF 17-K, 86-C y 86-D; RMF 2026 transitorio Cuarto y Anexo 5';}
 else if(/anual|sueldo|inter[eé]s/.test(t)){respuestaFiscal='Los pagos definitivos de ISR RESICO PF pueden relevar la anual de ese régimen conforme a RMF 2026; otros ingresos pueden generar obligaciones independientes. Revisión individual necesaria.';fundamentoLegal='LISR 113-F; RMF 2026 3.13.7';}
 else if(/retenci[oó]n|comisi[oó]n|flete|honorarios/.test(t)){respuestaFiscal='En operaciones aplicables de PF RESICO con PM, la retención ISR general es 1.25% sobre pago sin IVA, no la tabla progresiva. IVA depende del supuesto; confirma excepciones y tipo de operación.';fundamentoLegal='LISR 113-J; LIVA 1-A; RIVA 3';}
 else if(/l[ií]mite|expul|3\.5|35 millones/.test(t)){respuestaFiscal='Ejercicio 2026: PF $3.5 millones, PM elegible $35 millones. Desde 2027: PF $5 millones, PM $50 millones (DOF 13/11/2026). Los umbrales 80/90/94% son alertas internas, no expulsión. El efecto por exceder el límite es distinto según PF o PM.';fundamentoLegal='LISR 113-E y 206';}
 else if(/firma|certificado/.test(t)){respuestaFiscal='Comprueba la vigencia real del certificado con SAT. No compartas .key ni contraseña. Un archivo cargado no comprueba vigencia.';fundamentoLegal='CFF 17-D';}
 else if(/iva|gasto|combustible|gasolina/.test(t)){respuestaFiscal='Para PF RESICO el ISR no se reduce por gastos. El IVA depende de CFDI, pago efectivo, actividad y condiciones de acreditamiento. Combustible pagado en efectivo requiere revisión y en general no cumple el medio de pago exigido.';fundamentoLegal='LISR 27 III, 113-E; LIVA 5';}
 return {respuestaFiscal,fundamentoLegal,diferenciacionIsrIva:'PF y PM tienen bases de ISR distintas. No se confirma acreditamiento de IVA con una foto ni solo con un XML.',accionConcreta:'Verifica tu caso con un contador y las fuentes SAT/DOF vigentes.'};
}
