import fs from 'node:fs'; import {validateStrokeSet,isProductionReady} from '../src/engine/strokes.js';
const dir=new URL('../content/',import.meta.url);
console.log('lang  chars  authored-stroke-sets(production-ready)  capabilities');
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const l=JSON.parse(fs.readFileSync(new URL(f,dir)));const n=l.groups.reduce((a,g)=>a+g.characters.length,0);
  let sp=new URL(`strokes/${l.code}.json`,dir),sets=fs.existsSync(sp)?JSON.parse(fs.readFileSync(sp)).strokeSets:[];
  console.log(l.code.padEnd(5),String(n).padEnd(6),`${sets.filter(isProductionReady).length}/${n}`.padEnd(40),JSON.stringify(l.capabilities));
}
