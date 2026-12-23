const assert = require('node:assert/strict');
require('../docs/engine.js');
const G=global.Game;
const deals=[1,0,0,0,1,0,0,0];
function play(mode, schedule, projects, flexible=false) {
  let bit=0;
  const s=G.fresh(mode,()=>schedule>>(bit++)&1);
  while(!s.finished){
    if(s.pending){
      assert.equal(G.run(s),false);
      assert(G.decide(s,deals[s.calendar[s.q]]));
      assert.equal(G.decide(s,0),false);
    }
    const p=projects[s.q];
    if(p!=='.'){
      const original=JSON.stringify(s);
      if(G.build(s,+p)){
        assert.equal(G.build(s,1),false);
        assert(G.undo(s));
        assert.equal(original,JSON.stringify(s));
        assert(G.build(s,+p));
      }
    }
    if(flexible){
      s.ot=G.calc(s).orders-G.calc(s).units>=30;
      s.reserve=G.calc(s).foreign>70;
    }
    const f=G.calc(s), t=G.totals(s,true);
    assert.equal(f.local+f.bought+f.foreign,f.units*2);
    assert(f.units<=f.cap[2]&&f.units<=f.cap[4]&&f.units<=f.orders);
    if(s.effect.block) assert.equal(f.foreign,0);
    assert.deepEqual(G.run(s),f);
    assert.equal(s.money,f.cash);
    assert.equal(G.totals(s).units,t.units);
    assert.equal(G.totals(s).share,t.share);
  }
  assert(!G.run(s));
  return G.totals(s).won;
}
for(let n=0;n<8;n++){
  assert(play(0,n,'012401240124'));
  assert(play(1,n,'30214.2.04.1',true));
  assert(!play(0,n,'............'));
}
const start=G.fresh();
start.money=0;
assert(!G.build(start,1));
start.ot=true;start.reserve=true;
G.run(start);
assert(start.money<0&&start.finished&&!G.totals(start).won);
console.log('Both modes, all 8 schedules, idle losses and cash failure passed.');
