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
// Stakeholder ledger: cash, allocation, incidence, and legacy save migration.
const st=C.fresh(1);while(st.q<5)C.advance(st);const raw=C.forecast(st),baseImpact=C.downstream(st,raw);
assert(baseImpact.rows.some(x=>x.exposure>0));
const legacy=JSON.parse(JSON.stringify(st));delete legacy.impact;delete legacy.last.impact;
const oldHistory=JSON.stringify(legacy.history), oldCash=legacy.cash;C.upgrade(legacy);assert.equal(legacy.impact.start,5);assert.equal(legacy.cash,oldCash);assert.equal(JSON.stringify(legacy.history),oldHistory);
assert(C.set(st,'rental','farm'));const farm=C.downstream(st,raw);
assert(farm.covered<=C.rentalLimit*C.rentalDays&&farm.rows[1].covered===0&&farm.rows[2].covered===0);
assert(farm.rows[0].unserved<=baseImpact.rows[0].unserved);
assert(C.set(st,'rental','balanced'));const shared=C.downstream(st,raw);
assert(shared.covered<=C.rentalLimit*C.rentalDays);
for(let i=0;i<3;i++){const x=shared.rows[i];assert.equal(x.exposure,x.covered+x.unserved);assert(x.loss>=0&&x.rentalCost>=0);}
let incidence=[];for(const p of ['absorb','share','pass']){C.set(st,'pass',p);const d=C.downstream(st,raw);
 incidence.push(sum(d.rows.map(x=>x.buyerDelta+x.oemDelta+x.dealerDelta)));
 if(p==='absorb')assert(d.rows.every(x=>x.buyerDelta===0));
 if(p==='pass')assert(d.rows.every(x=>x.oemDelta===0&&x.dealerDelta===0));
}
near(incidence[0],incidence[1]);near(incidence[1],incidence[2]);
const cash=st.cash, before=st.impact.totals.map(x=>({...x})), planned=C.downstream(st,raw);
assert(C.advance(st));near(st.cash,cash+raw.operations-planned.rentalCost);
assert.deepEqual(st.last.shipped,raw.shipped);assert.deepEqual(st.last.backlog,raw.backlog);
planned.rows.forEach((row,i)=>Object.keys(row).forEach(k=>near(st.impact.totals[i][k],before[i][k]+row[k])));
assert(C.advance(legacy));assert.equal(legacy.impact.history.length,1);assert.equal(legacy.impact.start,5);
console.log('Stakeholder allocation, price-transfer conservation, rental cash, unchanged physical flow, and legacy save migration passed.');

// Unique work identities, capped recovery, and finite milestone slack.
// The fixture arguments are sampled exposure days, which are 10% of sector exposure.
const empty=(season,fe=0,fc=0,ce=0,cc=0)=>({season,rows:[{exposure:fe*10,covered:fc},{exposure:ce*10,covered:cc},{exposure:0,covered:0}]});
const fixture=C.fresh(0);fixture.q=3;fixture.recovery=undefined;C.upgrade(fixture);
const open=C.recoveryForecast(fixture,empty(1,80,10));
const block=open.tasks.find(t=>t.id==='farm-3');
assert.equal(block.waiting,70);assert.equal(block.onTime,80);
assert.equal(fixture.recovery.tasks.length,0);assert.deepEqual(C.recoveryForecast(fixture,empty(1,80,10)),open);
fixture.recovery=open;fixture.q=4;
const closed=C.recoveryForecast(fixture,empty(2,10,10,0,0)),settled=closed.tasks.find(t=>t.id==='farm-3');
assert.equal(settled.waiting,0);assert.equal(settled.recovered,60);assert.equal(settled.missed,10);assert(settled.closed);
assert.equal(closed.last.caughtUpAcres,2100);assert.equal(closed.last.missedAcres,350);
assert.equal(closed.tasks.filter(t=>t.id==='farm-3').length,1);assert.equal(closed.tasks.filter(t=>t.kind==='farm').length,2);
assert(closed.last.rentalUsed[0]<=10);assert.deepEqual(C.recoveryForecast({...fixture,recovery:closed},empty(2,10,10)),closed);
fixture.recovery=closed;fixture.q=5;
const later=C.recoveryForecast(fixture,empty(3,80,0));
assert.equal(later.tasks.find(t=>t.id==='farm-3').missed,10);assert.equal(later.tasks.filter(t=>t.id==='farm-3').length,1);
assert.equal(later.last.missedAcres,350); // only the distinct summer block misses; the prior 350 never repeats.
assert.equal(C.recoverySummary(later).missedAcres,700);
const shorter=C.recoveryForecast({...fixture,q:3,recovery:undefined},empty(1,70,10));
const catchup=C.recoveryForecast({...fixture,q:4,recovery:shorter},empty(2)).tasks.find(t=>t.id==='farm-3');
assert.equal(catchup.recovered,60);assert.equal(catchup.missed,0);
assert.equal(C.milestoneSlip(10,2,5),3);assert.equal(C.milestoneSlip(10,2,30),0);
const m=C.fresh(0);m.q=4;m.recovery=undefined;C.upgrade(m);
const project=C.recoveryForecast(m,empty(2,0,0,15,0));const pr=project.tasks.find(t=>t.kind==='construction');
assert.equal(pr.critical.lost,10);assert.equal(pr.parallel.lost,5);
m.recovery=project;m.q=5;
const finished=C.recoveryForecast(m,empty(3,0,0,30,2)),end=finished.tasks.find(t=>t.kind==='construction');
assert.equal(end.critical.recovered,2);assert.equal(end.critical.buffered,5);assert.equal(end.critical.slip,3);assert.equal(end.parallel.slip,0);assert.equal(end.slip,3);
assert.equal(finished.last.projectSlip,3);assert.equal(finished.last.rentalUsed[1],2);
const noShock=C.fresh(0);for(let q=0;q<12;q++){noShock.q=q;noShock.recovery=C.recoveryForecast(noShock,empty((q+2)%4));}
const ns=C.recoverySummary(noShock.recovery);assert.equal(ns.missedAcres,0);assert.equal(ns.projectsLate,0);assert.equal(ns.projectSlipDays,0);
for(let path=0;path<3;path++)for(const route of ['none','farm','construction','balanced']){
 const s=C.fresh(path);C.set(s,'rental',route);
 while(s.q<s.end){const f=C.forecast(s),i=C.downstream(s,f),rc=C.recoveryForecast(s,i),a=rc.last;
  assert(a.rentalUsed[0]<=i.rows[0].covered);assert(a.rentalUsed[1]<=i.rows[1].covered);
  assert.equal(new Set(rc.tasks.map(t=>t.id)).size,rc.tasks.length);
  rc.tasks.filter(t=>t.kind==='farm').forEach(t=>assert.equal(t.planned,t.onTime+t.recovered+t.waiting+t.missed));
  rc.tasks.filter(t=>t.kind==='construction').forEach(t=>{for(const b of [t.critical,t.parallel])assert(b.recovered<=b.lost);if(t.closed){assert.equal(t.slip,Math.max(t.critical.slip,t.parallel.slip));for(const b of [t.critical,t.parallel])assert.equal(b.lost,b.recovered+b.buffered+b.slip)}});
  const cash=s.cash;assert(C.advance(s));near(s.cash,cash+f.operations-i.rentalCost);assert.deepEqual(s.recovery,rc);
 }
 const x=C.recoverySummary(s.recovery);
 assert.equal(x.plannedAcres,x.onTimeAcres+x.recoveredAcres+x.waitingAcres+x.missedAcres);
 console.log('Recovery',path,route,JSON.stringify(x));
}
const oldSave=C.fresh(2);for(let q=0;q<5;q++)C.advance(oldSave);delete oldSave.recovery;const oldData=JSON.stringify(oldSave);C.upgrade(oldSave);assert.equal(oldSave.recovery.start,5);assert.equal(oldSave.recovery.tasks.length,0);const migrated={...oldSave};delete migrated.recovery;assert.equal(JSON.stringify(migrated),oldData);
console.log('Unique task persistence, planting windows, catch-up, missed acres, critical/parallel buffer, zero-shock outcome, cash/coverage conservation and legacy task migration passed.');

// End-customer availability: unique settlement IDs, time lag, finite buffers,
// late-vs-missed penalty, controlled no-shock outcome, and migration.
const cs=C.fresh(0);
const foodTask=(id,due,onTime,recovered,missed)=>({id,kind:'farm',name:id,closed:true,due,planned:100,onTime,recovered,missed});
const accessTask=(id,due,slip)=>({id,kind:'construction',name:id,closed:true,due,slip});
const fixtureRec={tasks:[foodTask('on-time',1,100,0,0),foodTask('recovered',1,80,20,0),foodTask('missed',1,80,0,20),accessTask('access',1,70)]};
cs.q=1;const pre=C.consequenceForecast(cs,fixtureRec);assert.equal(pre.events.length,0);assert.equal(pre.last.pending,4);
cs.q=2;const hold=C.consequenceForecast(cs,fixtureRec);assert.equal(hold.events.length,4);assert.equal(cs.consequences.events.length,0);
assert.deepEqual(hold.events.filter(x=>x.kind==='food').map(x=>x.produced),[80,100,97]);
assert.equal(hold.events.find(x=>x.id==='access').produced,0);
assert.equal(C.consequenceSummary(hold).foodUnserved,23);assert.equal(C.consequenceSummary(hold).accessUnserved,60);
C.set(cs,'response','both');const release=C.consequenceForecast(cs,fixtureRec);
assert.equal(release.foodStock,12);assert.equal(release.detourStock,0);
assert.equal(C.consequenceSummary(release).foodUnserved,0);assert.equal(C.consequenceSummary(release).accessUnserved,20);
assert.deepEqual(C.consequenceForecast(cs,fixtureRec),release);assert.equal(cs.consequences.foodStock,35);
cs.consequences=release;cs.q=3;const repeated=C.consequenceForecast(cs,fixtureRec);assert.equal(repeated.events.length,4);assert.equal(repeated.last.events.length,0);
const mixed={tasks:[...fixtureRec.tasks,foodTask('new-gap',2,0,0,100),accessTask('new-access',2,50)]};
const exhausted=C.consequenceForecast(cs,mixed);assert.equal(exhausted.foodStock,0);assert.equal(exhausted.events.length,6);assert.equal(exhausted.events.find(x=>x.id==='new-gap').bufferUsed,12);assert.equal(exhausted.events.find(x=>x.id==='new-access').bufferUsed,0);
assert.equal(exhausted.events.find(x=>x.id==='new-gap').unserved,88);
const priorSave=C.fresh(1);for(let q=0;q<6;q++)C.advance(priorSave);delete priorSave.consequences;const savedBefore=JSON.stringify(priorSave);
C.upgrade(priorSave);assert.equal(priorSave.consequences.start,6);assert.equal(priorSave.consequences.events.length,0);
const clone={...priorSave};delete clone.consequences;assert.equal(JSON.stringify(clone),savedBefore);
const migrationForecast=C.consequenceForecast(priorSave,priorSave.recovery);assert.equal(migrationForecast.events.length,0);
const stable=C.fresh(0);C.set(stable,'response','both');while(stable.q<stable.end)C.advance(stable,true);
const noOutage=C.consequenceSummary(stable.consequences);
assert.equal(noOutage.foodUnserved,0);assert.equal(noOutage.accessUnserved,0);assert.equal(noOutage.foodStock,35);assert.equal(noOutage.detourStock,40);
for(let path=0;path<3;path++)for(const response of ['hold','food','access','both']){
 const s=C.fresh(path);C.set(s,'response',response);
 while(s.q<s.end){
  const r=C.forecast(s),d=C.downstream(s,r),q=C.recoveryForecast(s,d),c=C.consequenceForecast(s,q),cash=s.cash;
  assert(C.advance(s));assert.deepEqual(s.consequences,c);near(s.cash,cash+r.operations-d.rentalCost);
  assert.equal(new Set(c.events.map(e=>e.id)).size,c.events.length);
  assert(c.foodStock>=0&&c.foodStock<=35&&c.detourStock>=0&&c.detourStock<=40);
  c.events.forEach(e=>{assert(e.produced>=0&&e.bufferUsed>=0&&e.unserved>=0);assert.equal(e.produced+e.bufferUsed,e.served);assert.equal(e.served+e.unserved,e.planned)});
  const t=C.consequenceSummary(c);assert.equal(t.foodStock+t.foodReserveUsed,35);assert.equal(t.detourStock+t.detourUsed,40);assert.equal(t.foodProduced+t.foodReserveUsed+t.foodUnserved,t.foodDemand);assert.equal(t.openAccess+t.detourUsed+t.accessUnserved,t.plannedAccess);
 }
 console.log('Availability',path,response,JSON.stringify(C.consequenceSummary(s.consequences)));
}
console.log('Unique harvest and service windows, no-outage, late yield, finite reserve availability, no duplicate output/cash, and old-save consequence migration passed.');
