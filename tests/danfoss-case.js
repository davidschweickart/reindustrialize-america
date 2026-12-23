'use strict';
const assert=require('node:assert/strict');require('../docs/danfoss-case-model.js');const C=global.HydraulicCase;
const sum=a=>a.reduce((x,y)=>x+y,0),near=(a,b)=>assert(Math.abs(a-b)<1e-7);
function check(s,r){
 for(let k=0;k<2;k++){
  assert(r.receipts[k].every((n,g)=>Number.isInteger(n)&&n>=0&&n<=r.capacities[k][g]));
  const assembly=sum(C.sectors.map((x,i)=>r.shipped[i]*x.bom[k]));
  const repaired=sum(r.fixed.map(x=>x[k]));
  assert.equal(s.stock[k]+sum(r.receipts[k]),r.inventory[k]+assembly+repaired);
  assert(r.inventory[k]>=0);
  for(let i=0;i<3;i++){assert.equal(r.orders[i],r.shipped[i]+r.missed[i]);assert.equal(s.repair[i][k]+r.arrivals[i][k],r.fixed[i][k]+r.backlog[i][k]);}
 }
 for(const n of [r.partsSpend,r.operations,r.runningLoss,...r.unit])assert(Number.isFinite(n));
}
for(let path=0;path<3;path++){
 for(const priority of ['balanced','repair','build']){
  for(const reserve of [0,1]){
   const s=C.fresh(path);assert(C.set(s,'priority',priority));assert(C.set(s,'reserve',reserve));
   const cash=s.cash;assert(C.invest(s,'qualify'));near(s.cash,cash-3);assert(!C.invest(s,'qualify'));
   if(path===2){assert(C.invest(s,'support'));assert(!C.invest(s,'support'))}else assert(!C.invest(s,'support'));
   while(s.q<s.end){const r=C.forecast(s);check(s,r);assert.deepEqual(C.forecast(s),r);const copy=JSON.parse(JSON.stringify(s));
    assert(C.advance(s)&&C.advance(copy));assert.deepEqual(s,copy);
   }
   assert(!C.advance(s));assert(!C.set(s,'reserve',1));assert(s.history.length===12);
   assert.equal(sum(s.totals.missedBy),s.totals.missed);assert.equal(sum(s.totals.downBy),s.totals.downtime);near(sum(s.totals.spentBy),s.totals.partsSpend);
  }
 }
 const s=C.fresh(path),before=C.compare(path);assert.deepEqual(C.compare(path),before);assert.equal(s.q,0);
 console.log(C.policies[path].name, 'missed',before.missed,'machine-quarters down',before.downtime);
}
const quiet=[0,1,2].map(k=>C.compare(k,true)),stress=[0,1,2].map(k=>C.compare(k));
assert(quiet[1].cash>quiet[0].cash&&stress[1].missed>stress[0].missed&&stress[2].missed<stress[1].missed);
const a=C.fresh(2),b=C.fresh(2);C.invest(b,'support');assert(C.forecast(b).capacities[0][1]>C.forecast(a).capacities[0][1]);
const x=C.fresh(1);C.set(x,'priority','build');while(x.q<5)C.advance(x);const f=C.forecast(x);C.set(x,'priority','repair');const r=C.forecast(x);assert(sum(r.backlog.flat())<sum(f.backlog.flat())&&sum(r.shipped)<=sum(f.shipped));
console.log('All 18 case playthroughs, dual component balance, recovery, investment, strategy comparison and separate save state passed.');
