import {paymentRows,controlRows} from './reconcile.js';
/* Local-only CFDI inspection; never submits files, credentials or results. */
const NS='http://www.sat.gob.mx/cfd/4', TIMBRE='http://www.sat.gob.mx/TimbreFiscalDigital';
const RFC=/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
const UUID=/^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;
function validCalendarDate(s){const d=new Date(s+'Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,19)===s;}
export function parseCfdi(xml, rfc, month, Parser=globalThis.DOMParser){
 if(typeof xml!=='string'||xml.length>1048576||/<!\s*(DOCTYPE|ENTITY)/i.test(xml))throw new Error('XML no admitido');
 if(!RFC.test(rfc)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('RFC o periodo inválido');
 const doc=new Parser().parseFromString(xml,'application/xml'), root=doc.documentElement;
 if(doc.getElementsByTagName('parsererror').length||root?.localName!=='Comprobante'||root.namespaceURI!==NS||root.getAttribute('Version')!=='4.0')throw new Error('CFDI 4.0 no reconocido');
 const one=(ns,name)=>{const list=root.getElementsByTagNameNS(ns,name);if(list.length!==1)throw new Error('Estructura incompleta');return list[0]};
 const emisor=one(NS,'Emisor').getAttribute('Rfc')?.toUpperCase(),receptor=one(NS,'Receptor').getAttribute('Rfc')?.toUpperCase();
 const uuid=one(TIMBRE,'TimbreFiscalDigital').getAttribute('UUID')?.toUpperCase();
 if(!RFC.test(emisor)||!RFC.test(receptor)||!UUID.test(uuid))throw new Error('RFC/UUID inválidos');
 if(emisor!==rfc&&receptor!==rfc)throw new Error('No corresponde al RFC');
 if(emisor===rfc&&receptor===rfc)throw new Error('Autofacturación requiere revisión');
 const fecha=root.getAttribute('Fecha')||'', tipo=root.getAttribute('TipoDeComprobante')||'', metodo=root.getAttribute('MetodoPago')||'', moneda=root.getAttribute('Moneda')||'', total=root.getAttribute('Total')||'';
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(fecha)||!validCalendarDate(fecha)||!fecha.startsWith(month+'-')||!['I','E','P','N','T'].includes(tipo)||!/^[A-Z]{3}$/.test(moneda)||!/^\d{1,15}(\.\d{1,6})?$/.test(total))throw new Error('Fecha, periodo, tipo o importe no reconocido');
 const direccion=emisor===rfc?'Emitido':'Recibido';
 const revision=tipo==='P'?'REP: conciliar documentos relacionados':tipo==='E'?'Nota de crédito: revisar ajuste':tipo==='I'?'Confirmar cobro/pago y estado SAT':'Revisar naturaleza contable';
 return {uuid,fecha,direccion,tipo,metodo:metodo||'N/A',moneda,total,revision};
}
const columns=['UUID','Fecha de emisión','Dirección','Tipo CFDI','Método','Moneda','Total XML','Pendiente de revisión'];
export function tableRows(rows){return [columns,...rows.map(x=>[x.uuid,x.fecha,x.direccion,x.tipo,x.metodo,x.moneda,x.total,x.revision])];}
const escapeXml=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'');
const encoder=new TextEncoder();
function crc32(a){let c=0xFFFFFFFF;for(const b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xEDB88320:0);}return(c^0xFFFFFFFF)>>>0;}
function zip(files){
 const local=[],central=[];let offset=0,centralSize=0;
 for(const [name,value] of Object.entries(files)){
  const n=encoder.encode(name),v=encoder.encode(value),crc=crc32(v);
  const h=new Uint8Array(30+n.length),d=new DataView(h.buffer);
  d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint32(14,crc,true);d.setUint32(18,v.length,true);d.setUint32(22,v.length,true);d.setUint16(26,n.length,true);h.set(n,30);
  const ch=new Uint8Array(46+n.length),cd=new DataView(ch.buffer);
  cd.setUint32(0,0x02014b50,true);cd.setUint16(4,20,true);cd.setUint16(6,20,true);cd.setUint32(16,crc,true);cd.setUint32(20,v.length,true);cd.setUint32(24,v.length,true);cd.setUint16(28,n.length,true);cd.setUint32(42,offset,true);ch.set(n,46);
  local.push(h,v);central.push(ch);offset+=h.length+v.length;centralSize+=ch.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,central.length,true);e.setUint16(10,central.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 const out=new Uint8Array(offset+centralSize+22);let at=0;for(const a of [...local,...central,end]){out.set(a,at);at+=a.length;}return out;
}
export function makeWorkbook(rows,ledger=null){
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main', rel='http://schemas.openxmlformats.org/package/2006/relationships', od='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const sheets=[{name:'CFDI por revisar',rows:tableRows(rows)}];
 if(ledger)sheets.push({name:'Conciliación REP',rows:paymentRows(ledger)},{name:'Control y alcance',rows:controlRows(ledger)});
 const worksheet=rows=>rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t>'+escapeXml(v)+'</t></is></c>').join('')+'</row>').join('');
 const files={
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
 '_rels/.rels':'<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+od+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+od+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+escapeXml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+rel+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+od+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'
 };
 for(const [i,s] of sheets.entries())files['xl/worksheets/sheet'+(i+1)+'.xml']='<worksheet xmlns="'+ns+'"><sheetData>'+worksheet(s.rows)+'</sheetData></worksheet>';
 return zip(files);
}
