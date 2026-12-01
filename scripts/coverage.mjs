// Prints how much approved stroke data each language has. Run: npm run coverage
import fs from 'node:fs'; import {isApproved,frameMatches} from '../src/engine/strokes.js';
const dir=new URL('../content/',import.meta.url);
console.log('lang  chars  approved-stroke-sets                     capabilities');
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const l=JSON.parse(fs.readFileSync(new URL(f,dir)));const n=l.groups.reduce((a,g)=>a+g.characters.length,0);
  const sp=new URL(`strokes/${l.code}.json`,dir),sets=fs.existsSync(sp)?JSON.parse(fs.readFileSync(sp)).strokeSets:[];
  console.log(l.code.padEnd(5),String(n).padEnd(6),`${sets.filter(s=>isApproved(s)&&frameMatches(s,l)).length}/${n}`.padEnd(40),JSON.stringify(l.capabilities));
}
