'use strict';
const assert=require('node:assert/strict');
require('../docs/economy.js');const G=global.Sim;
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(let i=0;i<3;i++){
 const quiet=G.corpChoices.map((_,k)=>G.corpReplay(i,k,false));
 const stress=G.corpChoices.map((_,k)=>G.corpReplay(i,k,true));
 assert(quiet[1].cash>quiet[2].cash&&quiet[2].cash>quiet[0].cash);
 assert(stress[1].missed>stress[2].missed&&stress[2].missed>stress[0].missed);
 assert(stress[1].downtime>stress[2].downtime&&stress[2].downtime>stress[0].downtime);
 assert(stress[1].price>stress[2].price&&stress[2].price>stress[0].price);
 assert.equal(stress[0].hhi,5008);assert.equal(stress[1].hhi,10000);assert.equal(stress[2].hhi,10000);
 let old=G.scenario(i,11);for(let j=0;j<15;j++)G.advance(old);
 const prior=JSON.stringify(old.states[i].farm),food=JSON.stringify(old.states[i].food);old.states.forEach(a=>delete a.corp);G.migrate(old);
 assert.equal(JSON.stringify(old.states[i].farm),prior);assert.equal(JSON.stringify(old.states[i].food),food);assert.equal(old.states[i].corp.offerQ,15);
 for(let k=0;k<3;k++){
  const s=G.scenario(i,431),a=s.states[i];s.calendar=Array(10).fill(0);
  assert(!G.corpChoose(s,i,k));assert(G.farmChoose(s,i,1));while(s.q<3)G.advance(s);
  const q=G.corpQuote(s,i,k),cash=a.cash;assert(G.corpChoose(s,i,k));near(a.cash,cash-q.cost);assert(!G.corpChoose(s,i,k));assert(!G.corpExposure(s,i).active);
  G.advance(s);assert(!G.corpExposure(s,i).active);G.advance(s);assert(G.corpExposure(s,i).active);
  assert.equal(G.corpExposure(s,i).common,k!==0);
  while(s.q<8)G.advance(s);
  assert(G.corpExposure(s,i).stress);const f=G.farmForecast(s,i);assert.equal(f.opening+f.normal+f.expedited,f.shipped+f.repaired+f.inventory);
  const alt=JSON.parse(JSON.stringify(s));G.advance(s);G.advance(alt);assert.deepEqual(s,alt);
  G.advance(s);assert(!G.corpExposure(s,i).stress);
 }
 console.log(G.regions[i].name+': missed deliveries '+stress.map(x=>x.missed).join('/')+' (independent / combined / ring-fenced).');
}
console.log('Ownership concentration, qualification timing, review cost, correlated failure, replay and v4 save migration passed.');
