// Content validation. Returns a list of error strings (empty = valid).
const DIRS=['ltr','rtl'],TYPES=['alphabet','abjad','abugida','syllabary','logographic'];
export function validateLanguage(l){
  const e=[];const need=['code','name','nativeName','speechLang','scriptType','direction','font','contentVersion','groups'];
  for(const k of need) if(l[k]===undefined||l[k]==='') e.push(`missing field: ${k}`);
  if(!DIRS.includes(l.direction)) e.push(`bad direction: ${l.direction}`);
  if(!TYPES.includes(l.scriptType)) e.push(`bad scriptType: ${l.scriptType}`);
  if(l.code==='ar'&&l.direction!=='rtl') e.push('Arabic must be rtl');
  // These values end up in HTML attributes and class names, so only plain language tags and font names are accepted.
  if(l.code!==undefined&&!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(l.code)) e.push(`bad code: ${l.code}`);
  if(l.speechLang!==undefined&&!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(l.speechLang)) e.push(`bad speechLang: ${l.speechLang}`);
  if(l.font!==undefined&&!/^[\p{L}\p{N} -]{1,60}$/u.test(l.font)) e.push(`bad font name: ${l.font}`);
  if(!Array.isArray(l.groups)||!l.groups.length) {e.push('no groups');return e}
  const seen=new Map();
  l.groups.forEach((g,gi)=>{
    if(!g.title) e.push(`group ${gi}: no title`);
    if(!Array.isArray(g.characters)||!g.characters.length) e.push(`group ${gi}: empty`);
    (g.characters||[]).forEach(c=>{
      if(c!==c.normalize('NFC')) e.push(`not NFC: ${JSON.stringify(c)}`);
      if(!c.trim()) e.push(`blank character in group ${gi}`);
      // Same character may legitimately appear only once per language.
      if(seen.has(c)) e.push(`duplicate character ${c} (groups ${seen.get(c)} and ${gi})`); else seen.set(c,gi);
    });
  });
  return e;
}
