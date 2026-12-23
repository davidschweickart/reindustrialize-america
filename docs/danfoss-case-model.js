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
   totals:{shipped:0,missed:0,repaired:0,downtime:0,partsSpend:0,operations:0,received:[0,0],spentBy:[0,0],missedBy:[0,0,0],downBy:[0,0,0]},history:[],last:null};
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
function advance(s,quiet=false){
 if(s.q>=s.end)return false;const r=forecast(s,quiet);
 s.stock=r.inventory;s.repair=r.backlog;s.cash+=r.operations;s.last=r;
 s.totals.shipped+=sum(r.shipped);s.totals.missed+=sum(r.missed);s.totals.repaired+=sum(r.fixed.flat());
 s.totals.downtime+=sum(r.backlog.flat());s.totals.partsSpend+=r.partsSpend;s.totals.operations+=r.operations;
 r.receipts.forEach((v,k)=>{s.totals.received[k]+=sum(v);s.totals.spentBy[k]+=sum(v)*r.unit[k]/1e6});r.missed.forEach((v,i)=>{s.totals.missedBy[i]+=v;s.totals.downBy[i]+=sum(r.backlog[i])});
 s.history.push({q:s.q,shipped:sum(r.shipped),missed:sum(r.missed),downtime:sum(r.backlog.flat()),cash:s.cash});s.q++;return true;
}
function compare(path,quiet=false){
 const s=fresh(path);while(s.q<s.end)advance(s,quiet);return {...s.totals,avgUnit:s.totals.spentBy.map((v,k)=>1e6*v/Math.max(1,s.totals.received[k])),cash:s.cash-12,investment:s.investment};
}
out.HydraulicCase={policies,sectors,products,events,sourceLabels,fresh,quote,invest,set,forecast,advance,compare};
})(typeof window!=='undefined'?window:globalThis);
