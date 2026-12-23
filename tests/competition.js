// Run with Node from tests/competition.js, or set ECONOMY_PATH to an absolute engine path.
'use strict';
const assert = require('node:assert/strict');
require(process.env.ECONOMY_PATH || '../docs/economy.js');
const G = global.Sim;
const seeds = [291,582,873,1164,1455,1746,2037,2328,2619,987654,2147483647,4294967295];
const strategies = [
  {policy:2, order:'748427427477'}, // U.S. training, cells, assembly and grid
  {policy:0, order:'429274779447'}, // China cells, grid, tooling and training
  {policy:2, order:'343437472437'}  // EU energy contracts, cells, training and grid
];
// Independent fixture in quarters, one row per economy, in project order.
const durations = [
  [9,4,10,5,7,4,5,4,8,5], [7,4,8,5,6,4,4,4,6,4], [10,4,10,5,8,4,5,4,8,5]
];
const sum = xs => xs.reduce((a,b)=>a+b,0);
const eps = 1e-7;
function near(a,b,label) {
  assert(Math.abs(a-b)<=eps, label+' mismatch '+a+' vs '+b);
}
function positive(x) {
  assert(Number.isFinite(x) && x>=-eps,'Invalid quantity '+x);
}
function percentage(x) {
  positive(x);
  assert(x<=100+eps,'Percentage above 100 '+x);
}
function roundTrip(s) {
  const copy = JSON.parse(JSON.stringify(s));
  assert.deepEqual(copy,s);
  assert.deepEqual(G.point(copy),G.point(s));
  assert.deepEqual(G.goals(copy),G.goals(s));
  return copy;
}
function projects(i) {
  for (let k=0;k<G.plans.length;k++) {
    let s=G.scenario(i,291);
    const q=G.quote(s,i,k), d=durations[i][k], opening=s.states[i].cash;
    assert.equal(q.duration,d);
    assert(!q.blocked);
    assert(G.build(s,i,k));
    assert(!G.build(s,i,k),'Duplicate project');
    near(s.states[i].cash,opening-q.cost,'Initial investment');
    near(s.states[i].spent,q.cost,'Spending');
    assert(G.cancel(s,i,k));
    assert(!G.cancel(s,i,k),'Duplicate refund');
    near(s.states[i].cash,opening,'Full refund');
    near(s.states[i].spent,0,'Reversed spending');
    assert(G.build(s,i,k));
    assert.equal(s.states[i].projects[0].due,d);
    for (let t=1;t<=d;t++) {
      assert(G.advance(s));
      if(t===Math.floor(d/2)){
        s=roundTrip(s);
        const alt=G.clone(s), a=alt.states[i], cash=a.cash;
        assert(G.cancel(alt,i,k));
        near(a.cash-cash,q.cost*(d-t)/d,'Prorated refund');
        near(a.spent,q.cost*t/d,'Sunk cost');
        assert.equal(a.projects.length,0);
        while(alt.q<d)assert(G.advance(alt));
        assert.equal(a.lv[k],0,'Cancelled project went online');
      }
      assert.equal(s.states[i].lv[k],t===d?1:0,'Project completion quarter');
      assert.equal(s.states[i].projects.length,t===d?0:1);
    }
    assert(!G.cancel(s,i,k),'Completed project refunded');
  }
  const empty=G.scenario(i,291);
  empty.states[i].cash=0;
  assert(!G.build(empty,i,0));
  assert.equal(empty.states[i].spent,0);
}
function audit(s) {
  const economies=G.clear(s), markets=economies.markets;
  assert.equal(markets.length,3);
  for(const [k,m] of markets.entries()){
    const g=m.grid;
    assert.equal(g.length,4); // includes other world markets
    m.demand.forEach(positive);
    m.prices.forEach(positive);
    m.delivered.flat().forEach(positive);
    const exports=[], imports=[];
    for(let i=0;i<4;i++){
      assert.equal(g[i].length,4);
      g[i].forEach(positive);
      const sold=sum(g[i]), received=sum(g.map(row=>row[i]));
      assert(received<=m.demand[i]+eps,'Orders overfilled');
      exports.push(sold-g[i][i]);
      imports.push(received-g[i][i]);
      if(i===3) continue;
      const a=economies[i];
      assert(sold<=a.capacity[k]+eps,'Output exceeded effective capacity');
      near(a.production[k],sold,'Production');
      near(a.exports[k],exports[i],'Exports');
      near(a.imports[k],imports[i],'Imports');
      near(a.local[k]*m.demand[i]/100,g[i][i],'Domestic share');
      near(a.coverage[k]*m.demand[i]/100,received,'Demand served');
    }
    near(sum(exports),sum(imports),'World trade volume');
  }
  for (const [i,a] of economies.entries()){
    const state=s.states[i];
    assert(state.projects.length<=2);
    for (const p of state.projects) {
      assert(p.start<=s.q && p.due>s.q);
      assert.equal(p.due-p.start,durations[i][p.k]);
    }
    for (const level of state.lv) assert(Number.isInteger(level)&&level>=0&&level<=4);
    [state.cash,state.spent,a.exportValue,a.importValue,a.index,a.income,a.lost,a.storage,
     a.price,a.available,a.load,a.gen,a.density,...a.capacity,...a.rating,...a.energy,
     ...a.production,...a.imports,...a.exports,...a.cost].forEach(positive);
    [a.home,a.grid,...a.local,...a.coverage,...a.util].forEach(percentage);
    const sales=sum(markets.map((m,k)=>a.exports[k]*m.prices[i]));
    const purchases=sum(markets.map(m=>sum(m.grid.map((row,j)=>i===j?0:row[i]*m.prices[j]))));
    near(a.exportValue,sales,'Export sales');
    near(a.importValue,purchases,'Import purchases');
    near(a.net,sales-purchases,'Trade balance'); // deficits are valid
  }
}
function play(player,seed) {
  let s=G.scenario(player,seed);
  const strategy=strategies[player], queue=Array.from(strategy.order,Number);
  assert.equal(s.end,40);
  assert.deepEqual(s.calendar.slice().sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9]);
  s.states[player].policy=strategy.policy;
  s.states[player].priority=0;
  audit(s);
  for(let t=0;t<40;t++){
    while(queue.length && G.build(s,player,queue[0]))queue.shift();
    if(t===7 || t===19 || t===32){
      const restored=roundTrip(s);
      assert(G.advance(s) && G.advance(restored));
      assert.deepEqual(restored,s,'Simulation diverged after reloading');
      s=restored;
    }else assert(G.advance(s));
    assert.equal(s.q,t+1);
    assert.equal(s.history.length,s.q+1);
    audit(s);
  }
  const finished=roundTrip(s);
  assert(!G.advance(s) && !G.build(s,player,0));
  assert.deepEqual(s,finished);
  const goals=G.goals(s);
  assert.equal(goals.length,3);
  for(const [name,value,target,,lower] of goals){
    positive(value);
    assert(lower ? value<=target : value>=target,
      G.regions[player].name+' seed '+seed+' '+name+' scored '+value+' vs '+target);
  }
  return s.calendar.at(-1);
}
for(let i=0;i<3;i++){
  projects(i);
  const endings=new Set(seeds.map(seed=>play(i,seed)));
  assert.deepEqual([...endings].sort(),[1,2,3,4,5,6,7,8,9]);
  console.log(G.regions[i].name+' won '+seeds.length+' campaigns across all '+endings.size+' final shocks.');
}
console.log('Trade, production, grid, financing, construction timing, refunds and save/reload checks passed.');
