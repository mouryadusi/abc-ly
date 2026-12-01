// Fails (exit 1) if any shipped stroke file breaks the policy. Run: npm run strokes:check
import fs from 'node:fs'; import {validateStrokeFile} from '../src/content/strokefile.js';
const dir=new URL('../content/',import.meta.url); let bad=0;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const l=JSON.parse(fs.readFileSync(new URL(f,dir))),sp=new URL(`strokes/${l.code}.json`,dir);
  const file=fs.existsSync(sp)?JSON.parse(fs.readFileSync(sp)):{language:l.code,strokeSets:[]};
  const errs=validateStrokeFile(l,file); bad+=errs.length;
  console.log(`${l.code}: ${file.strokeSets.length} set(s), ${errs.length?'ERRORS':'ok'}`); errs.forEach(x=>console.log('  -',x));
}
process.exit(bad?1:0);
