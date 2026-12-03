// Adds an approved stroke set (downloaded from web/stroke-author.html) to content/strokes/<lang>.json.
// Nothing is written unless the whole resulting file passes the shipping gate.
//   npm run strokes:add -- te path/to/approved.json
import fs from 'node:fs'; import {validateStrokeFile} from '../src/content/strokefile.js';
const [code,from]=process.argv.slice(2), dir=new URL('../content/',import.meta.url);
if(!/^(en|te|hi|ar)$/.test(code||'')||!from){console.error('usage: npm run strokes:add -- <en|te|hi|ar> <approved.json>');process.exit(2)}
const lang=JSON.parse(fs.readFileSync(new URL(`${code}.json`,dir))), path=new URL(`strokes/${code}.json`,dir);
const file=JSON.parse(fs.readFileSync(path)), set=JSON.parse(fs.readFileSync(from,'utf8'));
const next={...file,strokeSets:[...file.strokeSets.filter(s=>s.char!==set.char),set]};
const errors=validateStrokeFile(lang,next);
if(errors.length){console.error('Not added:');errors.forEach(e=>console.error('  -',e));process.exit(1)}
fs.writeFileSync(path,JSON.stringify(next,null,1)+'\n');
console.log(`${code}: added ${set.char} (${next.strokeSets.length} set(s)). Run npm run strokes:queue to refresh the review list.`);
