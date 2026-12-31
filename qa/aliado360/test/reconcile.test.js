import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileLedger,mxnCents,parseLedgerCfdi,controlRows} from '../public/reconcile.js';
import {makeWorkbook} from '../public/cfdi.js';
const U=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
const base={emisor:'AAA010101AAA',receptor:'BBB010101BBB',direccion:'Emitido',moneda:'MXN',related:[],payments:[]};
const invoice=(o={})=>({...base,uuid:U(1),fingerprint:'a'.repeat(64),fecha:'2026-10-01T12:00:00',tipo:'I',metodo:'PPD',total:'1160.00',...o});
const rep=(i=2,over={},entry={},group={})=>({...base,uuid:U(i),fingerprint:String(i%10).repeat(64),fecha:'2027-01-01T12:00:00',tipo:'P',metodo:'N/A',moneda:'XXX',total:'0',payments:[{when:'2026-12-15T12:00:00',currency:'MXN',mont:'580.00',entries:[{invoice:U(1),currency:'MXN',equivalence:'1',number:1,previous:'1160.00',paid:'580.00',remaining:'580.00',taxObject:'02',...entry}],...group}],...over});
const calc=(docs)=>reconcileLedger(docs,'2026-12');
test('REP uses payment date across issue months; PUE never assumes receipt',()=>{
 const l=calc([invoice(),rep(),invoice({uuid:U(3),metodo:'PUE',fecha:'2026-12-01T00:00:00'})]);
 assert.equal(l.summary.grossCents,58000);assert.equal(l.summary.pueReview,1);assert.equal(l.summary.linkedCollections,1);
});
test('complete prior partiality carries balance, only selected month enters subtotal',()=>{
 const one=rep(2,{}, {},{when:'2026-11-15T00:00:00'});
 const two=rep(3,{}, {number:2,previous:'580',remaining:'0'});
 const l=calc([two,invoice(),one]);assert.equal(l.summary.grossCents,58000);assert.equal(l.summary.external,1);
});
test('identical duplicated XML counts once, conflict blocks subtotal',()=>{
 const r=rep();assert.equal(calc([invoice(),r,r]).summary.duplicates,1);
 const l=calc([invoice(),r,{...r,fingerprint:'f'.repeat(64)}]);assert.equal(l.summary.grossCents,0);assert.equal(l.summary.conflicts,1);
});
test('duplicate partiality, missing invoice, currency, balance, chain, wrong party and group are pending',()=>{
 for(const [name,docs] of [
 ['dupe',[invoice(),rep(),rep(3)]],['missing',[rep()]],['currency',[invoice(),rep(2,{}, {currency:'USD'})]],
 ['balance',[invoice(),rep(2,{}, {remaining:'579'})]],['chain',[invoice(),rep(2,{}, {number:2})]],
 ['party',[invoice(),rep(2,{receptor:'CCC010101CCC'})]],['group',[invoice(),rep(2,{}, {},{mont:'581'})]],
 ['tax',[invoice(),rep(2,{}, {taxObject:''})]],['date',[invoice(),rep(2,{}, {},{when:'2027-02-01T00:00:00'})]]
 ]){const l=calc(docs);assert.equal(l.summary.grossCents,0,name);assert.ok(l.entries.every(e=>e.flags.size),name);}
});
test('adjustment notes, incoming, and other periods are not current emitted collections',()=>{
 const note=invoice({uuid:U(9),tipo:'E',related:[U(1)]});assert.equal(calc([invoice(),rep(),note]).summary.grossCents,0);
 const a={direccion:'Recibido',emisor:'BBB010101BBB',receptor:'AAA010101AAA'};assert.equal(calc([invoice(a),rep(2,a)]).summary.grossCents,0);
 assert.equal(calc([invoice(),rep(2,{}, {},{when:'2026-11-01T00:00:00'})]).summary.grossCents,0);
});
test('money uses integer cents, not approximated fractional MXN; invalid period and fingerprint rejected',()=>{
 assert.equal(mxnCents('0.010000'),1);assert.equal(mxnCents('0.011'),null);assert.equal(mxnCents('999999999'),99999999900);assert.equal(mxnCents('1000000000'),null);
 assert.throws(()=>reconcileLedger([],'2026-13'));assert.throws(()=>calc([invoice({fingerprint:'x'})]));
 assert.throws(()=>parseLedgerCfdi('<!DOCTYPE x>','AAA010101AAA'),/XML_NO_ADMITIDO/);
});
test('cap relationships; no silent truncated calculation',()=>{
 const docs=[invoice(),...Array.from({length:21},(_,i)=>rep(i+2,{}, {},{entries:Array.from({length:100},()=>({invoice:U(1),currency:'MXN',equivalence:'1',number:1,previous:'1160',paid:'580',remaining:'580',taxObject:'02'}))}))];
 assert.throws(()=>calc(docs),/LIMITE_RELACIONES/);
});
test('export three named worksheets; incomplete lot not totalized; inline cells only',()=>{
 const l=calc([invoice(),rep()]);l.summary.rejected=1;
 assert.ok(controlRows(l).some(r=>r[1]==='No totalizar: lote incompleto'));
 const x=Buffer.from(makeWorkbook(l.rows,l)).toString();
 for(const n of ['CFDI por revisar','Conciliación REP','Control y alcance','No totalizar: lote incompleto','inlineStr'])assert.ok(x.includes(n),n);
 assert.ok(!/<f[ >]/.test(x));
});
