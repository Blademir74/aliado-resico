import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const src=await fs.readdir('public');
assert.deepEqual(src.sort(),['app.js','cfdi.js','closing.js','fiscal-core.js','index.html','rules.js','styles.css']);
for(const f of src){const s=await fs.readFile('public/'+f,'utf8');assert(!/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB)\b/.test(s),f+' uses external network or persistence');assert(!/sb_secret_|AIza[\w-]{30}|BEGIN (?:RSA |EC )?PRIVATE KEY/.test(s));if(f.endsWith('.js'))execFileSync(process.execPath,['--check','public/'+f]);}
const cfg=JSON.parse(await fs.readFile('vercel.json','utf8'));const csp=cfg.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
assert(csp.includes("connect-src 'none'"));assert(!csp.includes('unsafe-inline'));assert(csp.includes("form-action 'none'"));
console.log('Verificación estática QA: OK; sin dependencias, red, persistencia o secretos detectados.');
