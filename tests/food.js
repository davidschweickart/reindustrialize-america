'use strict';
const assert=require('node:assert/strict');
require('../docs/economy.js');const G=global.Sim;
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(let i=0;i<3;i++){
 const r=G.regions[i].name;
 let prior=G.scenario(i,194);for(let j=0;j<4;j++)G.advance(prior);
 const farm=JSON.stringify(prior.states[i].farm),history=JSON.stringify(prior.history);
 prior.states.forEach(x=>delete x.food);G.migrate(prior);
 assert.equal(prior.states[i].food.started,4);assert.equal(JSON.stringify(prior.states[i].farm),farm);assert.equal(JSON.stringify(prior.history),history);
 const lean=G.farmReplay(i,0),dual=G.farmReplay(i,1),local=G.farmReplay(i,2);
 assert(lean.foodOutput<dual.foodOutput&&dual.foodOutput<local.foodOutput);
 assert(lean.peakFoodPrice>dual.peakFoodPrice&&dual.peakFoodPrice>local.peakFoodPrice);
 assert(lean.confidence<dual.confidence&&dual.confidence<local.confidence);
 let s=G.scenario(i,7);s.calendar=Array(10).fill(0); const a=s.states[i];
 const q=G.foodQuote(s,i,'stock'),c=a.cash;assert(q.qty>0&&q.cost>0);assert(G.foodChoose(s,i,'stock'));near(a.cash,c-q.cost);assert(!G.foodChoose(s,i,'stock'));
 const p=G.foodForecast(s,i);G.advance(s);near(a.food.reserve,p.reserve);assert.equal(a.food.action,null);
 while(s.q<8)G.advance(s);
 const stress=G.foodForecast(s,i);assert(stress.cropLoss>0&&stress.price>100);
 const release=G.clone(s),imp=G.clone(s);const before=release.states[i].cash;
 assert(G.foodChoose(release,i,'release'));near(release.states[i].cash,before);
 const rel=G.foodForecast(release,i);assert(rel.price<stress.price&&rel.reserve<stress.reserve);
 const offer=G.foodQuote(imp,i,'import');assert(offer.cost>0);assert(G.foodChoose(imp,i,'import'));near(imp.states[i].cash,s.states[i].cash-offer.cost);assert(!G.foodChoose(imp,i,'release'));
 assert(G.foodForecast(imp,i).price<stress.price);
 const round=JSON.parse(JSON.stringify(imp));G.advance(round);G.advance(imp);assert.deepEqual(round,imp);
 for(let j=s.q;j<40;j++){
  const f=G.foodForecast(s,i);assert(f.reserve>=0&&f.reserve<=30&&f.confidence>=0&&f.confidence<=100&&f.output>=60&&f.output<=100&&f.unmet>=0);
  G.advance(s);
 }
 assert(!G.foodChoose(s,i,'stock'));assert(s.states[i].food.last.price<stress.price);assert(s.states[i].food.last.output>stress.output);
 console.log(r+': peak food price '+lean.peakFoodPrice.toFixed(1)+' / '+dual.peakFoodPrice.toFixed(1)+' / '+local.peakFoodPrice.toFixed(1)+' (lean, dual, local).');
}
console.log('Cascading agricultural output, food price, policy budgets, reserves, recovery and v3 save migration passed.');
