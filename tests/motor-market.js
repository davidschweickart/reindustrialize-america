'use strict';
const assert=require('node:assert/strict');
require('../docs/economy.js');const G=global.Sim;
const sum=x=>x.reduce((a,b)=>a+b,0),near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function audit(s,m){
 assert.deepEqual(G.motorMarket(s),m);
 for(const h of m.hubs){
  assert(h.allocated<=h.cap&&h.allocated<=h.demand);
  assert.equal(sum(h.requests.map(r=>r.qty)),h.demand);
  assert.equal(sum(h.requests.map(r=>r.filled)),h.allocated);
  assert.equal(h.requests.at(-1).filled,h.otherFilled);
  for(const r of h.requests){
   assert(Number.isInteger(r.filled)&&r.filled>=0&&r.filled<=r.qty);
   if(r.i<3)assert.equal(m.lots[r.i][r.j],r.filled);
  }
 }
 assert(sum(m.spot)<=m.spotCapacity);
 for(let i=0;i<3;i++){
  const p=G.farmForecast(s,i,m);
  assert.equal(p.normal,sum(m.lots[i]));
  assert.equal(p.opening+p.normal+p.expedited,p.shipped+p.repaired+p.inventory);
  assert.equal(p.orders,p.shipped+p.missed);
  assert(m.lots[i][2]===m.plans[i].lots[2]);
  assert(m.spot[i]>=0&&m.spot[i]<=Math.floor(m.plans[i].base*.30));
 }
}
let s=G.scenario(0,291);s.calendar=Array(10).fill(0);
for(let i=0;i<3;i++)G.farmChoose(s,i,1);
audit(s,G.motorMarket(s));while(s.q<8)G.advance(s);
s.states.forEach(a=>a.farm.bid=0);const base=G.motorMarket(s);audit(s,base);
assert(base.hubs.some(h=>h.demand>h.cap));
const premium=G.clone(s);assert(G.motorBid(premium,1,1));const high=G.motorMarket(premium);audit(premium,high);
assert(high.lots[1][1]>base.lots[1][1]);assert(high.lots[2][1]<base.lots[2][1],'competition must reduce another buyer’s allocation');
assert(G.farmForecast(premium,1,high).prices[1]>G.farmForecast(s,1,base).prices[1]);
const local=G.clone(s);local.states[1].farm.strategy=2;const protectedSupply=G.motorMarket(local);audit(local,protectedSupply);
assert(protectedSupply.lots[1][2]>0&&protectedSupply.lots[2][1]>base.lots[2][1],'local captive capacity frees merchant motors for other buyers');
// One shared air cargo pool; no double counting across buyers.
const air=G.clone(s);air.states.forEach(a=>a.farm.expedite=true);const expedited=G.motorMarket(air);audit(air,expedited);
assert.equal(sum(expedited.spot),expedited.spotCapacity);
const forecast=G.motorMarket(air),round=JSON.parse(JSON.stringify(air));G.advance(air);G.advance(round);assert.deepEqual(air,round);
assert.deepEqual(air.motorMarket.last.lots,forecast.lots);assert.deepEqual(air.motorMarket.last.spot,forecast.spot);
for(let i=0;i<3;i++)assert.deepEqual(air.states[i].farm.last.lots,forecast.lots[i]);
// Old v5 fields survive migration; market tracking starts at current quarter.
const previous=G.clone(s),history=JSON.stringify(previous.history),food=JSON.stringify(previous.states[0].food),corp=JSON.stringify(previous.states[0].corp);
delete previous.motorMarket;previous.states.forEach(a=>delete a.farm.bid);G.migrate(previous);
assert.equal(previous.motorMarket.started,8);assert.equal(previous.motorMarket.history.length,0);assert.equal(JSON.stringify(previous.history),history);assert.equal(JSON.stringify(previous.states[0].food),food);assert.equal(JSON.stringify(previous.states[0].corp),corp);
for(let i=0;i<3;i++){const t=G.scenario(i,873);while(t.q<40){audit(t,G.motorMarket(t));G.advance(t);}assert(!G.motorBid(t,i,1));assert.equal(t.motorMarket.history.length,40);}
console.log('Controlled quarter: North American hub allocation for China '+base.lots[1][1]+' → '+high.lots[1][1]+', Europe '+base.lots[2][1]+' → '+high.lots[2][1]+'.');
console.log('Finite merchant and expedited pools, rival competition, local capacity substitution, simultaneous settlement, migration and full campaigns passed.');
