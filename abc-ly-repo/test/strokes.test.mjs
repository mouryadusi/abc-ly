import test from 'node:test';import assert from 'node:assert/strict';
import {evaluate,validateStrokeSet,isProductionReady,resample} from '../src/engine/strokes.js';
// TEST FIXTURE ONLY: a made-up "T" shape to exercise the engine. It is not a real character's stroke data.
const T={char:'T',writing:'ltr',source:{kind:'test-fixture'},strokes:[
 {order:1,points:[[10,15],[90,15]]},{order:2,points:[[50,15],[50,90]]}]};
const copy=()=>T.strokes.map(s=>s.points.map(p=>p.slice()));
test('fixture validates, but is never production-ready',()=>{assert.deepEqual(validateStrokeSet(T),[]);assert.equal(isProductionReady(T),false)});
test('authored data needs a reference and a reviewer',()=>{
  assert.ok(validateStrokeSet({...T,source:{kind:'authored'}}).length>0);
  assert.equal(isProductionReady({...T,source:{kind:'authored',reference:'book X p.3',reviewedBy:'Teacher Y'}}),true)});
test('validator rejects bad points and wrong order numbers',()=>{
  assert.ok(validateStrokeSet({...T,strokes:[{order:1,points:[[0,0]]}]}).some(x=>x.includes('2 points')));
  assert.ok(validateStrokeSet({...T,strokes:[{order:1,points:[[0,0],[101,5]]}]}).some(x=>x.includes('outside')));
  assert.ok(validateStrokeSet({...T,strokes:[{order:2,points:[[0,0],[5,5]]}]}).some(x=>x.includes('order')))});
test('resample keeps endpoints and count',()=>{const r=resample([[0,0],[100,0]],5);assert.equal(r.length,5);assert.deepEqual(r[0],[0,0]);assert.deepEqual(r[4],[100,0]);assert.equal(r[2][0],50)});
test('exact copy passes all checks',()=>{const r=evaluate(T,copy());assert.equal(r.pass,true)});
test('small wobble still passes',()=>{const a=copy().map((s,i)=>s.map(([x,y],j)=>[x+((i+j)%3-1)*3,y+((i*2+j)%3-1)*3]));assert.equal(evaluate(T,a).pass,true)});
test('wrong stroke order is detected',()=>{const r=evaluate(T,copy().reverse());assert.equal(r.order.ok,false);assert.equal(r.pass,false)});
test('reversed direction is detected',()=>{const a=copy();a[0].reverse();const r=evaluate(T,a);assert.equal(r.direction.ok,false);assert.equal(r.pass,false)});
test('wrong start point is detected',()=>{const a=copy();a[1]=[[50,60],[50,90]];assert.equal(evaluate(T,a).start.ok,false)});
test('extra or missing stroke is detected',()=>{
  assert.equal(evaluate(T,[...copy(),[[10,80],[40,80]]]).strokeCount.ok,false);
  const r=evaluate(T,copy().slice(0,1));assert.equal(r.strokeCount.ok,false);assert.equal(r.pass,false)});
test('far-off drawing fails adherence',()=>{const a=copy().map(s=>s.map(([x,y])=>[x,Math.min(100,y+40)]));assert.equal(evaluate(T,a).adherence.ok,false)});
test('result never claims recognition',()=>assert.equal(evaluate(T,copy()).recognition.available,false));
