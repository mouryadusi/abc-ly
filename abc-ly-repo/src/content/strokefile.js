// Gate for content/strokes/<lang>.json: only authored sets, approved by a second person, for known characters may ship.
import {validateStrokeSet,approvalErrors,frameMatches} from '../engine/strokes.js';
export function validateStrokeFile(lang,file){
  const e=[];
  if(file.language!==lang.code) e.push(`file language "${file.language}" does not match "${lang.code}"`);
  if(!Array.isArray(file.strokeSets)) return [...e,'strokeSets must be an array'];
  const known=new Set(lang.groups.flatMap(g=>g.characters)),seen=new Set();
  file.strokeSets.forEach((s,i)=>{
    const w=`set ${i} (${s?.char})`;
    validateStrokeSet(s).forEach(m=>e.push(`${w}: ${m}`));
    if(s?.source?.kind!=='authored') e.push(`${w}: only authored, reviewed data may ship (test fixtures are tests-only)`);
    approvalErrors(s).forEach(m=>e.push(`${w}: ${m}`));
    if(!frameMatches(s,lang)) e.push(`${w}: strokes were not drawn over this app's model letter (frame font and size differ)`);
    if(!known.has(s?.char)) e.push(`${w}: character is not in ${lang.code} content`);
    if(seen.has(s?.char)) e.push(`${w}: duplicate stroke set`); else seen.add(s?.char);
    if(s?.writing&&s.writing!==lang.direction) e.push(`${w}: writing "${s.writing}" differs from language direction "${lang.direction}"`);
  });
  return e;
}
