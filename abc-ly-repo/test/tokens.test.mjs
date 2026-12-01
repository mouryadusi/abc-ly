import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const css=fs.readFileSync(new URL('../web/css/tokens.css',import.meta.url),'utf8');
const block=sel=>{const i=css.indexOf(sel+' {');assert.ok(i>=0,sel);return css.slice(i,css.indexOf('}',i))};
const vars=b=>Object.fromEntries([...b.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m=>[m[1],m[2]]));
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const PAIRS=[['ink','paper'],['ink','surface'],['ink-soft','paper'],['ink-soft','surface'],['on-primary','primary'],['on-accent','accent'],['on-success','success'],['success','surface'],['retry','retry-bg'],['primary','paper'],['focus','paper']];
const light={...vars(block(':root'))};
const dark={...light,...vars(block(':root[data-theme="dark"]'))};
for(const [name,t] of [['light',light],['dark',dark]]) test(`${name} theme: text pairs meet WCAG AA 4.5:1`,()=>{
  for(const [fg,bg] of PAIRS) assert.ok(ratio(t[fg],t[bg])>=4.5,`${fg} on ${bg} = ${ratio(t[fg],t[bg]).toFixed(2)}`)});
test('focus ring is visible against the surface in both themes (3:1)',()=>{for(const t of [light,dark]) assert.ok(ratio(t.focus,t.surface)>=3)});
test('the prefers-color-scheme block carries exactly the same dark values as data-theme=dark',()=>{
  const media=vars(css.slice(css.indexOf('@media (prefers-color-scheme: dark)')));const d=vars(block(':root[data-theme="dark"]'));
  assert.deepEqual(media,d)});
test('child touch target is at least 56 px and parent at least 44 px',()=>{
  assert.match(css,/--target-child:3\.5rem/);assert.match(css,/--target-parent:2\.75rem/)});
test('components use tokens, not raw colours',()=>{
  const c=fs.readFileSync(new URL('../web/css/components.css',import.meta.url),'utf8');
  assert.equal([...c.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g)].length,0)});
