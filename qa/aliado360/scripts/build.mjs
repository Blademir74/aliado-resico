import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const files=['index.html','styles.css','app.js','fiscal-core.js','rules.js','cfdi.js','closing.js','account.js','reconcile.js','marca.svg'];
await fs.rm('dist',{recursive:true,force:true});await fs.mkdir('dist');
const {version}=JSON.parse(await fs.readFile('package.json','utf8'));
const manifest={version,files:{}};
for(const name of files){const b=await fs.readFile('public/'+name);await fs.writeFile('dist/'+name,b);manifest.files[name]=createHash('sha256').update(b).digest('hex');}
await fs.writeFile('manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('Build: '+files.length+' archivos con SHA256.');
