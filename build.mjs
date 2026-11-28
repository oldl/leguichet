import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=name=>readFileSync('src/'+name,'utf8');
mkdirSync('dist/server',{recursive:true});
writeFileSync('dist/server/index.js','const BOARD='+JSON.stringify(read('board.html'))+',REGIE='+JSON.stringify(read('regie.html'))+',TICKETS='+JSON.stringify(read('tickets.html'))+';\n'+read('worker.mjs'));
