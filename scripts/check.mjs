import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
for(const f of ['public/app.js','public/home.js','functions/api/classroom.js']) {const r=spawnSync(process.execPath,['--check',f],{stdio:'inherit'});if(r.status!==0)process.exit(1)}
for(const f of ['public/index.html','public/aquarium.html','public/phone.html','migrations/0001_initial.sql']){if(!readFileSync(f,'utf8').length)throw Error(f+' is empty')}
console.log('Source checks passed. Pages will serve public/ and build functions/.');
