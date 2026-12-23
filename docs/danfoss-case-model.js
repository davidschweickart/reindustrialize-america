/* Historical transaction case-study simulation. No company operating data used.
   All volumes, post-remedy allocations, prices, disruptions, and support costs
   are illustrative game parameters. The complaint's historical figures are
   displayed as evidence separately, never as measured post-remedy outcomes. */
(function(out){
'use strict';
const policies=[
 {name:'Block acquisition',tag:'Counterfactual',shares:[[.53,.24,.23],[.43,.41,.16]],price:1,description:'Keep both incumbent supplier groups independent. No integration benefit and no transfer ramp.'},
 {name:'Allow without remedy',tag:'Counterfactual',shares:[[.77,0,.23],[.84,0,.16]],price:.94,description:'Consolidate ownership in the model. Lower assumed conversion cost; a common disruption hits more capacity.'},
 {name:'Divestiture remedy',tag:'Historical policy type · modeled implementation',shares:[[.40,.37,.23],[.41,.43,.16]],price:1.025,description:'Create an independent successor supplier. Model uncertain transition capacity and optional buyer support. These synthetic shares are not actual post-divestiture shares.'}
];
const sectors=[
 {name:'Agriculture',orders:240,repair:[48,32],bom:[1,1],loss:2.1},
 {name:'Construction',orders:180,repair:[50,38],bom:[2,1],loss:3.0},
 {name:'Industrial / field service',orders:120,repair:[30,22],bom:[1,1],loss:1.5}
];
// Representative operator network: all coefficients are fictional gameplay
// assumptions; exposure days represent workload, not measured equipment downtime.
const stakeholders=[
 {name:'Farmers',activity:'Fieldwork acres delayed',perDay:35,dayValue:550,rental:320,margin:900,season:[.65,1.5,1.4,1.15]},
 {name:'Construction contractors',activity:'Crew-days disrupted',perDay:1,dayValue:1100,rental:620,margin:1200,season:[.8,1.25,1.3,1]},
 {name:'Industrial / field service operators',activity:'Service jobs delayed',perDay:2,dayValue:650,rental:420,margin:750,season:[1,1,1,1]}
];
const rentalLimit=24,rentalDays=10;
function newImpact(q){return {start:q,pass:'share',rental:'none',totals:stakeholders.map(()=>({exposure:0,covered:0,unserved:0,work:0,loss:0,rentalCost:0,buyerDelta:0,oemDelta:0,dealerDelta:0,oemDeferred:0,dealerDeferred:0})),history:[]}}
// Task-level consequences are a distinct, finite illustrative sample of the
// stakeholder exposure ledger. They do not create a second economic loss.
const recoveryRules={sampleExposureShare:.10,farmDays:150,acresPerDay:35,farmSpare:60,criticalDays:80,parallelDays:40,criticalBuffer:5,parallelFloat:30,constructionSpare:30};
function newRecovery(q){return {version:1,start:q,tasks:[],last:null}}
function upgrade(s){if(!s.impact)s.impact=newImpact(s.q);if(!s.recovery)s.recovery=newRecovery(s.q);if(!s.consequences)s.consequences=newConsequences(s.q);return s}
function milestoneSlip(lost,recovered,buffer){return Math.max(0,lost-recovered-buffer)}
function recoverySummary(rec){
 const f=rec.tasks.filter(x=>x.kind==='farm'),c=rec.tasks.filter(x=>x.kind==='construction');
 const count=(xs,k)=>xs.reduce((n,x)=>n+x[k],0);
 const acres=recoveryRules.acresPerDay;
 return {plannedAcres:count(f,'planned')*acres,onTimeAcres:count(f,'onTime')*acres,recoveredAcres:count(f,'recovered')*acres,waitingAcres:count(f,'waiting')*acres,missedAcres:count(f,'missed')*acres,
  projectCount:c.length,projectsPending:c.filter(x=>!x.closed).length,projectsLate:c.filter(x=>x.closed&&x.slip>0).length,
  projectSlipDays:count(c,'slip'),maxSlip:c.reduce((max,x)=>Math.max(max,x.slip),0)};
}
// Forecast on a copy (repeated UI draws do not create extra tasks). Two distinct
// farm cohorts open in spring and summer, each closes in the following quarter.
// A construction opening milestone starts every other quarter. Rental days
// are the SAME funded coverage from the sector ledger, spent once on the
// sampled queue, earliest deadline first. No new network cash is charged.
function recoveryForecast(s,d){
 const prior=s.recovery||newRecovery(s.q),rec=JSON.parse(JSON.stringify(prior)),q=s.q,r=recoveryRules;
 if(rec.last&&rec.last.q===q)return rec;
 const season=d.season,year=2021+Math.floor((q+2)/4),farm=d.rows[0],construction=d.rows[1];
 // The tracked blocks/projects represent one tenth of wider sector exposure;
 // the player may concentrate their sector's funded rentals on these deadlines.
 const farmExposure=Math.round(farm.exposure*r.sampleExposureShare),constructionExposure=Math.round(construction.exposure*r.sampleExposureShare);
 const activity={q,newAcres:0,caughtUpAcres:0,missedAcres:0,newCritical:0,newParallel:0,recoveredCritical:0,recoveredParallel:0,bufferedDays:0,projectSlip:0,closedProjects:0,rentalUsed:[0,0],spareUsed:[0,0]};
 let farmRent=farm.covered,farmSpare=Math.max(0,r.farmSpare-farmExposure);
 // Consume each cohort's pending work at most once, and settle it only at
 // its deadline. An unresolved machine does not recreate last quarter's acres.
 for(const t of rec.tasks.filter(x=>x.kind==='farm'&&!x.closed&&x.open<q).sort((a,b)=>a.due-b.due)){
   const rental=Math.min(t.waiting,farmRent);farmRent-=rental;activity.rentalUsed[0]+=rental;
   const spare=Math.min(t.waiting-rental,farmSpare);farmSpare-=spare;activity.spareUsed[0]+=spare;
   const done=rental+spare;t.waiting-=done;t.recovered+=done;activity.caughtUpAcres+=done*r.acresPerDay;
   if(q>=t.due){t.missed=t.waiting;t.waiting=0;t.closed=true;activity.missedAcres+=t.missed*r.acresPerDay}
 }
 if((season===1||season===2)&&!rec.tasks.some(x=>x.id==='farm-'+q)){
   const planned=r.farmDays,exposed=Math.min(planned,farmExposure),covered=Math.min(exposed,farmRent);
   farmRent-=covered;activity.rentalUsed[0]+=covered;
   const t={kind:'farm',id:'farm-'+q,name:year+' '+(season===1?'spring':'summer')+' planting block',open:q,due:q+1,planned,onTime:planned-exposed+covered,recovered:0,waiting:exposed-covered,missed:0,closed:false};
   rec.tasks.push(t);activity.newAcres=planned*r.acresPerDay;
 }
 // One project with two concurrent branches. Allocate new exposure across
 // branches without duplication; recover critical before parallel work.
 let constructionRent=construction.covered,constructionSpare=Math.max(0,r.constructionSpare-constructionExposure);
 for(const t of rec.tasks.filter(x=>x.kind==='construction'&&!x.closed&&x.open<q)){
   for(const [k,field] of [['critical','recoveredCritical'],['parallel','recoveredParallel']]){
      const b=t[k],remaining=b.lost-b.recovered;
      const rental=Math.min(remaining,constructionRent);constructionRent-=rental;activity.rentalUsed[1]+=rental;
      const spare=Math.min(remaining-rental,constructionSpare);constructionSpare-=spare;activity.spareUsed[1]+=spare;
      b.recovered+=rental+spare;activity[field]+=rental+spare;
   }
   if(q>=t.due){
      for(const k of ['critical','parallel']){const b=t[k];b.buffered=Math.min(b.buffer,b.lost-b.recovered);b.slip=milestoneSlip(b.lost,b.recovered,b.buffer)}
      // Concurrent branches can finish together. Use the longer overrun,
      // never add two concurrent delays to the project's milestone.
      t.slip=Math.max(t.critical.slip,t.parallel.slip);t.closed=true;
      activity.bufferedDays+=t.critical.buffered+t.parallel.buffered;activity.projectSlip+=t.slip;activity.closedProjects++;
   }
 }
 if(q%2===0&&!rec.tasks.some(x=>x.id==='construction-'+q)){
   const lost=allocate(constructionExposure,[r.criticalDays,r.parallelDays]);
   const branches=[{planned:r.criticalDays,buffer:r.criticalBuffer},{planned:r.parallelDays,buffer:r.parallelFloat}].map((b,i)=>{
      const rental=Math.min(lost[i],constructionRent);constructionRent-=rental;activity.rentalUsed[1]+=rental;
      return {...b,lost:lost[i],rentalAtStart:rental,recovered:rental,buffered:0,slip:0};
   });
   rec.tasks.push({kind:'construction',id:'construction-'+q,name:'Opening milestone '+(Math.floor(q/2)+1),open:q,due:q+1,critical:branches[0],parallel:branches[1],slip:0,closed:false});
   activity.newCritical=lost[0];activity.newParallel=lost[1];
 }
 rec.last=activity;return rec;
}
// End-customer sample: translate each uniquely settled task into one later
// harvest or opening-service window. Units are fictional service/supply tokens,
// not additional monetary losses, US crop output, or actual project delays.
const consequenceRules={foodUnitsPerBlock:100,lateYieldFactor:.85,serviceWindow:60,foodReserve:35,detourDays:40};
function newConsequences(q){return {version:1,start:q,response:'hold',foodStock:consequenceRules.foodReserve,detourStock:consequenceRules.detourDays,events:[],last:null}}
function consequenceSummary(c){
 const food=c.events.filter(x=>x.kind==='food'),access=c.events.filter(x=>x.kind==='access'),total=(a,k)=>a.reduce((n,x)=>n+x[k],0);
 return {harvests:food.length,foodDemand:total(food,'planned'),foodProduced:total(food,'produced'),foodReserveUsed:total(food,'bufferUsed'),foodUnserved:total(food,'unserved'),foodStock:c.foodStock,
  windows:access.length,plannedAccess:total(access,'planned'),openAccess:total(access,'produced'),detourUsed:total(access,'bufferUsed'),accessUnserved:total(access,'unserved'),detourStock:c.detourStock};
}
function consequenceForecast(s,recovery){
 const prior=s.consequences||newConsequences(s.q),c=JSON.parse(JSON.stringify(prior)),q=s.q,r=consequenceRules;
 if(c.last&&c.last.q===q)return c;
 const foodResponse=c.response==='food'||c.response==='both',accessResponse=c.response==='access'||c.response==='both';
 // Legacy saves begin with new closures from their adoption quarter. No
 // invented past harvests, hypothetical historic reserve use, or replays.
 const eligible=recovery.tasks.filter(t=>t.closed&&t.due>=c.start).sort((a,b)=>a.due-b.due||a.id.localeCompare(b.id));
 const already=new Set(c.events.map(x=>x.id));const events=[];
 for(const t of eligible){
   if(t.due+1>q||already.has(t.id))continue;
   let event;
   if(t.kind==='farm'){
      const planned=r.foodUnitsPerBlock,produced=clamp(Math.floor(planned*(t.onTime+r.lateYieldFactor*t.recovered)/Math.max(1,t.planned)),0,planned);
      const bufferUsed=foodResponse?Math.min(c.foodStock,planned-produced):0;
      c.foodStock-=bufferUsed;
      event={id:t.id,name:t.name,kind:'food',q,planned,produced,bufferUsed,served:produced+bufferUsed,unserved:planned-produced-bufferUsed};
   }else if(t.kind==='construction'){
      const planned=r.serviceWindow,produced=clamp(planned-t.slip,0,planned);
      const bufferUsed=accessResponse?Math.min(c.detourStock,planned-produced):0;
      c.detourStock-=bufferUsed;
      event={id:t.id,name:t.name,kind:'access',q,planned,produced,bufferUsed,served:produced+bufferUsed,unserved:planned-produced-bufferUsed,slip:t.slip};
   }else continue;
   already.add(t.id);events.push(event);c.events.push(event);
 }
 c.last={q,events,pending:eligible.filter(t=>!already.has(t.id)).length};return c;
}
const products=['Orbital motors','Steering units'],sum=a=>a.reduce((x,y)=>x+y,0),clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const sourceLabels=['Incumbent group A · modeled','Independent group B · modeled','Other qualified suppliers · pooled'];
const events=[
 {title:'Transaction review',detail:'Start with the chosen regulatory path. Historical dates and simulated operations are separate.'},
 {title:'Transition planning',detail:'A simulated risk period for inventory, qualification and continuity.'},
 {title:'Demand surge',mult:1.16,detail:'Illustrative demand surge lifts equipment orders 16% in every path.'},
 {title:'Qualification window',detail:'Resolve capacity and build inventory before the next stress.'},
 {title:'Shared input failure',fail:.22,detail:'Hypothetical disruption leaves supplier group A with 22% of normal capacity. Applied to every path.'},
 {title:'Shared input failure continues',fail:.22,detail:'Same hypothetical outage continues; repair backlogs compete with assembly.'},
 {title:'Recovery begins',fail:.68,detail:'Group A returns to 68% of modeled capacity.'},
 {title:'Freight constraints',freight:.80,detail:'A fictional logistics disruption cuts merchant deliveries by 20%.'},
 {title:'Normal operations',detail:'Supply returns to its modeled baseline.'},
 {title:'Stable orders',detail:'Evaluate whether added capacity was worth the investment.'},
 {title:'Stable orders',detail:'Clear deferred repair work where enough components are available.'},
 {title:'Final quarter',detail:'Compare cumulative network costs, delays and machine downtime.'}
];
function fresh(path){
 if(!policies[path])throw Error('Invalid path');
 return {version:1,path,q:0,end:12,cash:12,stock:[180,135],repair:sectors.map(()=>[0,0]),reserve:0,priority:'balanced',qualifyDue:null,supported:false,investment:0,
   totals:{shipped:0,missed:0,repaired:0,downtime:0,partsSpend:0,operations:0,received:[0,0],spentBy:[0,0],missedBy:[0,0,0],downBy:[0,0,0]},history:[],last:null,impact:newImpact(0),recovery:newRecovery(0),consequences:newConsequences(0)};
}
function quote(s,k){
 const cost=k==='qualify'?3.0:k==='support'?1.8:0;
 let reason='';
 if(s.q>=s.end)reason='Campaign ended';
 else if(k==='qualify'&&(s.qualifyDue!==null||s.q+3>=s.end))reason=s.qualifyDue!==null?'Alternative already committed':'Not enough time';
 else if(k==='support'&&(s.path!==2||s.supported||s.q>=4))reason='Available during remedy transition only';
 else if(!['qualify','support'].includes(k))reason='Unknown action';
 else if(s.cash<cost)reason='Insufficient network cash';
 return {cost,reason};
}
function invest(s,k){
 const p=quote(s,k);if(p.reason)return false;
 s.cash-=p.cost;s.investment+=p.cost;
 if(k==='qualify')s.qualifyDue=s.q+3;else s.supported=true;
 return true;
}
function set(s,k,v){
 if(s.q>=s.end)return false;
 if(k==='pass'&&['absorb','share','pass'].includes(v)){upgrade(s).impact.pass=v;return true}
 if(k==='response'&&['hold','food','access','both'].includes(v)){upgrade(s).consequences.response=v;return true}
 if(k==='rental'&&['none','farm','construction','industrial','balanced'].includes(v)){upgrade(s).impact.rental=v;return true}
 if(k==='reserve'&&[0,1].includes(v)){s.reserve=v;return true}
 if(k==='priority'&&['repair','build','balanced'].includes(v)){s.priority=v;return true}
 return false;
}
// Whole component supply, matching against finite orders and allocations.
function allocate(want,caps){
 const lim=Math.min(want,sum(caps)),r=caps.map(c=>Math.floor(lim*c/(sum(caps)||1)));
 let left=lim-sum(r);for(let k=0;k<caps.length&&left>0;k++){const x=Math.min(left,caps[k]-r[k]);r[k]+=x;left-=x;}
 return r;
}
function forecast(s,quiet=false){
 const q=Math.min(s.q,11),policy=policies[s.path],event=quiet?{title:'Quiet comparison'}:events[q],
  orders=sectors.map(x=>Math.round(x.orders*(event.mult||1))),arrivals=sectors.map(x=>x.repair.slice());
 const repairs=arrivals.map((v,i)=>v.map((n,k)=>n+s.repair[i][k]));
 const base=[0,1].map(k=>sum(sectors.map((x,i)=>orders[i]*x.bom[k]+arrivals[i][k])));
 const wanted=[0,1].map(k=>sum(sectors.map((x,i)=>orders[i]*x.bom[k]+repairs[i][k])));
 const capacities=[0,1].map(k=>{
   const rate=[event.fail||1,1,1];
   if(s.path===2&&q<4)rate[1]=s.supported?Math.min(1,.91+.03*q):[.68,.76,.86,.96][q];
   const cap=policy.shares[k].map((v,g)=>Math.floor(base[k]*1.14*v*rate[g]*(event.freight||1)));
   cap.push(s.qualifyDue!==null&&q>=s.qualifyDue?Math.floor(base[k]*.23):0);
   return cap;
 });
 const target=base.map(v=>Math.round(v*(s.reserve?.70:.24)));
 const receipts=[0,1].map(k=>allocate(Math.max(0,wanted[k]+target[k]-s.stock[k]),capacities[k]));
 const available=s.stock.map((v,k)=>v+sum(receipts[k]));const inventory=available.slice(),shipped=[0,0,0],fixed=sectors.map(()=>[0,0]);
 // Round-robin allocation among sectors; new builds require every modeled part.
 function rep(onePass=false){let progress;do{progress=false;
  for(let i=0;i<3;i++)for(let k=0;k<2;k++)if(fixed[i][k]<repairs[i][k]&&inventory[k]>0){inventory[k]--;fixed[i][k]++;progress=true;}
 }while(progress&&!onePass)}
 function build(onePass=false){let progress;do{progress=false;
  for(let i=0;i<3;i++){const bom=sectors[i].bom;if(shipped[i]<orders[i]&&bom.every((x,k)=>x<=inventory[k])){bom.forEach((x,k)=>inventory[k]-=x);shipped[i]++;progress=true;}}
 }while(progress&&!onePass)}
 if(s.priority==='repair'){rep();build()}
 else if(s.priority==='build'){build();rep()}
 else {let old;do{old=inventory[0]+inventory[1];rep(true);for(let n=0;n<5;n++)build(true)}while(inventory[0]+inventory[1]<old)}
 const backlog=repairs.map((r,i)=>r.map((v,k)=>v-fixed[i][k])),missed=orders.map((v,i)=>v-shipped[i]);
 // Unit dollars are illustrative; spending in USD millions. Scarcity is
 // less than full price pass-through. Each repair order models one machine.
 const unit=[0,1].map(k=>[1200,800][k]*policy.price*(1+clamp(wanted[k]/Math.max(1,sum(capacities[k]))-1,0,.55)*.40)*(event.freight?1.12:1));
 const partsSpend=sum(receipts.map((r,k)=>sum(r)*unit[k]))/1e6;
 const contribution=sum(shipped.map(v=>v*.009))+sum(fixed.flat())*.0018;
 const runningLoss=sum(backlog.map((r,i)=>sum(r)*sectors[i].loss))*.001;
 const carrying=sum(inventory)*.00008,operations=contribution-partsSpend-runningLoss-carrying;
 return {q,event,orders,arrivals,repairs,base,wanted,capacities,receipts,available,inventory,shipped,fixed,backlog,missed,unit,partsSpend,contribution,runningLoss,carrying,operations};
}
// Pass-through distributes only the price variance on used components, not
// a second purchase. Deferred contribution is an opportunity proxy, not cash.
function downstream(s,r){
 const cfg=s.impact||newImpact(s.q),quarter=(r.q+2)%4,pass={absorb:0,share:.5,pass:1}[cfg.pass],routes=['farm','construction','industrial'];
 const needs=stakeholders.map((x,i)=>Math.round((sum(r.backlog[i])*30+r.missed[i]*6)*x.season[quarter]));
 // Finite dealer/contract rental availability expressed in machine-days.
 const capacities=needs.map((n,i)=>cfg.rental==='balanced'||cfg.rental===routes[i]?n:0);
 let pool=cfg.rental==='none'?0:rentalLimit*rentalDays;
 // Network sponsorship cannot exceed current positive cash. Allocate up to
 // the most expensive day's rate, then spend only actual sector rental rates.
 pool=Math.min(pool,Math.floor(Math.max(0,s.cash)*1e6/Math.max(...stakeholders.map(x=>x.rental))));
 const coverage=allocate(pool,capacities);
 const rows=stakeholders.map((x,i)=>{
   const fixed=r.fixed[i],used=sectors[i].bom.map((n,k)=>r.shipped[i]*n+fixed[k]);
   const variance=sum(used.map((n,k)=>n*(r.unit[k]-[1200,800][k])))/1e6;
   const repairVariance=sum(fixed.map((n,k)=>n*(r.unit[k]-[1200,800][k])))/1e6;
   const buyerDelta=variance*pass,oemDelta=(variance-repairVariance)*(1-pass),dealerDelta=repairVariance*(1-pass);
   const unserved=needs[i]-coverage[i];
   return {exposure:needs[i],covered:coverage[i],unserved,work:unserved*x.perDay,loss:unserved*x.dayValue/1e6,rentalCost:coverage[i]*x.rental/1e6,
     buyerDelta,oemDelta,dealerDelta,oemDeferred:r.missed[i]*.009,dealerDeferred:sum(r.backlog[i])*x.margin/1e6};
 });
 return {rows,season:quarter,rentalCost:sum(rows.map(x=>x.rentalCost)),covered:sum(coverage)};
}
function advance(s,quiet=false){
 if(s.q>=s.end)return false;upgrade(s);const r=forecast(s,quiet);
 r.impact=downstream(s,r);
 s.recovery=recoveryForecast(s,r.impact);
 s.consequences=consequenceForecast(s,s.recovery);
 // Physical allocation stays intact. Only sponsored rental is a new actual
 // network cash outflow; customer premiums and deferred margins are displayed
 // as incidence, never added to the original operating ledger.
 r.operations-=r.impact.rentalCost;
 s.impact.history.push({q:s.q,rows:r.impact.rows});
 r.impact.rows.forEach((row,i)=>Object.keys(row).forEach(k=>s.impact.totals[i][k]+=row[k]));
 s.stock=r.inventory;s.repair=r.backlog;s.cash+=r.operations;s.last=r;
 s.totals.shipped+=sum(r.shipped);s.totals.missed+=sum(r.missed);s.totals.repaired+=sum(r.fixed.flat());
 s.totals.downtime+=sum(r.backlog.flat());s.totals.partsSpend+=r.partsSpend;s.totals.operations+=r.operations;
 r.receipts.forEach((v,k)=>{s.totals.received[k]+=sum(v);s.totals.spentBy[k]+=sum(v)*r.unit[k]/1e6});r.missed.forEach((v,i)=>{s.totals.missedBy[i]+=v;s.totals.downBy[i]+=sum(r.backlog[i])});
 s.history.push({q:s.q,shipped:sum(r.shipped),missed:sum(r.missed),downtime:sum(r.backlog.flat()),cash:s.cash});s.q++;return true;
}
function compare(path,quiet=false){
 const s=fresh(path);while(s.q<s.end)advance(s,quiet);return {...s.totals,avgUnit:s.totals.spentBy.map((v,k)=>1e6*v/Math.max(1,s.totals.received[k])),cash:s.cash-12,investment:s.investment,impact:s.impact.totals,recovery:recoverySummary(s.recovery),consequences:consequenceSummary(s.consequences)};
}
out.HydraulicCase={policies,sectors,stakeholders,upgrade,downstream,recoveryRules,recoveryForecast,recoverySummary,milestoneSlip,consequenceRules,consequenceForecast,consequenceSummary,rentalLimit,rentalDays,products,events,sourceLabels,fresh,quote,invest,set,forecast,advance,compare};
})(typeof window!=='undefined'?window:globalThis);
