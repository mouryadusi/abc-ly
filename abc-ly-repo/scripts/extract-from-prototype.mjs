// One-off: lifts the language data out of the v1 prototype into content/*.json (NFC-normalised).
import fs from 'node:fs'; import vm from 'node:vm';
const html=fs.readFileSync(new URL('../web/prototype.html',import.meta.url),'utf8');
const m=html.match(/const LANGS=(\{[\s\S]*?\n\});/); if(!m) throw new Error('LANGS block not found');
const L=vm.runInNewContext('('+m[1]+')');
const type={te:'abugida',hi:'abugida',en:'alphabet',ar:'abjad'};
const nfc=s=>s.normalize('NFC');
for(const [code,l] of Object.entries(L)){
  const out={code,name:l.name,nativeName:nfc(l.native),speechLang:l.voice,scriptType:type[code],scriptNote:l.script,
   direction:l.dir,font:l.font.replace(/'/g,''),note:l.note,contentVersion:'0.1.0',educatorReviewed:false,
   capabilities:{glyphTracing:true,strokeData:false,audio:'device-tts-unverified',evaluation:'coverage-only'},
   groups:l.groups.map(g=>({title:nfc(g.t),characters:g.c.split(' ').map(nfc)}))};
  fs.writeFileSync(new URL(`../content/${code}.json`,import.meta.url),JSON.stringify(out,null,1)+'\n');
}
console.log('wrote',Object.keys(L).join(', '));
