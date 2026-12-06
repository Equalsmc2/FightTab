#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
function compare(a,b,{relative=.15,absolute=2}={}){
 if(a.schema!==2||b.schema!==2)throw Error('Both inputs must be schema 2 diagnostics reports.');
 const comparable=a.scenario===b.scenario&&a.scenario!=='live'&&a.seed===b.seed&&JSON.stringify(a.environment)===JSON.stringify(b.environment)&&a.droppedSamples===0&&b.droppedSamples===0&&Math.abs(a.frames.length-b.frames.length)<=Math.max(2,a.frames.length*.05);
 const rows=[];function add(name,before,after,n1,n2){if(!Number.isFinite(before)||!Number.isFinite(after)||Math.min(n1,n2)<30)return;const delta=after-before;rows.push({name,before,after,delta,percent:before?100*delta/before:null,regressed:delta>Math.max(absolute,before*relative)});}
 for(const k of ['cpu','rafGap'])add(k+' p95',a.metrics[k].p95,b.metrics[k].p95,a.metrics[k].n,b.metrics[k].n);
 for(const k of Object.keys(a.abilities)){const x=a.abilities[k],y=b.abilities[k];if(y)for(const m of ['cpu','compositor'])add(k+' '+m+' p95',x[m].p95,y[m].p95,x[m].n,y[m].n);}
 for(const k of Object.keys(a.systems)){const x=a.systems[k],y=b.systems[k];if(y)add(k+' exclusive p95',x.self.p95,y.self.p95,x.self.n,y.self.n);}
 return {comparable,scenario:b.scenario,threshold:{relative,absolute},rows,regressions:rows.filter(r=>r.regressed),note:'Compare repeated trials on the same hardware with matching settings. CPU submission and rAF metrics are noisy, not GPU timestamps.'};
}
if(require.main===module){try{const [before,after]=process.argv.slice(2);if(!before||!after)throw Error('Usage: node tools/perf/compare-v2.cjs baseline.json candidate.json [--gate]');const r=compare(JSON.parse(fs.readFileSync(before)),JSON.parse(fs.readFileSync(after)));console.log(JSON.stringify(r,null,2));if(process.argv.includes('--gate'))process.exitCode=!r.comparable||!r.rows.length?2:r.regressions.length?1:0;}catch(e){console.error(e.message);process.exitCode=2;}}
module.exports={compare};
