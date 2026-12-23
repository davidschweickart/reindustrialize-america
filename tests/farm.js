'use strict';
const assert=require('node:assert/strict');
require('../docs/economy.js');
const G=global.Sim;
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(let i=0;i<3;i++){
 const name=G.regions[i].name;
 // Existing saves get a new bounded ledger from their current date; history untouched.
 let old=G.scenario(i,184);for(let j=0;j<8;j++)G.advance(old);
 old.states.forEach(a=>delete a.farm);
 const before=JSON.stringify(old.history),cash=old.states[i].cash;
 G.migrate(old);assert.equal(old.states[i].farm.started,8);assert.equal(JSON.stringify(old.history),before);
 assert.equal(old.states[i].cash,cash);assert.equal(old.states[i].farm.history.length,0);
 G.migrate(old);assert.equal(old.states[i].farm.started,8);
 // Same shock, different choices. Lean earns most in a quiet cycle.
 const quiet=G.farmPlans.map((_,k)=>G.farmReplay(i,k,false));
 const stress=G.farmPlans.map((_,k)=>G.farmReplay(i,k,true));
 assert(quiet[0].net>quiet[1].net&&quiet[0].net>quiet[2].net);
 assert(stress[0].missed>stress[1].missed&&stress[1].missed>stress[2].missed);
 assert(stress[0].downtime>stress[1].downtime&&stress[1].downtime>stress[2].downtime);
 assert(stress[1].net>stress[0].net);
 for(let strategy=0;strategy<3;strategy++){
  let s=G.scenario(i,784);s.calendar=Array(10).fill(0);
  const f=s.states[i].farm;const national=s.states[i].cash,q=G.farmQuote(s,i,strategy);
  if(strategy){assert(G.farmChoose(s,i,strategy));assert(!G.farmChoose(s,i,strategy));near(f.cash,25-q.cost);assert.equal(f.strategy,0);}
  for(let t=0;t<40;t++){
   const a=s.states[i].farm,p=G.farmForecast(s,i);assert.deepEqual(G.farmForecast(s,i),p);
   assert.equal(p.opening+p.normal+p.expedited,p.shipped+p.repaired+p.inventory);
   assert.equal(a.backlog+p.fresh,p.repaired+p.backlog);
   assert.equal(p.orders,p.shipped+p.missed);
   assert(p.shipped>=0&&p.repaired>=0&&p.inventory>=0&&p.backlog>=0);
   if(strategy)assert.equal(a.strategy,t<q.duration?0:strategy);
   if(t>=6&&t<10)assert(p.disrupted);else assert(!p.disrupted);
   const prev=a.cash;
   if(t===7||t===11){let other=JSON.parse(JSON.stringify(s));assert(G.advance(other));assert(G.advance(s));assert.deepEqual(other,s);}
   else assert(G.advance(s));
   near(s.states[i].farm.cash,prev+p.profit);assert.equal(s.states[i].farm.last.q,t);
  }
  assert.equal(s.q,40);assert.equal(s.states[i].farm.backlog,0);assert(!G.farmChoose(s,i,0));assert(!G.farmExpedite(s,i));
 }
 // Emergency shipment and repair allocation are consequential.
 let s=G.scenario(i,1);s.calendar=Array(10).fill(0);while(s.q<8)G.advance(s);
 const p=G.farmForecast(s,i);assert(p.short>0&&p.missed>0);
 const newFirst=G.clone(s), repairFirst=G.clone(s);newFirst.states[i].farm.allocation=1;repairFirst.states[i].farm.allocation=2;
 const a=G.farmForecast(newFirst,i),b=G.farmForecast(repairFirst,i);
 assert(a.shipped>b.shipped&&a.backlog>b.backlog);
 assert(G.farmExpedite(s,i));assert(!G.farmExpedite(s,i));const e=G.farmForecast(s,i);assert(e.expedited>0&&e.material>p.material&&e.missed<p.missed);
 G.advance(s);assert.equal(s.states[i].farm.expedite,false);
 console.log(name+': quiet lean gain '+quiet[0].net.toFixed(2)+'M; shock misses '+stress.map(x=>x.missed).join('/')+'; downtime '+stress.map(x=>x.downtime).join('/')+' (lean/dual/domestic).');
}
console.log('Farm inventory, upgrades, shortage/recovery, allocation, emergency freight and save migration passed for all three economies.');
