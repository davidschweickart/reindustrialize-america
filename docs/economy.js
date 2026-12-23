/* Reindustrialize America • Three economies
   Benchmarks are calendar 2024 observations. Cost, demand, delivery, policy
   and investment coefficients below are explicit simulation assumptions.
   Flows are annual rates, investment is in billions of constant scenario USD. */
(function(out){
'use strict';
const regions=[
 {name:'United States',label:'U.S.',code:'us',mva:2895.56,steel:79.5,power:4634.8,cells:220,auto:10.562,robots:307,installs:34164,
  price:80,cellDemand:76,steelDemand:99,carDemand:16,ev:.13,gen:1.3,robotGrowth:.018,
  goal:'Rebuild domestic supply',intro:'Use relatively cheap power and a highly automated workforce to replace imports.',first:'Select Batteries or Vehicles to invest. As lines expand, watch for grid constraints.',
  costs:[1.04,1.12,1],mix:'Gas',mixPct:43.3},
 {name:'China',label:'China',code:'cn',mva:4652.75,steel:1005.1,power:10086.9,cells:2800,auto:31.282,robots:166,installs:295045,
  price:80,cellDemand:255,steelDemand:929,carDemand:26.2,ev:.42,gen:3.15,robotGrowth:.061,
  goal:'Keep factories busy',intro:'Turn enormous steel and battery capacity into export sales as rivals localize supply.',first:'Cell capacity exceeds orders. Select Vehicles to compete abroad or Automation to cut costs.',
  costs:[.84,.75,.86],mix:'Coal',mixPct:57.8},
 {name:'Europe',label:'EU-27',code:'eu',mva:2827.76,steel:129.5,power:2794.6,cells:170,auto:13.403,robots:231,installs:67819,
  price:160,cellDemand:59,steelDemand:144,carDemand:12.6,ev:.22,gen:1.25,robotGrowth:.025,
  goal:'Protect the industrial base',intro:'Use a deep vehicle supply chain to overcome costly power and dependence on imported cells.',first:'Power costs twice the U.S. starting rate. Select Power to secure contracts or Batteries to expand.',
  costs:[.98,1.04,.95],mix:'Nuclear',mixPct:23.2}
];
const sectors=['Steel','Power','Batteries','Automation','Vehicles'];
const plans=[
 ['New steel mills', [8,42,11],[16,27,19],[9,7,10],'Mt of steel per year','Build electric furnaces and rolling lines. New capacity needs electricity and buyers.'],
 ['Modernize mills',[6,6,6],[8,14,9],[4,4,4],'% lower steel conversion cost','Recover waste heat and reduce scrap. Cheaper steel wins more orders abroad.'],
 ['Expand the grid',[65,135,55],[22,32,21],[10,8,10],'TWh of annual generation','Add generation and transmission. Some new power is reserved for industrial loads.'],
 ['Power contracts',[9,9,12],[14,22,15],[5,5,5],'% lower electricity price','Fund dedicated generation and secure long-term contracts. This lowers industrial power costs.'],
 ['Build cell plants',[95,340,85],[12,20,12],[7,6,8],'GWh of cell capacity','Supply vehicle and storage manufacturers. Idle lines reduce utilization and funding.'],
 ['Improve cell yields',[8,8,8],[8,13,9],[4,4,4],'% lower cell conversion cost','Reduce rejects and recover material. Lower bids attract orders even without a new plant.'],
 ['Install robots',[24,20,24],[10,16,10],[5,4,5],'robots per 10,000 workers','Improve throughput and reduce labor per unit across mills, cells and assembly.'],
 ['Train technicians',[4,4,4],[8,13,8],[4,4,4],'% more available machine time','Train operators and maintenance crews. More uptime raises usable capacity in all three goods sectors.'],
 ['Expand assembly',[1.35,2.7,1.55],[17,23,19],[8,6,8],'million vehicles per year','Build assembly lines. Orders still require steel, grid connections and battery packs.'],
 ['Retool factories',[5,5,5],[9,15,10],[5,4,5],'% lower assembly cost','Standardize components and improve tooling to win a larger share of the market.']
];
const news=[
 {title:'Stable markets',desc:'Buyers are placing regular orders. This is a good time to start long projects.'},
 {title:'Gas prices spike',desc:'Industrial electricity costs rise 18% in the U.S., 6% in China and 32% in the EU this year.',fuel:[1.18,1.06,1.32]},
 {title:'Construction rebound',desc:'Infrastructure work lifts demand for non-automotive steel by 9% for a year.',steel:1.09},
 {title:'Shipping bottleneck',desc:'Export routes lose 36% of their throughput. Freight rates climb for all traded goods.',ship:.64},
 {title:'Grid storage boom',desc:'Orders for stationary batteries rise 45% for the year.',cells:1.45},
 {title:'Tight auto credit',desc:'Vehicle orders fall 12% in all markets for one year.',auto:.88},
 {title:'Factory investment boom',desc:'Vehicle orders rise 8% and non-automotive steel demand grows 6% for a year.',auto:1.08,steel:1.06},
 {title:'Peak power shortage',desc:'A heat wave cuts available industrial electricity by 12% this year.',power:.88},
 {title:'Mineral price shock',desc:'Battery conversion and material costs rise 21% for one year.',mineral:1.21},
 {title:'Open shipping lanes',desc:'Freight costs ease and export routes gain 15% more throughput for a year.',ship:1.15}
];
const clamp=(v,l,h)=>Math.min(h,Math.max(v,l)),sum=a=>a.reduce((x,y)=>x+y,0);
const tariffs=[0,10,25], policies=['Open trade','Balanced','Protection'];
const goods=['Steel','Cells','Vehicles'],units=['Mt','GWh','M'];
const clone=s=>JSON.parse(JSON.stringify(s));
function scenario(player,seed=1){
 const list=[1,2,3,4,5,6,7,8,9];
 let z=seed>>>0;
 const rnd=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);
 for(let k=8;k>0;k--){const j=Math.floor(rnd()*(k+1));[list[j],list[k]]=[list[k],list[j]];}
 const s={version:3,player,q:0,seed,calendar:[0,...list],logs:[],history:[],end:40,states:regions.map((r,i)=>({
  cash:Math.round(r.mva*.012),policy:1,priority:0,lv:Array(10).fill(0),projects:[],spent:0
 }))};
 migrate(s);
 const raw=clear(s);s.base=raw.map(a=>({production:a.production.slice(),trade:a.net,home:a.home}));
 s.history.push(point(s));return s;
}
function quote(s,i,k){
 const r=s.states[i],p=plans[k],lv=r.lv[k];
 const cost=Math.round(p[2][i]*(1+lv*.1)),duration=p[3][i];
 let blocked='';
 if(lv>=4)blocked='All four phases complete';
 else if(r.projects.some(x=>x.k===k))blocked='Already in progress';
 else if(r.projects.length>=2)blocked='Both project crews are busy';
 else if(cost>r.cash+.000001)blocked='Insufficient funds';
 return {name:p[0],gain:p[1][i],unit:p[4],cost,duration,k,blocked,desc:p[5]};
}
function build(s,i,k){
 if(s.q>=s.end||!plans[k])return false;
 const p=quote(s,i,k);if(p.blocked)return false;
 const a=s.states[i];a.cash-=p.cost;a.spent+=p.cost;
 a.projects.push({k,start:s.q,due:s.q+p.duration,cost:p.cost});return true;
}
function cancel(s,i,k){
 const a=s.states[i],index=a.projects.findIndex(p=>p.k===k);
 if(index<0||s.q>=s.end)return false;
 const p=a.projects[index],refund=p.cost*(p.due-s.q)/(p.due-p.start);
 a.cash+=refund;a.spent-=refund;a.projects.splice(index,1);return true;
}
function shock(s){return news[s.calendar[Math.floor(Math.min(s.q,s.end-1)/4)%10]]}
function supply(s,i){
 const n=regions[i],a=s.states[i],l=a.lv,t=s.q/4,e=shock(s);
 const effect=k=>plans[k][1][i]*l[k],improve=k=>Math.pow(1-plans[k][1][i]/100,l[k]);
 const density=n.robots*Math.pow(1+n.robotGrowth,t)+effect(6);
 const robotFactor=1+.00063*(density-n.robots);
 const product=robotFactor*(1+effect(7)/100);
 const gen=n.power*Math.pow(1+n.gen/100,t)+effect(2);
 const price=n.price*improve(3)*(e.fuel?.[i]||1);
 // National generation is not available wholesale. Sector allocation is
 // normalized to estimated starting loads. Incremental capacity serves new lines.
 const load0=n.steel*.55+n.cells*.036*[.71,.40,.76][i]+n.auto*2.1;
 const available=(load0*(1.105+.55*(gen-effect(2)-n.power)/n.power)+effect(2)*.365)*(e.power||1);
 const rating=[(n.steel/[.96,.88,.93][i]+effect(0))*product,(n.cells+effect(4))*Math.min(.95,.80*product),(n.auto/[.98,.89,.95][i]+effect(8))*product];
 const desired=[rating[0]*.9,rating[1]*[.96,.58,.99][i],rating[2]*.93];
 const intensity=[.55,.036,2.1].map(x=>x*(1-l[7]*.021));
 const need=desired.map((x,k)=>x*intensity[k]);
 const weights=need.map((v,k)=>a.priority===k+1?v*1.8:v);
 const load=sum(need);
 const energy=need.map((v,k)=>Math.min(v,available*weights[k]/sum(weights)));
 const extra=Math.max(0,available-sum(energy)),deficit=load-sum(energy);
 if(deficit>.00001)need.forEach((v,k)=>energy[k]+=extra*(v-energy[k])/deficit);
 const spare=Math.max(0,available-load);
 const capacity=rating.map((v,k)=>Math.min(v,(energy[k]+spare*need[k]/load)/intensity[k]));
 const unit=[.68,.095,28]; // billion USD per Mt, GWh and million vehicles
 const energyShare=[.15,.1,.055];
 const cost=unit.map((x,k)=>x*(n.costs[k]*improve([1,5,9][k])*(1-energyShare[k])/(1+.52*(product-1))+energyShare[k]*price/80)*(k===1?(e.mineral||1):1));
 const ev=Math.min(.88,n.ev+[.024,.038,.032][i]*t);
 const tariff=tariffs[a.policy]/100;
 const demand=(n.carDemand*(1+.019*t))*(e.auto||1)*(1-.14*tariff);
 return {id:i,density,price,gen,capacity,rating,energy,load,available,intensity,ev,tariff,cost,demand,product,
   homeSteel:Math.max(1,n.steelDemand-n.auto*1.04)*(1+[.014,-.006,.009][i]*t)*(e.steel||1),
   storage:n.cellDemand*Math.pow(1.086,t)*(e.cells||1),cellName:n.cells+effect(4)};
}
// Four trading areas. Producers reserve a home-market share. Remaining buyers
// split orders by delivered cost. Successive rounds redistribute unfilled bids.
// Relative sourcing weights model existing trade ties, product qualification
// and market access. Rows are origin, columns buyer. These are scenario
// weights, not reported import shares. Market four pools external suppliers.
const ties=[
 [[1,.7,1,1],[.018,1,.18,1.5],[1.2,.8,1,1],[4,1,1.7,.28]],
 [[1,.7,.8,.95],[.7,1,1,1],[1,1,1,1],[1.5,1,1,.4]],
 [[1,1,1,1],[.03,1,.55,1.5],[1.9,1.5,1,1.45],[5,.8,1,.36]]
];
function market(k,agents,cap,demand,prices,e){
 const grid=cap.map(()=>[0,0,0,0]);
 const supply=cap.slice(),want=demand.slice(),ship=e.ship||1;
 const reserves=[[.69,.97,.765,.80],[.62,.94,.60,.37],[.41,.75,.67,.64]][k];
 const send=(i,j,x)=>{grid[i][j]+=x;supply[i]-=x;want[j]-=x};
 for(let i=0;i<4;i++)send(i,i,Math.min(supply[i],want[i]*Math.min(.995,reserves[i]+(agents[i]?.tariff||0)*.46)));
 const exports=cap.map((v,i)=>v*(i===3?.96:[.27,.48,.35][k])*ship);
 const delivered=cap.map((v,i)=>cap.map((b,j)=>{
   const duty=agents[j]?.tariff||0,origin=agents[i]?.tariff||0;
   const retaliation=origin>=.25&&j!==3?.11:0;
   return prices[i]*(i===j?1:1+[.14,.09,.12][k]/ship+duty+retaliation);
 }));
 for(let loop=0;loop<12;loop++){
  const bids=cap.map(()=>[0,0,0,0]);
  for(let j=0;j<4;j++){
   if(want[j]<.000001)continue;
   const w=supply.map((v,i)=>v<.000001||i!==j&&exports[i]<.000001?0:
    Math.pow(Math.min(v,i===j?v:exports[i]),.44)*Math.pow(delivered[i][j],-5)*(i===j?2.2:1)*ties[k][i][j]);
   if(sum(w))w.forEach((v,i)=>{bids[i][j]=v*want[j]/sum(w)});
  }
  let fill=0;
  bids.forEach((row,i)=>{
   const ext=sum(row)-row[i],lim=ext>0?Math.min(1,Math.max(0,exports[i])/ext):1;
   const vol=ext*lim+row[i],factor=vol>0?Math.min(1,Math.max(0,supply[i])/vol):0;
   row.forEach((v,j)=>{const x=v*factor*(i===j?1:lim);send(i,j,x);fill+=x;if(i!==j)exports[i]-=x;});
  });
  if(fill<1e-6)break;
 }
 return {grid,delivered,demand,prices};
}
function clear(s){
 const e=shock(s),a=regions.map((_,i)=>supply(s,i)),t=s.q/4;
 const caps=k=>a.map(p=>p.capacity[k]),prices=k=>a.map(p=>p.cost[k]);
 // Vehicle bids incorporate expected imported input costs, then actual
 // upstream shortages constrain EV and conventional production separately.
 const carCost=a.map((p,i)=>p.cost[2]+1.04*p.cost[0]+p.ev*54*p.cost[1]+p.tariff*(i===1?.25:2.5));
 const car=market(2,a,caps(2).concat(40*(1+.013*t)),a.map(p=>p.demand).concat(39*(1+.022*t)*(e.auto||1)),carCost.concat(29),e);
 const planned=a.map((p,i)=>sum(car.grid[i]));
 const steel=market(0,a,caps(0).concat(760),a.map((p,i)=>p.homeSteel+1.04*planned[i]).concat(815*(e.steel||1)),prices(0).concat(.73),e);
 const cell=market(1,a,caps(1).concat(175+13*t),a.map((p,i)=>p.storage+planned[i]*p.ev*54).concat((375+37*t)*(e.cells||1)),prices(1).concat(.092),e);
 const markets=[steel,cell,car];
 const received=(m,i)=>sum(m.grid.map(r=>r[i]));
 a.forEach((p,i)=>{
  const steelRate=Math.min(1,received(steel,i)/steel.demand[i]), cellRate=Math.min(1,received(cell,i)/cell.demand[i]);
  p.lost=planned[i]*(1-steelRate*(1-p.ev+p.ev*cellRate));
  car.grid[i]=car.grid[i].map(x=>x*steelRate*(1-p.ev+p.ev*cellRate));
 });
 a.forEach((p,i)=>{
   p.production=markets.map(m=>sum(m.grid[i]));
   p.imports=markets.map(m=>received(m,i)-m.grid[i][i]);
   p.exports=markets.map((m,k)=>p.production[k]-m.grid[i][i]);
   p.local=markets.map(m=>m.grid[i][i]/m.demand[i]*100);
   p.coverage=markets.map(m=>received(m,i)/m.demand[i]*100);
   p.home=.34*p.local[0]+.25*p.local[1]+.41*p.local[2];
   p.exportValue=sum(markets.map((m,k)=>p.exports[k]*m.prices[i]));
   p.importValue=sum(markets.map(m=>sum(m.grid.map((row,j)=>i===j?0:row[i]*m.prices[j]))));
   p.net=p.exportValue-p.importValue;
   p.util=p.production.map((v,k)=>100*v/(k===1?p.cellName:p.rating[k]));
   p.base=s.base?.[i]?.production||p.production;
   p.index=100*sum(p.production.map((v,k)=>v/p.base[k]*[.28,.22,.50][k]));
   p.grid=100*sum(p.production.map((v,k)=>v*p.intensity[k]))/p.available;
   p.income=regions[i].mva*.008/4*clamp(p.index/100,.65,1.55)*(.87+.13*sum(p.util)/240);
 });
 Object.defineProperty(a,'markets',{value:markets});return a;
}
function point(s){
 return clear(s).map(v=>({index:v.index,home:v.home,net:v.net,prod:v.production,price:v.price,util:v.util,exp:v.exportValue}));
}
function ai(s,i,m){
 const a=s.states[i],p=m[i];
 if(s.q%4===0)a.policy=p.home<68?2:p.net>15?0:1;
 if(a.projects.length>=2)return;
 const want=[(90-p.local[0])*.6,8,(p.load/p.available-.94)*280,Math.max(0,p.price-76)*.37,
 (92-p.local[1])*.68,14,16,12,Math.max(0,p.util[2]-78)*1.8,16];
 const scores=want.map((v,k)=>({k,v:v+5*Math.sin((s.q+2*i+1)*(k+1))-7*a.lv[k]+(i===1&&[5,9].includes(k)?6:0)})).sort((x,y)=>y.v-x.v);
 const chosen=scores.find(({k,v})=>v>2&&!quote(s,i,k).blocked);
 if(chosen)build(s,i,chosen.k);
}
function advance(s){
 if(s.q>=s.end)return false;
 migrate(s);
 const m=clear(s),motor=motorMarket(s);const messages=[];
 s.states.forEach((a,i)=>{
  if(i!==s.player)ai(s,i,m);
  a.cash+=m[i].income;
  if(i!==s.player&&s.q===0) farmChoose(s,i,i===1?2:1);
  const result=farmTurn(s,i,motor);
  const rural=foodTurn(s,i,result);
  if(i===s.player&&rural.price>105)messages.push({i,text:"Rural food-price pressure: "+rural.price.toFixed(1)});
  if(result.missed>0&&i===s.player)messages.push({i,text:result.missed+" farm machines delayed; "+result.backlog+" awaiting parts"});
 });
 if(motor){s.motorMarket.last={q:s.q,hubs:motor.hubs,lots:motor.lots,spot:motor.spot,spotCapacity:motor.spotCapacity};s.motorMarket.history.push({q:s.q,ordered:sum(motor.hubs.map(h=>h.demand)),allocated:sum(motor.hubs.map(h=>h.allocated)),spot:sum(motor.spot)});}
 s.q++;
 s.states.forEach((a,i)=>{
   if(i!==s.player&&s.motorMarket.enabled)a.farm.bid=Number(a.farm.last.missed>150&&a.farm.cash>10);
   if(a.corp?.due===s.q)messages.push({i,text:"Supplier review effective: "+corpChoices[a.corp.decision].name});
   if(a.farm.pending?.due<=s.q){const k=a.farm.pending.k;a.farm.qualified[k]=true;a.farm.strategy=k;a.farm.pending=null;messages.push({i,text:farmPlans[k]+" online"});}
   a.projects=a.projects.filter(p=>{
    if(p.due>s.q)return true;
    a.lv[p.k]++;messages.push({i,text:plans[p.k][0]+' online'});return false;
   });
 });
 if(s.q%4===0&&s.q<s.end)messages.push({i:-1,text:shock(s).title});
 s.history.push(point(s));s.logs.push(...messages.map(x=>({...x,q:s.q})));return true;
}
function goals(s,i=s.player){
 const h=s.history.slice(-4),r=s.history[0][i],avg=f=>sum(h.map(p=>f(p[i])))/h.length;
 const goals=[
 [['Production index',avg(x=>x.index),130,''],['Home supply',avg(x=>x.home),75,'%'],['Vehicle output',avg(x=>x.prod[2]),12.3,'M']],
 [['Production index',avg(x=>x.index),119,''],['Cell utilization',avg(x=>x.util[1]),53,'%'],['Export sales',avg(x=>x.exp),r.exp*1.04,'B']],
 [['Production index',avg(x=>x.index),122,''],["Home supply",avg(x=>x.home),81,'%'],['Industrial power',avg(x=>x.price),128,'/MWh',true]]
 ][i];return goals;
}

// Farm supply chain: a fictional representative OEM in each economy.
// Units are motors and machines per QUARTER; corporate ledger in millions
// of constant scenario USD. Not national tractor census or real supplier data.
const farms=[
 {name:'Prairie Equipment',orders:1000,spares:300,price:1.10,qualification:2.8,tooling:9.0,dualTime:3,domTime:6,domShare:.76,domCost:1.22,otherCost:1.18,
  context:'Relatively cheap energy helps domestic machining; supplier rebuilding and qualification take time.'},
 {name:'Harvest Works',orders:1450,spares:410,price:.90,qualification:2.7,tooling:8.5,dualTime:2,domTime:4,domShare:.80,domCost:1.03,otherCost:1.20,
  context:'Large manufacturing base and steel availability shorten modeled tooling lead time.'},
 {name:'Continental Ag Systems',orders:1050,spares:330,price:1.20,qualification:2.4,tooling:11.0,dualTime:2,domTime:5,domShare:.72,domCost:1.32,otherCost:1.14,
  context:'Deep engineering networks favor qualification; expensive power raises domestic conversion costs.'}
];
const farmPlans=['Single source','Dual source','Domestic tooling'];
const farmAllocate=['Balanced','New machines first','Repair parts first'];
function farmStart(i,q){
 const f=farms[i],base=f.orders+f.spares;
 return {started:q,strategy:0,qualified:[true,false,false],pending:null,allocation:0,inventory:Math.floor(base*.32),backlog:0,cash:25,invested:0,earnings:0,expedite:false,
  totals:{shipped:0,missed:0,repaired:0,downtime:0},last:null,history:[]};
}
function migrate(s){
 if(!s.motorMarket)s.motorMarket={enabled:true,started:s.q,last:null,history:[]};
 s.states.forEach((a,i)=>{if(!a.farm)a.farm=farmStart(i,s.q);if(a.farm.bid===undefined)a.farm.bid=0;if(!a.food)a.food=foodStart(i,s.q);if(!a.corp)a.corp=corpStart(s.q);});
 return s;
}
function farmQuote(s,i,k){
 const n=farms[i],a=s.states[i],f=a.farm||farmStart(i,s.q);
 const cost=f.qualified[k]?0:[0,n.qualification,n.tooling][k];
 const duration=f.qualified[k]?0:[0,n.dualTime,Math.max(3,n.domTime-Math.min(2,a.lv[7]))][k];
 let blocked='';
 if(!farmPlans[k]||s.q>=s.end)blocked='Campaign ended';
 else if(f.pending)blocked='Qualification already underway';
 else if(f.strategy===k)blocked='Active';
 else if(s.q+duration>=s.end)blocked='Not enough campaign time';
 else if(f.cash<cost)blocked='Insufficient OEM cash';
 return {cost,duration,blocked};
}
function farmChoose(s,i,k){
 migrate(s);const f=s.states[i].farm,p=farmQuote(s,i,k);
 if(p.blocked)return false;
 f.cash-=p.cost;f.invested+=p.cost;
 if(p.duration)f.pending={k,due:s.q+p.duration};
 else f.strategy=k;
 return true;
}
function farmRequest(s,i){
 const a=s.states[i],n=farms[i],f=a.farm||farmStart(i,s.q),e=shock(s);
 const q=Math.min(s.q,s.end-1);
 // Deterministic, fictional primary supplier failure: 4 quarters in 2026–27.
 // Other shocks also affect imported primary and second sources.
 const ownership=corpExposure(s,i),disrupted=!s.farmStressDisabled&&q>=6&&q<10,primaryRate=Math.min(disrupted?.25:1,ownership.stress?.55:1)*Math.min(1,e.ship||1);
 const sharedOutage=disrupted||ownership.stress,secondaryRate=sharedOutage?ownership.secondaryRate:1;
 const orders=Math.round(n.orders*(1+.012*q/4)*(e.steel===1.09?1.05:1)),fresh=n.spares;
 const base=orders+fresh,service=fresh+f.backlog;
 const secondShare=f.strategy===1?.52:0,domShare=f.strategy===2?n.domShare:0;
 const primaryShare=1-secondShare-domShare,buffer=[.32,.50,.65][f.strategy];
 const desired=Math.max(0,orders+service+Math.round(base*buffer)-f.inventory);
 const capacity=Math.round(base*1.22);
 const caps=[Math.floor(capacity*primaryShare*primaryRate),Math.floor(capacity*secondShare*(e.ship===.64?.88:1)*secondaryRate),Math.floor(capacity*domShare*(e.power||1)*(1+.015*a.lv[7]))];
 const fill=Math.min(desired,caps.reduce((a,b)=>a+b,0));
 // Buy in proportion to available contracted capacity, then use a bounded
 // emergency air-freight spot lot only against an actual current shortage.
 let remaining=fill;
 const lots=caps.map((v,j)=>{const num=Math.min(v,remaining,Math.floor(fill*v/(caps.reduce((a,b)=>a+b,0)||1)));remaining-=num;return num;});
 for(let j=0;j<3&&remaining>0;j++){const x=Math.min(remaining,caps[j]-lots[j]);lots[j]+=x;remaining-=x;}
 return {q,ownership,disrupted,primaryRate,orders,fresh,base,service,buffer,lots,opening:f.inventory};
}
function farmForecast(s,i,market=motorMarket(s)){
 const a=s.states[i],n=farms[i],f=a.farm||farmStart(i,s.q),e=shock(s);
 const plan=market?.plans[i]||farmRequest(s,i),{q,ownership,disrupted,primaryRate,orders,fresh,base,service,buffer}=plan;
 const lots=market?.lots[i]||plan.lots;
 const normal=lots.reduce((a,b)=>a+b,0),short=Math.max(0,orders+service-f.inventory-normal);
 const expedited=market?market.spot[i]:f.expedite?Math.min(short,Math.floor(base*.30)):0;
 const available=f.inventory+normal+expedited;
 let shipped,repaired;
 if(f.allocation===1){shipped=Math.min(orders,available);repaired=Math.min(service,available-shipped);}
 else if(f.allocation===2){repaired=Math.min(service,available);shipped=Math.min(orders,available-repaired);}
 else {shipped=Math.min(orders,Math.floor(available*orders/(orders+service)));repaired=Math.min(service,available-shipped);shipped=Math.min(orders,available-repaired);}
 const inventory=available-shipped-repaired,backlog=service-repaired,missed=orders-shipped;
 // Contributions exclude motor purchases; not total revenue or national GDP.
 const duty=tariffs[a.policy]/100,prices=[n.price*(1+duty)*ownership.discount,n.price*n.otherCost*(1+duty*.55)*ownership.discount,n.price*n.domCost*(e.fuel?.[i]||1)];
 if(market){for(let j=0;j<2;j++)prices[j]*=market.hubs[motorRoutes[i][j]].price*(f.bid===1?1.25:1);}
 const material=(lots.reduce((z,v,j)=>z+v*prices[j],0)+expedited*n.price*2.6)/1000;
 const overhead=[0,.18,.29][f.strategy];
 // Prevent an idle, fully insured line from being free: supplier reservation,
 // training, maintenance, inventory carrying costs and lost repair obligations.
 const profit=(shipped*9+repaired*2.3-backlog*.4)/1000-material-overhead-inventory*.00008;
 return {q,marketGap:Math.max(0,sum(plan.lots)-normal),marketBid:f.bid||0,disrupted:disrupted||ownership.stress,baseDisruption:disrupted,corporateStress:ownership.stress,ownership,primaryRate,orders,fresh,service,opening:f.inventory,normal,lots,expedited,available,shipped,repaired,inventory,backlog,missed,profit,material,short,coverage:shipped/orders,buffer,prices};
}
function farmExpedite(s,i){
 migrate(s);const f=s.states[i].farm,n=farms[i];
 if(s.q>=s.end||f.expedite||f.cash<((n.orders+n.spares)*.30*n.price*2.6/1000))return false;
 if(farmForecast(s,i).short<=0)return false;
 f.expedite=true;return true;
}
function farmTurn(s,i,market=motorMarket(s)){
 const f=s.states[i].farm,r=farmForecast(s,i,market);
 f.inventory=r.inventory;f.backlog=r.backlog;f.cash+=r.profit;f.earnings+=r.profit;f.expedite=false;
 f.totals.shipped+=r.shipped;f.totals.missed+=r.missed;f.totals.repaired+=r.repaired;f.totals.downtime+=r.backlog;
 f.last=r;f.history.push({q:r.q,shipped:r.shipped,missed:r.missed,backlog:r.backlog,cash:f.cash,profit:r.profit});
 return r;
}
function farmReplay(i,k,stress=true){
 const s={player:i,q:0,end:40,calendar:Array(10).fill(0),farmStressDisabled:!stress,motorMarket:{enabled:false},states:regions.map(()=>({policy:1,lv:Array(10).fill(0)}))};
 migrate(s);farmChoose(s,i,k);
 const f=s.states[i].farm;
 // Run the same 12 quarters, with identical starting cash and stock.
 // Quiet comparison disables only the fictional outage.
 for(let t=0;t<12;t++){
  s.q=t;
  if(f.pending?.due<=s.q){f.qualified[k]=true;f.strategy=k;f.pending=null;}
  foodTurn(s,i,farmTurn(s,i));
 }
 const food=s.states[i].food;
 return {cash:f.cash,net:f.cash-25,missed:f.totals.missed,downtime:f.totals.downtime,shipped:f.totals.shipped,foodOutput:food.totalOutput/food.history.length,peakFoodPrice:food.peakPrice,confidence:food.confidence};
}


// Rural supply stress test. All flows are normalized food-market points (100
// points = a normal quarter for this representative network); no national
// output/CPI estimate. Crop season weights and effects are designed scenarios.
const rural=[
 {fleet:6000,season:[.65,1.1,1.45,.8],importCost:.13,stockCost:.10,startReserve:8},
 {fleet:9000,season:[.8,1.25,1.18,.77],importCost:.17,stockCost:.12,startReserve:10},
 {fleet:6500,season:[.7,1.13,1.35,.82],importCost:.15,stockCost:.11,startReserve:9}
];
function foodStart(i,q){
 return {started:q,reserve:rural[i].startReserve,price:100,confidence:75,replacementGap:0,spent:0,action:null,last:null,history:[],totalOutput:0,peakPrice:100,unserved:0};
}
function foodForecast(s,i,fr=farmForecast(s,i)){
 const a=s.states[i],n=rural[i],f=a.food||foodStart(i,s.q),e=shock(s);
 // Deferred replacement is a risk indicator: most missed orders are
 // substitutable or deferred; track only a fraction and allow it to decay.
 const replacementGap=f.replacementGap*.72+fr.missed*.22;
 const exposure=(fr.backlog*.82+replacementGap*.35)/n.fleet;
 const cropLoss=100*clamp(exposure*n.season[fr.q%4],0,.40),output=100-cropLoss;
 const shortage=Math.max(0,100-output);
 const action=f.action||{},release=action.kind==='release'?Math.min(f.reserve,shortage,action.qty):0;
 const imports=action.kind==='import'?Math.min(shortage,action.qty):0;
 const stock=action.kind==='stock'?action.qty:action.kind==='import'?Math.max(0,action.qty-imports):0;
 const reserve=clamp(f.reserve-release+stock,0,30);
 const unmet=Math.max(0,shortage-release-imports);
 // Damped pass-through; farm-gate output is NOT one-for-one retail CPI.
 const price=100+Math.max(0,f.price-100)*.52+unmet*.68+(imports>0?imports*.09*(1/(e.ship||1)):0);
 const confidence=clamp(f.confidence+1.25-((price-100)*.42+cropLoss*.09),0,100);
 return {q:fr.q,replacementGap,cropLoss,output,shortage,release,imports,stock,reserve,unmet,price,confidence,down:fr.backlog,missed:fr.missed,season:n.season[fr.q%4]};
}
function foodQuote(s,i,kind){
 const a=s.states[i],n=rural[i],f=a.food||foodStart(i,s.q),p=foodForecast(s,i),e=shock(s);
 let qty=0,cost=0,blocked='';
 if(kind==='release')qty=Math.min(5,f.reserve,p.shortage);
 if(kind==='import'){qty=Math.min(6*Math.min(1,e.ship||1),p.shortage);cost=qty*n.importCost*(1+tariffs[a.policy]/100)/(e.ship||1);}
 if(kind==='stock'){qty=Math.min(6,30-f.reserve);cost=qty*n.stockCost*(1+tariffs[a.policy]/100)/(e.ship||1);}
 if(s.q>=s.end)blocked='Campaign ended';
 else if(f.action)blocked='One response already committed this quarter';
 else if(qty<.01)blocked=kind==='stock'?'Reserve full':'No shortage or available reserve';
 else if(cost>a.cash)blocked='Insufficient national funds';
 return {kind,qty,cost,blocked};
}
function foodChoose(s,i,kind){
 migrate(s);const a=s.states[i],f=a.food,p=foodQuote(s,i,kind);
 if(p.blocked||!['release','import','stock'].includes(kind))return false;
 a.cash-=p.cost;f.spent+=p.cost;f.action={kind,qty:p.qty,cost:p.cost};
 return true;
}
function foodTurn(s,i,fr){
 const f=s.states[i].food,r=foodForecast(s,i,fr);
 f.reserve=r.reserve;f.replacementGap=r.replacementGap;f.price=r.price;f.confidence=r.confidence;f.totalOutput+=r.output;f.peakPrice=Math.max(f.peakPrice,r.price);f.unserved+=r.unmet;f.last=r;f.action=null;
 f.history.push({q:r.q,output:r.output,price:r.price,confidence:r.confidence,reserve:r.reserve,unmet:r.unmet});
 return r;
}


// Fictional corporate case; "two factories" is not the same as two owners.
// This opt-in event does not alter existing strategies, baseline wins or old
// snapshots. Same disruption timing for all three review decisions.
const corpChoices=[
 {name:'Block acquisition',cost:.10,discount:1,secondaryRate:1,owner:'Independent parent companies',desc:'Fund an antitrust review. Keep independently owned capacity and separate engineering support.'},
 {name:'Approve acquisition',cost:0,discount:.91,secondaryRate:.42,owner:'One common parent company',desc:'Accept purchasing efficiencies. The new parent consolidates common tooling, quality systems and planning; a failure can interrupt both plants.'},
 {name:'Approve with safeguards',cost:.18,discount:.965,secondaryRate:.88,owner:'Common parent, ring-fenced line',desc:'Allow partial purchasing efficiencies, with separate tooling, independent quality approval, and monitored reserve capacity.'}
];
function corpStart(q){return {started:q,offerQ:Math.max(3,q),decision:null,due:null,stressStart:null,spent:0};}
function corpQuote(s,i,k){
 const a=s.states[i],c=a.corp||corpStart(s.q),option=corpChoices[k];
 let blocked='';
 if(!option||s.q>=s.end)blocked='Campaign ended';
 else if(s.q<c.offerQ)blocked='Proposal opens in '+(c.offerQ-s.q)+' quarters';
 else if(c.decision!==null)blocked='Decision recorded';
 else if(s.q+5>=s.end)blocked='Too late for review and stress event';
 else if(a.cash<option.cost)blocked='Insufficient national funds';
 return {cost:option?.cost||0,blocked,duration:2};
}
function corpChoose(s,i,k){
 migrate(s);const a=s.states[i],c=a.corp,q=corpQuote(s,i,k);
 if(q.blocked)return false;
 a.cash-=q.cost;c.spent+=q.cost;c.decision=k;c.due=s.q+q.duration;c.stressStart=s.q+5;
 return true;
}
function corpExposure(s,i){
 const a=s.states[i],f=a.farm||farmStart(i,s.q),c=a.corp||corpStart(s.q);
 const active=c.decision!==null&&s.q>=c.due,choice=active?corpChoices[c.decision]:corpChoices[0],common=active&&c.decision!==0;
 const primary=f.strategy===0?1:f.strategy===1?.48:1-farms[i].domShare;
 const alt=1-primary,shared=f.strategy===1&&common;
 // Concentration is ownership-based HHI on contracted capacity shares
 // (not actual industry HHI). An owned domestic line is a different parent.
 const hhi=shared?10000:10000*(primary*primary+alt*alt);
 return {active,common,shared,hhi,owner:choice.owner,discount:choice.discount,
  secondaryRate:choice.secondaryRate,stress:!s.farmStressDisabled&&c.stressStart!==null&&s.q>=c.stressStart&&s.q<c.stressStart+2};
}
function corpReplay(i,k,stress=true){
 const s={player:i,q:0,end:40,calendar:Array(10).fill(0),farmStressDisabled:!stress,motorMarket:{enabled:false},states:regions.map(()=>({cash:100,policy:1,lv:Array(10).fill(0)}))};
 migrate(s);farmChoose(s,i,1);const f=s.states[i].farm;
 for(let t=0;t<12;t++){
  s.q=t;
  if(f.pending?.due<=s.q){const k=f.pending.k;f.qualified[k]=true;f.strategy=k;f.pending=null;}
  if(t===3)corpChoose(s,i,k);
  foodTurn(s,i,farmTurn(s,i));
 }
 const a=s.states[i];return {cash:f.cash-25,missed:f.totals.missed,downtime:f.totals.downtime,price:a.food.peakPrice,reviewCost:a.corp.spent,hhi:corpExposure(s,i).hhi};
}


// Shared merchant motor market. Fictional origin hubs, capacity and route
// contracts, not observed national hydraulic capacity. Three farm OEMs and
// other industrial customers compete for the same finished motors.
// Domestic tooling is captive and separately constrained; it never consumes
// merchant inventory. Expedited lots come from a second finite world pool.
const motorRoutes=[[2,1],[2,0],[1,0]];
const motorHubs=[
 {name:'North American merchant hub',capacity:2800,other:1100},
 {name:'Chinese merchant hub',capacity:3600,other:1350},
 {name:'European merchant hub',capacity:4500,other:900}
];
function rationMotor(requests,capacity){
 const want=requests.map(x=>x.qty),sent=want.map(()=>0);
 let left=Math.min(capacity,sum(want));
 while(left>0){
  const weights=want.map((qty,k)=>qty*requests[k].weight),total=sum(weights);
  if(!total)break;
  const grants=weights.map((w,k)=>Math.min(want[k],Math.floor(left*w/total)));
  const n=sum(grants);
  if(!n){const k=weights.indexOf(Math.max(...weights));grants[k]=1;}
  grants.forEach((v,k)=>{sent[k]+=v;want[k]-=v;left-=v;});
 }
 return sent;
}
function motorMarket(s){
 if(s.motorMarket?.enabled===false)return null;
 const q=Math.min(s.q,s.end-1),e=shock(s),outage=!s.farmStressDisabled&&q>=6&&q<10,plans=s.states.map((_,i)=>farmRequest(s,i));
 const lots=plans.map(p=>[0,0,p.lots[2]]);
 const hubs=motorHubs.map((hub,h)=>{
  // During the primary failure, industrial customers rush to alternative
  // hubs and compete for inventory; both plant utilization and freight matter.
  const cap=Math.floor(hub.capacity*(1+.012*q/4)*(e.power||1)*(h===2&&outage?.72:1));
  const other=Math.round(hub.other*(1+.012*q/4)*(outage?[2.05,2.10,.85][h]:1)*(e.steel===1.09?1.10:1));
  const req=[];
  plans.forEach((p,i)=>{for(let j=0;j<2;j++)if(motorRoutes[i][j]===h&&p.lots[j]>0)req.push({i,j,qty:p.lots[j],weight:s.states[i].farm?.bid===1?2.10:1});});
  req.push({i:3,j:0,qty:other,weight:1.12});
  const demand=sum(req.map(x=>x.qty)),grants=rationMotor(req,cap);
  req.forEach((x,k)=>{if(x.i<3)lots[x.i][x.j]=grants[k]});
  const price=1+Math.min(.45,Math.max(0,demand/cap-1)*.55)+.10*Math.max(0,1/(e.ship||1)-1);
  return {h,cap,demand,allocated:sum(grants),other,otherFilled:grants.at(-1),price,requests:req.map((x,k)=>({...x,filled:grants[k]}))};
 });
 const spotCapacity=Math.floor(800*Math.min(1,e.ship||1));
 const requests=plans.map((p,i)=>({qty:s.states[i].farm?.expedite?Math.min(Math.floor(p.base*.30),Math.max(0,p.orders+p.service-p.opening-sum(lots[i]))):0,weight:s.states[i].farm?.bid===1?1.5:1}));
 const spot=rationMotor(requests,spotCapacity);
 return {q,plans,hubs,lots,spot,spotCapacity,spotOrdered:sum(requests.map(x=>x.qty))};
}
function motorBid(s,i,k){
 migrate(s);if(s.q>=s.end||![0,1].includes(k))return false;s.states[i].farm.bid=k;return true;
}

out.Sim={motorRoutes,motorHubs,motorMarket,motorBid,corpChoices,corpQuote,corpChoose,corpExposure,corpReplay,rural,foodForecast,foodQuote,foodChoose,farms,farmPlans,farmAllocate,migrate,farmQuote,farmChoose,farmForecast,farmExpedite,farmReplay,regions,plans,sectors,news,tariffs,policies,goods,units,scenario,quote,build,cancel,shock,clear,point,advance,goals,clone};
})(typeof window!=='undefined'?window:globalThis);

