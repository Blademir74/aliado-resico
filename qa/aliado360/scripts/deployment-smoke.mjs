import fs from 'node:fs/promises';
import {probeDeployment} from './deployment-probe.mjs';
const [base,...flags]=process.argv.slice(2);
try {
 if(!base||flags.some(f=>!['--local','--expect-unconfigured'].includes(f)))throw Error('Uso: npm run smoke -- https://DEPLOYMENT.vercel.app [--expect-unconfigured] (o --local para loopback)');
 const local=flags.includes('--local');
 const manifest=JSON.parse(await fs.readFile('manifest.json','utf8'));
 const result=await probeDeployment({base,manifest,local,expectedCommit:process.env.ALIADO_EXPECTED_COMMIT,expectConfig:flags.includes('--expect-unconfigured')?'unconfigured':'configured',bypass:process.env.VERCEL_AUTOMATION_BYPASS_SECRET});
 console.log(JSON.stringify(result,null,2));console.log('SMOKE_DESPLIEGUE=OK (sin pruebas JWT positivas ni base de datos)');
} catch(e){console.error('SMOKE_DESPLIEGUE=FALLO: '+(e.message||'error'));process.exitCode=1;}
