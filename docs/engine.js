// Reindustrialize America · simulation. All dollar amounts are in thousands.
// Every order is for one hydraulic motor: one casting, one rotor, one assembly slot and one trained crew slot.
(function (g){
'use strict';
const sites = [
  {name:'Steel Mill', icon:'steel', job:40, base:25, step:55, unit:'castings', costs:[1500,1900,2350,2800],
   desc:'Pour the housings for our hydraulic motors. Each casting replaces one purchased part.',
   plans:['Reline furnace','Open molding line','Restart melt shop','Build second foundry'], lead:0},
  {name:'Machine Shop', icon:'gear', job:35, base:25, step:55, unit:'rotors', costs:[1450,1850,2300,2750],
   desc:'Cut and grind a matched rotor for each motor here in town. Local parts get used first.',
   plans:['Install CNC mills','Add gear grinders','Reopen tool room','Expand machining hall'], lead:1},
  {name:'Motor Works', icon:'works', job:50, base:100, step:40, unit:'assembly slots', costs:[1850,2200,2600,3050],
   desc:'Assemble and test the motors. Each one also needs a trained crew slot from the Trade School.',
   plans:['Open second line','Add test benches','Refit assembly bay','Open third line'], lead:0},
  {name:'River Port', icon:'port', job:15, base:0, step:30, unit:'U.S. parts kits', costs:[1450,1800,2150],
   desc:'Qualify U.S. suppliers. Each kit covers a casting and a rotor. Pay $3K per part used, compared with $5K for imports.',
   plans:['Qualify U.S. suppliers','Connect rail spur','Open regional depot'], lead:2},
  {name:'Trade School', icon:'school', job:30, base:120, step:40, unit:'crew slots', costs:[1050,1250,1500],
   desc:'Train local machinists and technicians. Each crew slot supports one assembled motor per quarter.',
   plans:['Start apprenticeships','Fund night classes','Open training center'], lead:1}
];
const demand=[100,120,140,150,160,180,180,190,200,210,230,240];
const modes=[
  {title:'Revival',money:6500,jobs:400,share:75,units:1750},
  {title:'Hard times',money:4500,jobs:450,share:85,units:1930}
];
const events=[
  {title:'The harvest rush',face:3,desc:'A tractor builder needs motors before harvest. The buyer will pay a premium for a bigger run or help cover new tooling.',choices:[
    ['Take the rush order','Add 30 orders and earn $4K more per motor this quarter.',{demand:30,price:4}],
    ['Accept tooling money','Receive $650K now. Keep the usual order.',{cash:650}]]},
  {title:'Freight on hold',face:2,desc:'A grounded ship has tied up the channel. An Ohio supplier can pick up part of the order if you skip imports.',choices:[
    ['Buy from Ohio','Get 40 extra U.S. kits this quarter. Imports stop for this turn.',{kits:40,block:1}],
    ['Reroute by rail','Keep imports. They cost $4K extra per part this quarter.',{tariff:4}]]},
  {title:'A new night shift',face:1,desc:'The community college has a grant for evening classes. Which training program should we fund?',choices:[
    ['Train technicians','Add 25 crew slots and 15 permanent jobs.',{crew:25,jobs:15}],
    ['Train toolmakers','Add 25 rotors per quarter and 12 permanent jobs.',{rotors:25,jobs:12}]]},
  {title:'The mill goes cold',face:0,desc:'A furnace lining cracked. The crew can make a quick repair or take a full quarter to rebuild the furnace.',choices:[
    ['Patch the lining','Lose 35 castings this quarter. Next quarter returns to normal.',{steel:-35}],
    ['Rebuild the furnace','No mill output this quarter. Gain 45 castings per quarter afterward.',{down:1,afterSteel:45}]]},
  {title:'Made in Virginia',face:3,desc:'A construction equipment maker is moving a loader line to Virginia. Choose the terms for the rest of the campaign.',choices:[
    ['Sign a volume deal','Add 35 orders and 25 assembly slots each quarter.',{orders:35,line:25}],
    ['Sign a sourcing deal','Add 25 U.S. kits each quarter and 15 permanent jobs.',{suppliers:25,jobs:15}]]},
  {title:'The flood crest',face:2,desc:'The river is rising fast. The port can protect our domestic stock or keep imports moving at regular prices.',choices:[
    ['Protect local stock','Keep domestic kits, plus 25 more. Imports cost $6K extra per part this quarter.',{kits:25,tariff:6}],
    ['Protect inbound freight','Lose 40 U.S. kits this quarter. Imports stay at $5K per part.',{kits:-40}]]},
  {title:'A town at work',face:0,desc:'A retiring toolmaker offered us his shop. Keep his crew together here or sell the equipment to finance other projects.',choices:[
    ['Keep the shop','Add 20 assembly slots and 20 permanent jobs.',{line:20,jobs:20}],
    ['Sell the equipment','Receive $900K now.',{cash:900}]]},
  {title:'Road crews calling',face:3,desc:'A road contractor needs replacements for a fleet of graders. We can send a field team or sell them motors here.',choices:[
    ['Send a field team','Receive $700K. Lose 30 crew slots this quarter.',{cash:700,workers:-30}],
    ['Fill an extra order','Add 40 orders and earn $2K more on all motors this quarter.',{demand:40,price:2}]]}
];
const zero=()=>({crew:0,jobs:0,rotors:0,orders:0,line:0,suppliers:0,steel:0});
function fresh(mode=0,rand=Math.random) {
  const pick=(a,b)=>rand()>.5?a:b;
  const e1=pick(1,5), e2=pick(2,6);
  return {version:1,mode,q:0,money:modes[mode].money,lv:[0,0,0,0,0],built:-1,ot:false,reserve:false,
    plus:zero(),effect:{},history:[],finished:false,
    calendar:{1:pick(0,7),3:e1,5:e2,7:3,9:4,11:e1===1?5:1},pending:false};
}
const date=q=>'Q'+(q%4+1)+' '+(2027+Math.floor(q/4));
const upgradeCost=(s,i)=>sites[i].costs[s.lv[i]];
function calc(s) {
  const e=s.effect,p=s.plus,l=s.lv;
  const cap=sites.map((b,i)=>b.base+l[i]*b.step);
  const jobs=100+p.jobs+sites.reduce((a,b,i)=>a+b.job*l[i],0);
  cap[0]=e.down?0:Math.max(0,cap[0]+p.steel+(e.steel||0));
  cap[1]+=p.rotors;
  cap[2]+=p.line+(s.ot?40:0);
  cap[3]=Math.max(0,cap[3]+p.suppliers+(e.kits||0))+(s.reserve?40:0);
  cap[4]+=p.crew+(e.workers||0)+(s.ot?40:0);
  const orders=demand[s.q]+(e.demand||0)+p.orders;
  const limit=e.block?Math.min(cap[0],cap[1])+cap[3]:Infinity;
  const units=Math.min(cap[2],cap[4],orders,limit);
  const local=Math.min(cap[0],units)+Math.min(cap[1],units);
  const bought=Math.min(cap[3],Math.max(0,units-cap[0]))+Math.min(cap[3],Math.max(0,units-cap[1]));
  const foreign=2*units-local-bought;
  const share=units?Math.floor((local+bought)*100/(2*units)):0;
  const sales=units*(16+(e.price||0)), usCost=bought*3, impCost=foreign*(5+(e.tariff||0));
  const overhead=200+jobs, fees=(s.ot?500:0)+(s.reserve?350:0);
  const net=sales-usCost-impCost-overhead-fees;
  const cash=s.money+net;
  return {cap,jobs,orders,units,local,bought,foreign,share,sales,usCost,impCost,overhead,fees,net,cash};
}
function totals(s,withForecast=false) {
  const h=withForecast&&!s.finished?s.history.concat(calc(s)):s.history;
  const units=h.reduce((n,x)=>n+x.units,0), us=h.reduce((n,x)=>n+x.local+x.bought,0);
  const share=units?Math.floor(us*100/(units*2)):0;
  const jobs=calc(s).jobs, target=modes[s.mode];
  const won=!!s.finished&&s.history.length===12&&s.money>=0&&jobs>=target.jobs&&share>=target.share&&units>=target.units;
  return {units,us,share,jobs,won};
}
function build(s,i) {
  const cost=upgradeCost(s,i);
  if(s.finished||s.pending||s.built!==-1||cost===undefined||s.money<cost) return false;
  s.money-=cost;s.built=i;s.lv[i]++;return true;
}
function undo(s){
  if(s.finished||s.pending||s.built===-1)return false;
  const i=s.built;s.lv[i]--;s.money+=upgradeCost(s,i);s.built=-1;return true;
}
function decide(s,n) {
  if(s.finished||!s.pending||![0,1].includes(n))return false;
  const ev=events[s.calendar[s.q]],e=ev.choices[n][2];
  s.effect={...e,choice:n};s.money+=e.cash||0;
  for(const k in s.plus) if(k!=='steel')s.plus[k]+=e[k]||0;
  s.pending=false;return true;
}
function run(s){
  if(s.pending||s.finished)return false;
  const f=calc(s);
  s.money=f.cash;
  s.history.push({...f,project:s.built,ot:s.ot,reserve:s.reserve,choice:s.effect.choice});
  if(s.q===11||s.money<0){s.finished=true;}
  else {
    s.q++;s.plus.steel+=s.effect.afterSteel||0;
    s.built=-1;s.effect={};s.ot=false;s.reserve=false;s.pending=s.q in s.calendar;
  }
  return f;
}
g.Game={sites,modes,demand,events,date,fresh,calc,totals,build,upgradeCost,undo,decide,run};
})(typeof window!=='undefined'?window:globalThis);
