// Start-up budgets for the release build (CPU 4x slower, fast-3G network). Lab numbers, see docs/PERFORMANCE.md.
(async()=>{const {measure,verdict}=await import('../scripts/perf.mjs');let pass=0,fail=0;const o=await measure();
for(const [name,res,target,met] of verdict(o)){console.log((met?'PASS ':'FAIL ')+`${name}: ${res} (target ${target})`);met?pass++:fail++}
const ok=o.longestTaskMs<=250;console.log((ok?'PASS ':'FAIL ')+`no main-thread task over 250 ms during start (longest ${o.longestTaskMs} ms, ${o.longTasks} over 50 ms)`);ok?pass++:fail++;
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0)})().catch(e=>{console.log('HARNESS ERROR',e.message);process.exit(1)});
