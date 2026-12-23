(() => {
'use strict';
const G=Sim, reg=G.regions,$=id=>document.getElementById(id),root=$('sim'),dlg=$('popup'),inside=$('inside');
const num=(x,d=1)=>x.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d}),money=x=>(x<0?'−':'')+'$'+num(Math.abs(x))+'B',pct=x=>num(x)+'%',int=x=>num(x,0);
const btn=(id,html,cls='action',label='')=>'<button type="button" data-a="'+id+'" class="'+cls+'" '+(label?'title="'+label+'" aria-label="'+label+'"':'')+'>'+html+'</button>';
const primary=(id,txt)=>btn(id,txt,'action primary'),square=(id,pic,label,css='')=>btn(id,icon(pic),'square '+css,label);
const sub=(id,txt)=>btn(id,txt,'subtle'),row=(k,v,css='')=>'<div class="row"><span>'+k+'</span><b class="'+css+'">'+v+'</b></div>';
const box=h=>'<div class="details">'+h+'</div>',note=t=>'<p class="fine">'+t+'</p>',hint=t=>'<p class="hint">'+t+'</p>',head=t=>'<h3>'+t+'</h3>';
const disclosure=(t,h)=>'<details><summary>'+t+'</summary>'+h+'</details>';
const table=(cols,rows)=>'<table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,n)=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const swatches=['#71b8ff','#ff806f','#ffdc6a'],symbols=['steel','power','cells','gear','cars'],units=G.units,others=['U.S.','China','EU-27','Other'];
const newIcons={
power:'<path fill="#f8a622" d="M9 1h7l-5 6h4L4 18l3-8H3z"/><path fill="#ffeb89" d="M9 1h6L9 7H6zM7 8h6l-7 6 3-5H6z"/>',
cells:'<path fill="#98aec4" d="M6 1h6v2h3v14H3V3h3z"/><path fill="#1b443d" d="M4 4h10v12H4z"/><path fill="#70df87" d="M5 5h8v2H5zM5 8h8v3H5zM5 12h8v3H5z"/><path fill="#bef7ae" d="M5 5h2v10H5z"/>',
cars:'<path fill="#ffb337" d="M1 8h2V6h2V4h9v2h1v2h2v6H1z"/><path fill="#c5e7fd" d="M6 5h3v3H4zM10 5h3l1 3h-4z"/><path fill="#a2441f" d="M1 12h16v2H1z"/><path fill="#020e21" d="M3 12h4v4H3zM11 12h4v4h-4z"/><path fill="#fff4be" d="M1 9h3v2H1zM14 9h3v2h-3z"/>',
chart:'<path fill="#a3c4e5" d="M1 15h16v2H1z"/><path fill="#76baeb" d="M2 9h3v5H2zM7 6h3v8H7z"/><path fill="#ffd45b" d="M12 2h3v12h-3z"/>',
pause:'<path fill="#ffcc56" d="M3 2h4v14H3zM11 2h4v14h-4z"/>'
};
const sprite=(s,cl='')=>newIcons[s]?'<i class="ico '+cl+'" aria-hidden="true"><svg viewBox="0 0 18 18" shape-rendering="crispEdges">'+newIcons[s]+'</svg></i>':icon(s,cl);
const star=(x,y,r,fill='#ffdf40',rot=0)=>'<polygon fill="'+fill+'" points="'+Array.from({length:10},(_,n)=>[x+r*(n%2?.4:1)*Math.sin(rot+n*Math.PI/5),y-r*(n%2?.4:1)*Math.cos(rot+n*Math.PI/5)].join(',')).join(' ')+'"/>';
function flag(i){
 const bg=['#fff2df','#e32927','#163eaa'][i];let pic='<rect width="90" height="60" fill="'+bg+'"/>';
 if(i===0){for(let n=0;n<7;n++)pic+='<rect y="'+(n*120/13)+'" width="90" height="'+(60/13)+'" fill="#c8333e"/>';
 pic+='<rect width="39" height="32.4" fill="#274780"/>';
 for(let n=0;n<9;n++)for(let j=0;j<6-n%2;j++)pic+=star(3.2+j*6.45+(n%2)*3.225,2.4+n*3.4,1.34,'#fff');
 }else if(i===1){pic+=star(15,15,9);[[30,6],[36,12],[36,21],[30,27]].forEach(([x,y])=>pic+=star(x,y,3,'#ffdf40',Math.atan2(15-x,y-15)))}
 else for(let j=0;j<12;j++)pic+=star(45+20*Math.sin(j*Math.PI/6),30-20*Math.cos(j*Math.PI/6),3.8);
 return '<span class="flag" aria-hidden="true"><svg viewBox="0 0 90 60" preserveAspectRatio="none">'+pic+'</svg></span>';
}
const speeds=[4500,2250,1125];
let s=null,id=0,audio=false,rate=0,timer=null,anim=0,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
let screen='',prevFocus='',toastTimer,canSave=true,tradeGood=0,statMode=0;
const year=q=>2025+Math.floor(q/4),date=q=>'Q'+(q%4+1)+' '+year(q),key=i=>'rai.global.3.'+i;
const player=()=>s.states[id], forecast=()=>G.clear(s)[id];
function read(i){
 try{const v=JSON.parse(localStorage.getItem(key(i)));if(v?.version===3&&v.player===i&&v.q>=0&&v.q<=40&&v.history.length===v.q+1){G.clear(v);return G.migrate(v)}}catch{}
 return null;
}
function save(){if(!s)return;try{localStorage.setItem(key(id),JSON.stringify(s));canSave=true}catch{canSave=false}}
function soundButton(){return square('sound',audio?'sound':'mute',audio?'Mute sound':'Enable music and sound')}
function modal(name,pic,kicker,title,html,wide=false){
 if(!dlg.open)prevFocus=document.activeElement?.dataset?.a;
 pause();
 screen=name;dlg.className=wide?'wide':'';
 inside.innerHTML='<div class="modalhead">'+sprite(pic)+'<div><span class="eyebrow">'+kicker+'</span><h2 id="title">'+title+'</h2></div>'+square('close','close','Close')+'</div>'+html;
 if(!dlg.open)dlg.showModal();
 inside.scrollTop=0;inside.querySelector('button').focus({preventScroll:true});
}
function close(){
 if(!dlg.open)return;
 screen='';dlg.close();
 if(prevFocus)root.querySelector('button:not(.zone)[data-a="'+prevFocus+'"]')?.focus({preventScroll:true});
}
function message(t){
 if(!$('toast'))return;
 $('toast').textContent=t;clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{if($('toast'))$('toast').textContent=''},2700);
}
function skyline(){
 let seed=12,rects='',rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let x=0;x<=920;x+=5+rand()*16){
  let w=9+rand()*23,y=150-rand()*(92-Math.sin(x/920*Math.PI)*60);
  rects+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="160" fill="#0c1a2d"/>';
  if(rand()>.53)rects+='<rect x="'+(x+3)+'" y="'+(y-22)+'" width="2" height="24" fill="#0c1a2d"/><rect x="'+(x+3)+'" y="'+(y-23)+'" width="2" height="2" fill="#f69256"/>';
  for(let xx=x+3;xx<x+w-3;xx+=4)for(let yy=y+4;yy<158;yy+=6)if(rand()>.78)rects+='<rect x="'+xx+'" y="'+yy+'" width="2" height="2" fill="'+(rand()>.7?'#f8b761':'#335571')+'"/>';
 }
 return '<svg id="skyline" viewBox="0 0 920 158" shape-rendering="crispEdges" aria-hidden="true" preserveAspectRatio="none">'+rects+'</svg>';
}
function lobby(){
 pause();close();s=null;cancelAnimationFrame(anim);root.className='home';
 const facts=['High automation','Factory scale','Vehicle expertise'];
 const text=['Expand steel and battery supply to bring production home.','Find buyers for a vast supply of steel and battery cells.','Keep vehicle plants competitive despite costly power.'];
 root.innerHTML='<div id="lobby"><div class="mast"><div class="wordmark">'+icon('star')+'REINDUSTRIALIZE <b>AMERICA</b>'+icon('star')+'</div><nav>'+btn('help',icon('help')+'How to play','manual','How to play')+soundButton()+'</nav></div>'+
 '<div class="lobby-inner"><div class="intro"><div class="stamp">World industry &nbsp; 2025–2034</div><h1>Choose your economy</h1></div><div class="cards">'+
 reg.map((r,i)=>{
 const game=read(i);
 return btn('choose-'+i,'<span class="art"><img src="'+r.code+'.webp" alt="" draggable="false">'+flag(i)+'</span>'+
 '<span class="brief"><strong>'+r.name+(i===2?'<small>EU-27</small>':'')+'</strong>'+
 '<span class="key">'+sprite(['gear','works','cars'][i])+facts[i]+'</span><span class="summarytext">'+text[i]+'</span>'+
 '<span class="cardstat"><span class="longM">Manufacturing value added · 2024</span><span class="shortM">2024 MVA</span><b>$'+num(r.mva/1000,2)+'T</b></span>'+
 '<span class="action primary">'+(game?(game.q===game.end?'Results':'Resume'):'Play')+' '+icon('play')+'</span></span>','country',(game?'Resume ':'Play as ')+r.name);
 }).join('')+'</div><div class="links">'+btn('data',sprite('chart')+'Data &amp; assumptions','textbtn')+'<a href="riverbend.html">'+icon('works')+'Riverbend campaign</a><a class="historical-case-link" href="danfoss-case.html">'+icon('gear')+'Danfoss–Eaton case study</a></div></div>'+skyline()+'</div>';
}
function enter(i,reset=false){
 pause();close();id=i;s=(!reset&&read(i))||G.scenario(i,Math.floor(Math.random()*4294967296));
 save();root.className='';tradeGood=0;statMode=0;
 root.innerHTML='<div id="national"><div class="bar" id="top"></div>'+
 '<div class="field"><div id="terrain"><div id="artboard"><img src="'+reg[i].code+'.webp" alt="Illustrated industrial landscape for '+reg[i].name+'"><canvas id="weather" width="990" height="660" aria-hidden="true"></canvas><div id="districts"></div></div></div>'+
 '<div role="status" id="toast"></div><div id="dispatch"></div></div></div>';
 draw();animate();if(s.q===s.end)finish();
}
function animate(){
 cancelAnimationFrame(anim);
 const canvas=$('weather');if(!canvas||quiet){if(canvas)canvas.getContext('2d').clearRect(0,0,990,660);return;}
 const c=canvas.getContext('2d');let prior=0;
 const smoke=[[[.038,.13],[.063,.13],[.114,.115],[.39,.16],[.44,.15]],
 [[.066,.129],[.199,.114],[.234,.112],[.43,.145],[.495,.137]],
 [[.045,.15],[.066,.167],[.096,.17],[.47,.13],[.51,.137]]][id];
 function paint(ms){
  if(!s||quiet)return;
  anim=requestAnimationFrame(paint);
  if(dlg.open||ms-prior<70||document.hidden)return;
  prior=ms;const t=ms/1000;c.clearRect(0,0,990,660);
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
  smoke.forEach(([x,y],k)=>{for(let j=0;j<9;j++){
    const age=(t*.15+k*.04+j/9)%1,w=Math.floor(3+age*10);
    c.globalAlpha=(1-age)*.31;
    rect(x*990-w/2+age*(id===1?-32:38)+Math.sin(age*6+t+k)*3,y*660-age*39-5,w,w,'#ffedd8');
  }});
  for(let j=0;j<76;j++){
    const v=Math.sin(t*2+j*14);c.globalAlpha=Math.max(0,v*.66);
    const y=278+(j*31%85);rect(427+j*17%120+v*3,y,2+j%6,2,'#fff6b5');
  }
  c.globalAlpha=.86;
  for(let j=0;j<4;j++){
    const x=(t*24)%1200-j*19,y=41+9*Math.sin(.6*t)+4*j,w=2*Math.sign(Math.cos(t*5-j));
    rect(x,y,4,2,'#283643');rect(x-3,y-w,3,2,'#283643');rect(x+4,y-w,3,2,'#283643');
  }
  c.globalAlpha=1;
 }
 anim=requestAnimationFrame(paint);
}
function stat(a,pic,k,v,c=''){
 return btn(a,sprite(pic)+'<span><small>'+k+'</small><strong class="'+c+'">'+v+'</strong></span>','stat');
}
const pos=[[16,25,28,23],[46,19,23,19],[83,32,28,19],[20,61,34,27],[79,60,34,27]];
const mobile=matchMedia('(max-width:770px),(max-aspect-ratio: 1/1)');
function draw(){
 if(!s)return;
 const a=player(),p=forecast(),r=reg[id],done=s.q>=s.end;
 $('top').innerHTML=btn('switch',flag(id)+'<span><small>World industry</small><b>'+r.name+'</b></span>','identity','Switch economy · '+r.name)+
 '<div class="readouts">'+stat('projects','cash','Funds',money(a.cash),'good')+stat('compare','chart','Output',num(p.index))+stat('goals','works','Home supply',pct(p.home))+stat('trade','port','Trade',money(p.net),p.net<0?'bad':'good')+
 '</div><div class="world-nav">'+square('goals','trophy','Campaign objectives','goals')+soundButton()+square('menu','menu','Game menu')+'</div>';
 const values=[num(p.production[0])+' Mt',int(p.gen)+' TWh',int(p.production[1])+' GWh',int(p.density)+' / 10K',num(p.production[2],2)+'M'];
 const isPhone=mobile.matches&&innerHeight>510;
 $('districts').innerHTML=pos.map(([x,y,w,h],k)=>{
  const task=a.projects.filter(z=>Math.floor(z.k/2)===k).sort((a,b)=>a.due-b.due)[0];
  const px=isPhone?[24,49,76,25,75][k]:x;
  const py=isPhone?[25,11,32,67,65][k]:y;
  const active=a.lv[k*2]+a.lv[k*2+1];
  const cap=task?task.due-s.q+'q remaining':values[k];
  return '<button class="zone" style="--x:'+x+'%;--y:'+(y+6)+'%;width:'+w+'%;height:'+h+'%" tabindex="-1" aria-hidden="true" data-a="sector-'+k+'"></button>'+
  '<button data-a="sector-'+k+'" style="--x:'+px+'%;--y:'+py+'%" class="sign '+(task?'building':'')+'">'+sprite(symbols[k])+'<span><b>'+G.sectors[k]+'</b><em>'+cap+'</em></span>'+
  (task?icon('gear','mark'):active?'<small class="flagship">'+active+'</small>':icon('plus','mark'))+'</button>';
 }).join('')+btn('trade',icon('port')+'<span><b>Trade</b></span>','sign port');
 renderDock();
}
function renderDock(){
 if(!s)return;
 const a=player(),p=forecast(),r=reg[id],done=s.q>=s.end,ev=G.shock(s),q=s.q;
 const recent=s.logs.filter(t=>t.i===id&&t.q===q);
 let heading=ev.title,copy=ev.desc,link='news',pic='calendar';
 if(q<4){heading=r.goal;copy=r.first;link='goals';pic='trophy'}
 if(recent.length){heading=recent.map(v=>v.text).join(' · ');copy='Check industrial output and decide where to invest next. '+ev.title+' is in effect.';link='projects';pic='works'}
 if(a.projects.length&&q<4){heading='Construction underway';copy=a.projects.map(z=>G.plans[z.k][0]+' in '+(z.due-q)+' quarters').join(' · ')+'. '+(a.projects.length===1?'One project slot remains.':'Both project crews are busy.');link='projects';pic='gear'}
 const farm=G.farmForecast(s,id);
 if(!done&&s.q===player().corp.offerQ&&player().corp.decision===null){heading='Supplier acquisition proposal';copy='Two hydraulic suppliers seek common ownership. Review efficiencies and the risk of shared dependencies.';link='corp';pic='gear'}
 else if(!done&&farm.missed>0){heading=farm.marketGap&&!farm.disrupted?'Shared motor market shortage':'Hydraulic motor shortage';copy=int(farm.missed)+' farm machines forecast delayed · '+int(farm.backlog)+' awaiting repairs. Review sourcing and allocation.';link=farm.marketGap&&!farm.disrupted?'motormarket':'farm';pic='gear'}
 else if(!done&&G.foodForecast(s,id).price>103){heading='Food costs rising';copy='Farm network food price index '+num(G.foodForecast(s,id).price)+'. Manage reserves and temporary imports.';link='food';pic='chart'}
 else if(!done&&q===0){heading='New: farm supply chain';copy='Manage '+G.farms[id].name+' and prepare for a hydraulic disruption.';link='farm';pic='gear'}
 if(done){heading='Decade complete';copy='Review your final results and compare all three economies.';link='finish';pic='trophy'}
 $('dispatch').innerHTML=btn(link,sprite(pic)+'<span class="message"><b>'+heading+'</b><span class="copy">'+copy+'</span></span>','story panel')+
 '<div class="toolbar panel"><div class="tabline">'+btn('projects',icon('gear')+'Projects '+a.projects.length+'/2','')+btn('policy',icon('steel')+'Policy','')+btn('compare',sprite('chart')+'World','')+btn('farm',icon('gear')+'Farm','farm-tab')+'</div>'+
 '<div class="clock">'+btn('news','<b>'+date(Math.min(39,q))+'</b><small>'+(done?'Complete':'Quarter '+(q+1)+' of 40')+'</small>','date','Market news · '+date(Math.min(q,39)))+
 (done?primary('finish','Results'):btn('speed',[1,2,4][rate]+'x','square rate','Change speed')+btn('auto',sprite(timer?'pause':'play'),'square',timer?'Pause':'Run simulation')+primary('step','Next Qtr'))+'</div></div>';
}
function pause(){
 if(!timer)return;
 clearInterval(timer);timer=null;if(s)renderDock();
}
function run(){
 if(s.q===s.end)return finish();
 if(timer){pause();return}
 timer=setInterval(()=>{if(!document.hidden&&!dlg.open)tick()},speeds[rate]);renderDock();
}
function tick(){
 if(!G.advance(s))return;
 const recent=s.logs.filter(x=>x.q===s.q&&(x.i===id||x.i<0));
 save();draw();
 if(s.q===s.end){pause();sfx.play(G.goals(s).every(([k,v,t,u,low])=>low?v<=t:v>=t)?'win':'loss');finish();return}
 if(recent.length){message(recent.map(x=>x.text).join(' · '));sfx.play(recent.some(x=>x.i===id)?'build':'event')}
 else if(!timer)sfx.play('ship');
}
function sector(k){
 const p=forecast(),a=player(),r=reg[id],g=[0,-1,1,-1,2][k];
 let facts='';
 if(g!==-1)facts=row('Production per year',num(p.production[g])+' '+units[g])+row('Capacity used',pct(p.util[g]))+row('Domestic demand met locally',pct(p.local[g]))+row('Imports per year',num(p.imports[g])+' '+units[g])+row('Exports per year',num(p.exports[g])+' '+units[g]);
 if(k===0)facts+=row('2024 crude steel output',num(r.steel)+' Mt');
 if(k===1)facts=row('Generation per year',int(p.gen)+' TWh')+row(r.mix+' share in 2024',pct(r.mixPct))+row('Industrial electricity','$'+num(p.price)+'/MWh')+row('Power for modeled industries',num(p.available)+' TWh')+row('Estimated load at target output',num(p.load)+' TWh',p.load>p.available?'bad':'')+row('Current use of allocation',pct(p.grid));
 if(k===2)facts+=row('Nameplate capacity',int(p.cellName)+' GWh');
 if(k===3)facts=row('Robots per 10,000 workers',int(p.density))+row('New installations in 2024',int(r.installs))+row('Throughput gain',pct((p.product-1)*100));
 if(k===4)facts+=row('2024 vehicle output',num(r.auto,2)+'M')+row('Electric share of planned mix',pct(p.ev*100))+row('Lost to parts shortages',num(p.lost,2)+'M',p.lost>.005?'bad':'');
 const notes=['Crude steel supplies vehicle production and other industries. Imports can fill a local shortfall.','Generation is economy-wide. Only part of it serves these industries. When demand exceeds the allocation, plants curtail production.','Cell factories serve the stationary storage and electric vehicle markets. Unused capacity does not count as production.','Robot density measures machines in use per 10,000 manufacturing workers. The other count is a one-year flow of new installations.','Every vehicle needs steel. Electric models also need cells. A new factory has to win orders before it can run at capacity.'];
 let h=box(facts)+note(notes[k]);
 for(let j=2*k;j<2*k+2;j++){
  const plan=G.quote(s,id,j),work=a.projects.find(x=>x.k===j);
  const detail='+'+plan.gain+(plan.unit.startsWith('%')?'':' ')+plan.unit;
  const effect=j%2===1&&j!==7?detail.slice(1):detail;
  let block=plan.blocked;
  if(s.q+plan.duration>s.end)block='Beyond 2034';
  h+='<div class="offer"><h3>'+plan.name+'</h3><p class="lead">'+effect+'</p><p>'+plan.desc+'</p>';
  if(work)h+=projectLine(work);
  else if(a.lv[j]>=4)h+=note('All four phases complete.');
  else{
   const next=G.clone(s);next.states[id].lv[j]++;
   const n=G.clear(next)[id];
   h+='<p class="eye">At today’s demand, output would move from '+num(p.index)+' to '+num(n.index)+' and home supply from '+pct(p.home)+' to '+pct(n.home)+'.</p>'+(n.index<p.index-.05&&n.load>p.load&&n.load>n.available*.87?note('A new line can take power away from existing plants. Consider a grid expansion first.'):'')+
    (block?note(money(plan.cost)+' · '+plan.duration+' quarters · '+block):primary('fund-'+j,'Invest '+money(plan.cost)+' · '+plan.duration+' qtrs'));
  }
  h+='</div>';
 }
 h+=sub('projects','Manage projects')+' &nbsp; '+sub('policy','Set policy');
 modal('sector',symbols[k],reg[id].label+' · '+money(a.cash)+' available',G.sectors[k],h);
}
function progress(v){return '<div class="progress '+(v>=1-1e-8?'done':'')+'"><i style="width:'+Math.min(100,v*100)+'%"></i></div>'}
function projectLine(p){
 const frac=(s.q-p.start)/(p.due-p.start);
 return '<div class="project">'+row('Time remaining',(p.due-s.q)+' quarters','gold')+progress(frac)+sub('cancel-'+p.k,'Cancel for '+money((1-frac)*p.cost))+'</div>';
}

const policyMoney=m=>'$'+num(m,2)+'B';
const corpMoney=m=>(m<0?'−':'')+'$'+num(Math.abs(m),2)+'M';
function farm(){
 const f=player().farm,n=G.farms[id],p=G.farmForecast(s,id),ended=s.q>=s.end,actual=f.last;
 const desc=['Cheapest motor purchasing; exposed to the primary supplier.','Qualified second plant for 52% of contracted capacity; pay reservation and validation costs. Check whether ownership remains independent.','Build a local line with specialized tooling and technicians; largest up-front cost, stronger resilience to import shocks. '+Math.round(n.domShare*100)+'% of contracted capacity is local.'];
 const upcoming=f.pending?'Qualification: '+G.farmPlans[f.pending.k]+' in '+(f.pending.due-s.q)+' quarters. Current source remains active.':'';
 let h='<p>'+n.context+'</p>'+note('Fictional representative OEM · corporate cash in millions, separate from the national fund. All quantities are modeled, not actual manufacturer data.')+
 '<div class="farm-alert '+((p.disrupted||p.marketGap>0)?'danger':'')+'"><b>'+(ended?'Campaign ended':p.disrupted?'Primary supplier outage':p.marketGap?'Shared merchant supply constrained':'Supplier available')+'</b><span>'+(ended?'Review recorded performance below.':p.disrupted?(p.baseDisruption?'A fictional factory failure cuts primary capacity to 25% before freight losses.':'The corporate continuity stress test reduces primary capacity to 55% before freight losses.')+(p.ownership.shared?' Both contracted factories now share a parent and common risks.':''):(p.marketGap?'Other industrial and farm OEM buyers compete for finite merchant capacity. Review the motor exchange.':'Scenario warning: a four-quarter primary supplier disruption starts Q3 2026. Shipping conditions can also restrict imports.'))+'</span></div>'+
 box(row('Corporate cash',corpMoney(f.cash),'good')+row('Active sourcing',G.farmPlans[f.strategy])+row('Motor stock',int(f.inventory)+' ('+num(f.inventory/(p.orders+p.fresh),2)+' qtrs)')+row('Machines awaiting repair',int(f.backlog),f.backlog?'bad':'')+row('Investment to date',corpMoney(f.invested)))+
 (upcoming?'<p class="gold">'+upcoming+'</p>':'')+btn('food','Rural market · price index '+num(G.foodForecast(s,id).price),'action')+btn('corp','Supplier ownership · '+int(p.ownership.hhi)+' concentration','action')+btn('motormarket','Global motor exchange · '+int(p.marketGap)+' unfilled contract motors','action');
 if(!ended){
  h+=head('Next quarter forecast')+box(row('Motor receipts',int(p.normal)+' + '+int(p.expedited)+' expedited')+row('Merchant rationing shortfall',int(p.marketGap),p.marketGap?'bad':'')+row('Primary / second / local',p.lots.map(int).join(' / '))+row('Motor purchasing cost',corpMoney(p.material))+row('New farm equipment deliveries',int(p.shipped)+' / '+int(p.orders),p.missed?'bad':'good')+row('Repairs completed',int(p.repaired)+' / '+int(p.service))+row('Machines still down',int(p.backlog),p.backlog?'bad':'good')+row('Closing inventory',int(p.inventory))+row('Quarter cash change',corpMoney(p.profit),p.profit<0?'bad':'good'))+
  (p.missed||p.backlog?hint('Motors are the bottleneck: one motor is needed per new machine or repair. Direct stock to the most urgent orders or expedite a limited lot.'):note('Enough motors to satisfy new machines and repair demand this quarter.'))+
  head('Allocate scarce stock')+'<div class="farm-choices">'+G.farmAllocate.map((x,k)=>btn('farmalloc-'+k,x,'choice '+(k===f.allocation?'selected':''))).join('')+'</div>'+
  (p.short>0&&!f.expedite?primary('farmexpedite','Expedite up to '+int(Math.min(p.short,Math.floor((p.orders+p.fresh)*.30)))+' motors · 2.6× base'):f.expedite?note('Emergency lot requested for this quarter; available stock is shared with other buyers. The forecast includes allocated quantity and cost.'):'')+
  head('Choose your supply strategy');
  G.farmPlans.forEach((name,k)=>{
   const offer=G.farmQuote(s,id,k);
   h+='<div class="offer"><h3>'+name+(k===f.strategy?' · Active':'')+'</h3><p>'+desc[k]+'</p>'+row('Up-front qualification',corpMoney(offer.cost))+row('Time to activate',offer.duration?offer.duration+' quarters':'Immediate')+
    (offer.blocked?note(offer.blocked):primary('farmsource-'+k,offer.cost?'Commit '+corpMoney(offer.cost):'Switch sourcing'))+'</div>';
  });
 }
 h+=head('Campaign results')+box(row('Delivered',int(f.totals.shipped))+row('Missed new-machine deliveries',int(f.totals.missed))+row('Repairs completed',int(f.totals.repaired))+row('Downtime (machine-quarters)',int(f.totals.downtime))+row('Operating cash earned',corpMoney(f.earnings))+row('Net cash gain after investment',corpMoney(f.cash-25)))+
 (actual?note('Last quarter ('+date(actual.q)+'): '+int(actual.shipped)+' delivered; '+int(actual.backlog)+' remained down.'):note('Tracking begins at '+date(f.started)+'. Existing national history is preserved.'))+
 primary('farmcompare','Compare strategies')+sub('close','Back to economy');
 modal('farm','gear',reg[id].name+' · Supplier board',n.name,h,true);
}



function motorExchange(){
 const f=player().farm,ended=s.q>=s.end,live=G.motorMarket(s),market=ended&&s.motorMarket.last?{...s.motorMarket.last,spotOrdered:undefined}:live,p=ended&&f.last?f.last:G.farmForecast(s,id,live);
 const alt=G.clone(s);alt.states[id].farm.bid=f.bid===1?0:1;
 const other=G.farmForecast(alt,id),mine=p.lots[0]+p.lots[1],their=other.lots[0]+other.lots[1];
 const shortage=market.hubs.reduce((v,h)=>v+Math.max(0,h.demand-h.allocated),0);
 let h='<p>Three shared supplier hubs sell to your farm OEM, its foreign rivals and pooled construction, industrial and other machinery buyers. Capacity is finite. The same motor cannot be delivered twice.</p>'+
 note('Fictional merchant hubs and quarterly motor quantities, not actual country trade or manufacturer data.')+
 '<div class="farm-alert '+(shortage?'danger':'')+'"><b>'+(shortage?'Global order book oversubscribed':'Capacity available')+'</b><span>'+int(shortage)+' unfilled merchant orders across all hubs. During a primary supplier shock buyers rush to alternative origins.</span></div>'+
 box(row('Your imported motors',int(mine)+' / '+int(mine+(p.marketGap||0)))+row('Your captive domestic motors',int(p.lots[2]))+row('Bid strategy',f.bid===1?'Priority · 25% price premium':'Standard contract')+row('Global expedited pool',int(market.spotCapacity)+' motors')+row('Expedited allocated / requested',int(market.spot.reduce((x,y)=>x+y,0))+(market.spotOrdered===undefined?'':' / '+int(market.spotOrdered))))+
 (!ended?head('Choose procurement priority')+'<div class="farm-choices two">'+['Standard contract','Priority · +25%'].map((x,k)=>btn('motorbid-'+k,x,'choice '+((f.bid||0)===k?'selected':''))).join('')+'</div>'+
 '<div class="offer"><h3>Same quarter alternative</h3>'+row('Imported units',int(mine)+' → '+int(their))+row('New deliveries',int(p.shipped)+' → '+int(other.shipped))+row('Repairs complete',int(p.repaired)+' → '+int(other.repaired))+row('OEM cash change',corpMoney(p.profit)+' → '+corpMoney(other.profit))+note('Premium increases allocation weight (2.1×), not capacity. Pay only for merchant units received. Switching to priority when supply is ample offers no quantity benefit.')+'</div>':'')+
 head('Supplier hubs · quarterly orders');
 market.hubs.forEach(hub=>{
   const own=hub.requests.filter(x=>x.i===id).reduce((v,x)=>v+x.filled,0);
   const routes=hub.requests.map(x=>[x.i===3?'Other industrial buyers':G.regions[x.i].label,int(x.qty),int(x.filled),x.i!==3&&x.weight>1?'Priority':'Standard']);
   h+='<div class="offer"><h3>'+G.motorHubs[hub.h].name+'</h3>'+row('Capacity / orders',int(hub.cap)+' / '+int(hub.demand),hub.demand>hub.cap?'bad':'good')+progress(hub.allocated/hub.cap)+row('Units allocated',int(hub.allocated))+row('Market price factor',num(hub.price,2)+'×')+row('Your allocation',int(own))+table(['Buyer','Orders','Won','Bid'],routes)+'</div>';
 });
 h+=note('Primary and second plants are prequalified routes, rather than instant substitutions. Other industry demand competes for the same capacity. A national tariff, freight and common-owner discount all affect landed cost. Unfilled planned merchant imports may be requested from the finite air-freight pool.')+
 primary('farm','Return to farm supply')+sub('trade','National trade');
 modal('motormarket','port',reg[id].label+' · World component market','Hydraulic motor exchange',h,true);
}

function corp(){
 const c=player().corp,p=G.corpExposure(s,id),f=player().farm,n=G.farms[id],ready=c.decision===null&&s.q>=c.offerQ;
 const active=p.active&&c.decision!==0;
 const primaryShare=f.strategy===0?100:f.strategy===1?48:Math.round((1-n.domShare)*100);
 const other=100-primaryShare;
 const diagram='<div class="ownership-map"><div class="owner"><b>'+(active?'Combined Motion Holdings':'Primary supplier parent')+'</b><span>Primary plant · '+primaryShare+'% contracted</span>'+(p.shared?'<span>Second plant · '+other+'% contracted</span>':'')+'</div>'+
 (!p.shared&&other>0?'<div class="owner independent"><b>'+(f.strategy===2?'OEM-owned domestic line':'Independent second parent')+'</b><span>'+(f.strategy===2?'Local tooling':'Second plant')+' · '+other+'% contracted</span></div>':'')+'</div>';
 let h='<p>Primary Motion and Secondary Drives are fictional suppliers. They propose combining ownership to reduce purchasing and engineering costs. Your competition authority can block or condition the deal.</p>'+
 note('The example uses concentration arithmetic, not an actual antitrust market or company. A second factory can still share engineering, tooling and risk with the first.')+
 diagram+box(row('Owner-level HHI',int(p.hhi),p.hhi===10000?'bad':'gold')+row('Decision',c.decision===null?'Not reviewed':G.corpChoices[c.decision].name)+row('Source ownership',p.owner)+row('Import motor discount',pct((1-p.discount)*100))+row('Public review spending',policyMoney(c.spent)))+
 (c.decision===null?note(ready?'Review is open. If you do nothing, the firms remain independent and this optional scenario stays inactive.':'The proposal opens '+date(c.offerQ)+'. You can compare outcomes now.'):note('Decision effective '+date(c.due)+'. A two-quarter continuity stress event begins '+date(c.stressStart)+'. It affects primary capacity whichever decision you choose.'));
 if(c.decision===null)G.corpChoices.forEach((d,k)=>{
  const q=G.corpQuote(s,id,k);
  h+='<div class="offer"><h3>'+d.name+'</h3><p>'+d.desc+'</p>'+row('Public review cost',policyMoney(d.cost))+row('Import motor discount',pct((1-d.discount)*100))+row('Secondary capacity during shared outage',pct(d.secondaryRate*100))+
   (q.blocked?note(q.blocked):primary('corpdecision-'+k,d.name+' · '+policyMoney(q.cost)))+'</div>';
 });
 if(c.decision!==null)h+='<div class="farm-alert '+(p.shared&&c.decision===1?'danger':'')+'"><b>'+(p.stress?'Continuity stress event active':p.active?'Review effective':'Review underway')+'</b><span>'+(p.shared?'Both contracted plants have the same owner. Safeguards can limit shared failure, but do not restore separate ownership.':f.strategy===2?'The OEM-owned local line is outside the proposed merger.':'Contracted primary and secondary ownership remain separate when dual sourcing is active.')+'</span></div>';
 h+=primary('corpreplay','Compare merger decisions')+sub('farm','Return to farm supply');
 modal('corp','gear',reg[id].name+' · Competition authority','Who owns your suppliers?',h,true);
}
function corpReplay(){
 const h='<p>All three cases qualify the same second supplier at the start. The same primary outage and continuity stress event apply. The review is chosen in Q4 2025 and becomes effective two quarters later. This replay does not change your save.</p>'+
 G.corpChoices.map((d,k)=>{const q=G.corpReplay(id,k,false),x=G.corpReplay(id,k,true);return '<div class="offer"><h3>'+d.name+'</h3>'+row('Quiet · OEM net cash gain',corpMoney(q.cash))+row('Stress · OEM net cash gain',corpMoney(x.cash))+row('Public review cost',policyMoney(x.reviewCost))+row('Ownership HHI',int(x.hhi))+row('Missed deliveries',int(x.missed))+row('Machine-quarters down',int(x.downtime))+row('Peak food price index',num(x.price))+'</div>'}).join('')+
 note('Imports get cheaper after approval in this fictional deal. The outcome is not predetermined: in quiet markets the discount helps; during a shared failure concentrated supply can become much more costly. The review cost comes from national funds rather than the OEM ledger.')+
 primary('corp','Return to competition authority');
 modal('corpreplay','chart',reg[id].label+' · Competition laboratory','Same suppliers, different ownership',h,true);
}

function food(){
 const f=player().food,ended=s.q>=s.end,actual=f.last,p=ended&&actual?actual:G.foodForecast(s,id);
 let h='<p>Hydraulic motor supply changes how many farm machines can be repaired or replaced. Delayed fieldwork reduces harvest output and creates food-price pressure.</p>'+
 note('Representative network only. Index 100 = normal crop output or food price; not national CPI, real production or poll data.')+
 '<div class="farm-alert '+(p.price>103?'danger':'')+'"><b>'+(p.price>103?'Food price pressure':p.cropLoss>.1?'Harvest at risk':'Rural markets stable')+'</b><span>'+int(p.down)+' machines forecast down · '+num(p.cropLoss)+' output points lost. Seasonal timing changes how severe downtime becomes.</span></div>'+
 box(row('Public reserve',num(f.reserve)+' points')+row('National program spending',policyMoney(f.spent))+row('Rural confidence',num(f.confidence)+' / 100')+row('Deferred replacement risk',int(f.replacementGap)+' machines'))+
 head(ended?'Final results':'Next quarter forecast')+box(row('Crop output index',num(ended&&actual?actual.output:p.output),(p.output<99?'bad':'good'))+row('Food price index',num(ended&&actual?actual.price:p.price),p.price>103?'bad':'good')+row('Food demand not met',num(ended&&actual?actual.unmet:p.unmet)+' points')+row('Reserve release / imports',num(p.release)+' / '+num(p.imports))+row('Closing public reserve',num(p.reserve)+' points')+row('Rural confidence forecast',num(p.confidence)+' / 100'))+
 (actual?note('Last quarter ('+date(actual.q)+'): crop output index '+num(actual.output)+', food price index '+num(actual.price)+'.'):note('Rural tracking starts '+date(f.started)+'. Earlier quarters are not reconstructed.'));
 if(!ended){
  const actions=[['release','Release strategic reserves','Use up to 5 stock points this quarter. No new public cost, but stock is finite.'],['import','Order emergency food imports','Add up to 6 demand points, restricted by freight. Temporarily reduces shortage but costs public funds.'],['stock','Build reserves','Buy up to 6 stock points for a later disruption. Reserve capacity is 30 points.']];
  h+=head('Public policy response')+note('Choose at most one response each quarter; purchases use the national industrial fund, not OEM cash. Excess emergency imports go into reserves when space permits.');
  actions.forEach(([k,title,desc])=>{const q=G.foodQuote(s,id,k);h+='<div class="offer"><h3>'+title+'</h3><p>'+desc+'</p>'+row('Quantity',num(q.qty)+' points')+row('Public cost',policyMoney(q.cost))+(q.blocked?note(q.blocked):primary('foodaction-'+k,title+' · '+policyMoney(q.cost)))+'</div>'});
  if(f.action)h+=hint('Committed: '+f.action.kind+' '+num(f.action.qty)+' points for this quarter.');
 }
 h+=head('Recorded performance')+box(row('Peak food price index',num(f.peakPrice))+row('Average crop output',f.history.length?num(f.totalOutput/f.history.length):'Not yet recorded')+row('Unmet food demand (cumulative)',num(f.unserved)+' points'))+
 primary('farm','Manage the hydraulic supply chain')+sub('close','Back to economy');
 modal('food','chart',reg[id].name+' · Rural economy','From factory to harvest',h,true);
}

function farmCompare(){
 const rows=G.farmPlans.map((n,k)=>{const q=G.farmReplay(id,k,false),d=G.farmReplay(id,k,true);return [n,corpMoney(q.net),corpMoney(d.net),int(d.missed),int(d.downtime),num(d.foodOutput),num(d.peakFoodPrice),num(d.confidence)]});
 const h='<p>Identical opening stock, cash and orders. Each strategy is chosen immediately and activates only after qualification. Balanced allocation; no emergency air freight. No other market shocks, so the difference isolates the supplier failure.</p>'+
 '<div class="farm-replay">'+rows.map(([name,quiet,stress,missed,down,output,price,confidence])=>'<div class="offer"><h3>'+name+'</h3>'+row('Quiet period · net gain',quiet)+row('Disrupted · net gain',stress)+row('Missed deliveries',missed)+row('Machine-quarters down',down)+row('Average crop output index',output)+row('Peak food price index',price)+row('Ending rural confidence',confidence)+'</div>').join('')+'</div>'+
 note('Twelve quarters from Q1 2025; the failure runs Q3 2026 through Q2 2027. These modeled comparisons do not alter your save. Net gain is after motor purchases, operating costs, service penalties and sourcing investment. Higher resilience is not always the highest cash outcome.')+
 primary('farm','Return to supplier board');
 modal('farmcompare','chart',reg[id].label+' · Strategy laboratory','Same shock, different response',h,true);
}

function projects(){
 const a=player(),p=forecast();
 let h=box(row('Available',money(a.cash),'good')+row('Funding next quarter',money(p.income))+row('Committed so far',money(a.spent)))+
 note('Start up to two projects at once. You pay up front. Cancel to recover the unspent share. Benefits begin at completion.');
 if(a.projects.length)h+=a.projects.map(z=>'<div class="frame"><h3>'+G.plans[z.k][0]+'</h3>'+projectLine(z)+'</div>').join('');
 h+=head('Invest by sector')+G.sectors.map((n,k)=>btn('sector-'+k,'<b>'+sprite(symbols[k])+' '+n+'</b><span>'+G.plans[2*k][0]+' · '+G.plans[2*k+1][0]+'</span>','option')).join('');
 modal('projects','gear',reg[id].label+' · '+a.projects.length+' of 2 crews busy','Industrial projects',h);
}
function choices(key,labels,active){return '<div class="choices">'+labels.map((l,i)=>btn(key+'-'+i,l,'choice '+(active===i?'selected':''))).join('')+'</div>'}
function policy(){
 const a=player(),p=forecast();
 let h='<p>Set import duties and decide which factories get power first. The market reacts immediately.</p>'+head('Import tariff')+
 choices('duty',G.tariffs.map((v,i)=>v+'%'),a.policy)+
 '<p><b class="gold">'+G.policies[a.policy]+'</b> · '+['Lower input costs, greater competition for local producers.','A moderate preference for domestic production, with higher costs for imported parts.','Strong local preference. The other two economies add an 11% retaliatory duty on your exports.'][a.policy]+'</p>'+
 head('Power priority')+choices('priority',['Even','Steel','Cells','Vehicles'],a.priority)+
 note('When power runs short, priority gives one sector 1.8 times its normal weight during allocation. Surplus goes to the others.')+
 box(row('Output index',num(p.index))+row('Home supply',pct(p.home))+row('Annual trade balance',money(p.net))+row('Available power',num(p.available)+' TWh')+row('Target load',num(p.load)+' TWh',p.load>p.available?'bad':'good'))+
 primary('close','Done')+sub('trade','Review trade routes');
 modal('policy','steel',reg[id].label+' · Industrial policy','Trade and power',h);
}
function trade(){
 const k=tradeGood,m=G.clear(s),market=m.markets[k],p=m[id],unit=units[k];
 let h=choices('goods',G.goods,k)+note('Annual flows in '+['million tonnes','gigawatt-hours','millions of vehicles'][k]+'. Other markets include the rest of the world.')+
 table(['Partner','Imports','Exports'],others.map((l,j)=>[l,num(market.grid[j][id],2),num(market.grid[id][j],2)]).filter((v,j)=>j!==id))+
 box(row('Annual production',num(p.production[k],2)+' '+unit)+row('Demand at home',num(market.demand[id],2)+' '+unit)+row('Made and sold at home',num(market.grid[id][id],2)+' '+unit)+row('Demand met, incl. imports',pct(p.coverage[k])))+
 head('All three goods')+box(row('Annual exports',money(p.exportValue))+row('Annual imports',money(p.importValue))+row('Trade balance',money(p.net),p.net>=0?'good':'bad'))+
 note('Factory-gate values exclude tariffs and freight. This covers the three simulated goods only.')+btn('motormarket','Global hydraulic motor exchange')+primary('policy','Trade policy')+sub('compare','Compare economies');
 modal('trade','port',reg[id].name,'Trade routes',h);
}
function graph(m){
 const key=['index','home','net'][statMode],h=s.history.slice(0,s.q).concat([m]);
 if(h.length<2)return note('Advance one quarter to start the trend chart.');
 const all=h.flat().map(x=>x[key]);
 const lower=Math.floor(Math.min(...all)/10)*10-5,upper=Math.ceil(Math.max(...all)/10)*10+5;
 const X=n=>58+490*n/Math.max(1,h.length-1),Y=n=>18+132*(upper-n)/(upper-lower);
 let pic='';
 for(let n=0;n<=2;n++){
  const y=18+n*66;pic+='<path d="M58 '+y+'H548" stroke="#374f6e"/><text x="52" text-anchor="end" fill="#acc5da" font-size="15" y="'+(y+5)+'">'+int(upper-(upper-lower)*n/2)+'</text>';
 }
 for(let i=0;i<3;i++){
  const color=swatches[i],pts=h.map((z,n)=>X(n)+','+Y(z[i][key])).join(' ');
  pic+='<polyline fill="none" stroke="'+color+'" stroke-width="3" stroke-linejoin="round" points="'+pts+'"/><circle fill="'+color+'" cx="548" cy="'+Y(m[i][key])+'" r="4"/>';
 }
 return '<svg class="chart" viewBox="0 0 570 188" role="img" aria-label="Quarterly trends since the start">'+pic+'<text x="58" y="175" fill="#acc5da" font-size="15">Start</text><text x="548" y="175" text-anchor="end" fill="#acc5da" font-size="15">Current</text></svg><div class="legend">'+reg.map((r,i)=>'<span style="color:'+swatches[i]+'">● '+r.label+'</span>').join('')+'</div>';
}
function compare(){
 const m=G.clear(s);
 const h=choices('stat',['Output','Home %','Trade $B'],statMode)+graph(m)+
 table(['Annual rate','U.S.','China','EU-27'],[['Output index',...m.map(p=>num(p.index))],['Home supply',...m.map(p=>pct(p.home))],['Trade ($B)',...m.map(p=>num(p.net))],['Steel (Mt)',...m.map(p=>num(p.production[0]))],['Cells (GWh)',...m.map(p=>int(p.production[1]))],['Vehicles (M)',...m.map(p=>num(p.production[2],2))],['Power ($/MWh)',...m.map(p=>int(p.price))],['Robots / 10K',...m.map(p=>int(p.density))],['Import duty',...m.map(p=>int(p.tariff*100)+'%')]])+
 note('Output starts at 100 for each economy. It measures growth against that economy’s own starting production. Home supply measures local goods sold into domestic demand.')+
 head('Investment activity')+s.states.map((a,i)=>'<div class="log"><b>'+reg[i].label+(i===id?' · You':'')+'</b> &nbsp; '+(a.projects.map(p=>G.plans[p.k][0]+' ('+(p.due-s.q)+'q)').join(', ')||'No active projects')+'</div>').join('')+
 '<div class="buttonline">'+sub('data','2024 data')+sub('trade','Trade routes')+sub('news','Market news')+'</div>';
 modal('compare','chart',date(Math.min(s.q,39)),'World economy',h,true);
}
function goalCards(){
 const goals=G.goals(s);
 const value=(x,u)=>u==='B'?money(x):u==='/MWh'?'$'+num(x):num(x)+u;
 return goals.map(([k,v,t,u,low])=>{
 const good=low?v<=t:v>=t;
 return row(k+(u==='/MWh'?' / MWh':''),value(v,u)+' / '+(low?'≤ ':'')+value(t,u),good?'good':'gold')+progress(low?t/v:v/t);
 }).join('');
}
function goals(){
 if(s.q>=s.end)return finish();
 modal('goals','trophy',reg[id].name+' · 2034 targets',reg[id].goal,
 '<p>'+reg[id].intro+'</p>'+head('Last four quarters')+goalCards()+note('Meet all three goals on average over the final four quarters. Progress uses the available quarters until the first year is complete.')+
 box(row('Time remaining',(s.end-s.q)+' quarters')+row('Industrial funding',money(player().cash))+row('Projects completed',player().lv.reduce((x,y)=>x+y,0)))+
 note('An output index of 120 means 20% growth. Home supply weights the local shares of steel, cells and vehicles. Only traded goods in this model count toward export goals.')+
 primary('projects','Plan investments')+sub('help','How to play'));
}
function finish(){
 const n=G.goals(s).filter(([k,v,t,u,l])=>l?v<=t:v>=t).length;
 const m=G.clear(s),rank=1+m.filter(p=>p.index>m[id].index).length;
 modal('finish','trophy',reg[id].name+' · End of 2034',n===3?'Mission complete':n+' of 3 goals met',
 '<p>'+(n===3?['You rebuilt supply chains in the United States.','China expanded production while keeping export sales and cell utilization up.','Europe brought down power costs while growing domestic supply.'][id]:'The decade has ended. Review the final averages to see where your economy fell short.')+'</p>'+
 head('Final four-quarter averages')+goalCards()+box(row('Growth rank',rank+' of 3')+row('Total investment',money(player().spent))+row('Completed projects',player().lv.reduce((x,y)=>x+y,0)))+
 primary('compare','Compare economies')+btn('farm','Farm supply results')+btn('food','Rural economy results')+btn('switch','Choose economy')+btn('reset','Play again'));
}
function news(){
 const ev=G.shock(s);
 const h='<p>'+ev.desc+'</p>'+head('Economic conditions')+box(row('Target power load',num(forecast().load)+' TWh')+row('Power available',num(forecast().available)+' TWh')+row('Tariff on imports',int(forecast().tariff*100)+'%'))+
 head('Recent developments')+(s.logs.length?s.logs.slice(-12).reverse().map(z=>'<div class="log"><b>'+date(Math.min(39,z.q))+' · '+(z.i<0?'World':others[z.i])+'</b> &nbsp; '+z.text+'</div>').join(''):note('The simulation begins in stable conditions. Projects and economic shocks will appear here.'))+primary('compare','World economy');
 modal('news','calendar',date(Math.min(39,s.q))+' · Markets',ev.title,h);
}
function data(){
 const source=(u,k,d)=>'<span class="source"><a href="'+u+'" rel="noopener noreferrer" target="_blank">'+k+'</a>'+d+'</span>';
 const links=source('https://data.worldbank.org/indicator/NV.IND.MANF.CD?locations=US-CN-EU','World Bank','Manufacturing value added in current U.S. dollars. Rounded values from the 2024 WDI series.')+
 source('https://worldsteel.org/media/press-releases/2025/december-2024-crude-steel-production-and-2024-global-totals/','World Steel Association','Crude steel output in the January 2025 release.')+
 source('https://www.energyinst.org/__data/assets/pdf_file/0007/1658077/Statistical-Review-of-World-Energy.pdf#page=55','Energy Institute','2025 Statistical Review, gross electricity generated in 2024.')+
 source('https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52025DC0074','European Commission','Industrial electricity price comparison. We apply a simplified two-to-one starting ratio to electricity alone.')+
 source('https://ifr.org/ifr-press-releases/news/robot-density-surges-in-europe-asia-and-americas','IFR robot density','Operational industrial robots per 10,000 manufacturing employees, including updated Chinese employment data.')+
 source('https://ifr.org/img/worldrobotics/Executive_Summary_WR_2025_Industrial_Robots.pdf#page=5','IFR installations','New industrial robots installed in 2024.')+
 source('https://oica.net/wp-content/uploads/2025/10/By-country-region-2024.pdf','OICA','Vehicles reported for all categories. EU-27 is EU plus UK less UK. Some European commercial vehicles are missing.')+
 source('https://www.steel.org/2025/01/steel-imports-up-2-5-in-2024/','American Iron and Steel Institute','U.S. steel suppliers in 2024. The simulation favors established routes to suppliers outside the three economies.')+
 source('https://apps.bea.gov/scb/in-focus/gsc/2025/0725-automotive-vehicles.htm','U.S. Bureau of Economic Analysis','Automotive trade partners, including vehicles, parts and engines. Sourcing weights are game assumptions.')+
 source('https://www.iea.org/reports/global-ev-outlook-2025/electric-vehicle-batteries','International Energy Agency','Global EV Outlook 2025. China held about 85% of world cell manufacturing capacity. U.S. capacity exceeded the EU’s.')+
 source('https://iea.blob.core.windows.net/assets/ef5e9b70-3374-4caa-ba9d-19c72253bfc4/GlobalCriticalMineralsOutlook2025.pdf#page=52','IEA capacity chart','Global Critical Minerals Outlook 2025, p. 52. Approximate cell capacity is a scenario input.');
 const h='<p>Europe represents the European Union’s 27 members. China covers mainland production. The rest of the world trades with all three.</p>'+
 head('2024 reference data')+
 table(['Measure','U.S.','China','EU-27'],[['MVA ($T)',...reg.map(r=>num(r.mva/1000,2))],['Steel (Mt)',...reg.map(r=>num(r.steel))],['Power (TWh)',...reg.map(r=>int(r.power))],['Vehicles (M)',...reg.map(r=>num(r.auto,2))],['Robots / 10K',...reg.map(r=>int(r.robots))],['New robots',...reg.map(r=>int(r.installs))]])+
 note('MVA is manufacturing value added. Production measures are annual flows. They anchor plant size. The first simulated quarter clears a new market, so it can differ from 2024.')+
 head('Starting assumptions')+
 table(['Measure','U.S.','China','EU-27'],[['Cells (GWh/yr)',...reg.map(r=>int(r.cells))],['Power ($/MWh)',...reg.map(r=>int(r.price))],['EV mix',...reg.map(r=>pct(r.ev*100))],['EV share gain/yr','2.4 pp','3.8 pp','3.2 pp'],['Grid growth',...reg.map(r=>pct(r.gen))],['Robot growth',...reg.map(r=>pct(r.robotGrowth*100))]])+
 note('The cell figures approximate installed capacity. EV share gains use percentage points per year. Prices are scenario dollars. The electric mix, trend rates, demand, costs, project timing and budgets are game assumptions. The simulation runs an alternative decade from 2025, without live data or forecasts.')+
 disclosure('Production and funding','<p>To estimate effective capacity from historical output, the model assumes steel utilization of 96%, 88% and 93% for the U.S., China and EU. For vehicles it uses 98%, 89% and 95%. These game settings account for downtime. Robot density grows at the modeled rates. Extra robots and technician training raise usable output. Production growth weights steel 28%, cells 22% and vehicles 50%.</p><p>The industrial fund starts at 1.2% of manufacturing value added. Quarterly replenishment starts near 0.2% and responds to output and utilization. The fund represents combined investment, separate from trade cash flows.</p>')+
 disclosure('Supply chains and trade','<p>Each vehicle uses 1.04 tonnes of steel. Modeled electric vehicles use a 54 kWh battery. Storage and other steel customers also compete for goods. Only a portion of grid output is available to these industries.</p><p>Producers reserve a share for home buyers. Remaining orders compete on delivered cost, freight, tariff, existing trading ties and spare capacity. Bilateral weights approximate market access and regional sourcing. Imports and exports are counted on both sides of each route. Home supply weights local fulfillment of steel demand 34%, cells 25% and vehicles 41%.</p>')+
 disclosure('What the model leaves out','<p>Internal EU trade counts as domestic. Outside markets are pooled. The model omits exchange rates, individual firms, differences between grades of steel and batteries, financial markets, regional grid topology and many industries. Annual shocks are fictional.</p>')+
 head('Farm equipment context')+note('AEM and CEMA give real market context but measure different territories and categories. Neither is used as a national OEM forecast. The representative companies, order sizes, costs, hydraulic sourcing ratios, qualification times and disruption are fictional scenario parameters; not measured country-level supplier shares.')+source('https://newsroom.aem.org/us-sales-of-ag-tractors-and-combines-decline-in-close-out-of-2024/','AEM','2024 U.S. tractor and combine sales context.')+source('https://www.cema-agri.org/publications/31-press-releases-publications/1091-european-tractor-registrations-at-10-year-low-in-2024','CEMA','2024 European agricultural tractor registrations; includes some non-EU markets.')+head('Food market context')+note('The crop output, food price and rural confidence indices are synthetic network indicators, not national GDP, consumer price inflation or polling. Seasonal weights, price pass-through, reserve amounts, program costs and approval response are game parameters.')+source('https://www.fao.org/sustainable-agricultural-mechanization/overview/en','FAO','Mechanization supports timely planting, harvest and supply-chain operations.')+source('https://cropcalendar.apps.fao.org/','FAO Crop Calendar','Planting and harvest timing varies by crop and agroecological zone.')+source('https://ers.usda.gov/data-products/ag-and-food-statistics-charting-the-essentials/food-prices-and-spending','USDA ERS','Food prices include substantial processing, transportation and retail costs, as well as farm inputs.')+head('Corporate ownership context')+note('Merger decisions are fictional, not legal advice or predictions. The ownership concentration score applies only to the example OEM’s contracted supply capacity, not a defined antitrust market. Discounts, public spending, timing and correlated downtime assumptions are game parameters.')+source('https://www.justice.gov/atr/herfindahl-hirschman-index','U.S. DOJ','HHI is the sum of squared shares; here the arithmetic is adapted to contracted capacity by parent company.')+source('https://www.oecd.org/en/topics/supply-chain-interdependencies.html','OECD','Supply concentration and dependencies create exposure to disruption.')+head('Global motor exchange')+note('Three hypothetical origin hubs and three farm OEMs compete with pooled other manufacturers. Capacity, trade relationships, surges, bid weights, unit prices and the 800-unit air-freight pool are assumptions. No measured hydraulic motor tonnage or firm-level market share is implied. The earlier sourcing and ownership laboratories isolate their mechanisms, without merchant-market competition.')+source('https://unctad.org/publication/review-maritime-transport-2024','UN Trade and Development','Shipping disruptions reroute vessels and raise freight costs.')+source('https://comtradeplus.un.org/en/trade-statistics','UN Comtrade','Official bilateral trade statistics; future calibration source, not used for these fictional motor volumes.')+head('Sources')+links;
 modal('data','chart','Historical reference · Game model','Data & assumptions',h,true);
}
function help(){
 modal('help','works','Reindustrialize America','How to play',
 '<p>Run one economy for 40 quarters. The other two invest and adjust tariffs as you play. Each economy has its own goals and its own save.</p>'+
 head('Start a project')+'<p>Choose a facility on the map. You can run two projects at once. Compare their cost, completion time and estimated effect under today’s market conditions.</p>'+
 head('Let time run')+'<p>Press play to run continuously, or use Next Qtr to advance once. The speed control cycles between 1×, 2× and 4×. Opening a panel pauses time.</p>'+
 head('Hydraulic motors')+'<p>Open Farm to choose sourcing, allocate motors between new builds and repairs, and compare strategies against a fictional supplier outage. Corporate cash stays separate from national investment.</p>'+head('Watch the market')+'<p>Trade shows where goods go. World compares performance. Use Policy to change tariffs or ration power when demand exceeds supply. The trophy tracks the goals you need to meet in 2034.</p>'+
 note('Tap the flag to switch economies. Space toggles time on a keyboard. Keys 1–5 open sectors. Progress is saved in this browser.')+
 primary('close',s?'Back to simulation':'Choose economy')+sub('data','Data and assumptions'));
}
function menu(){
 modal('menu','gear',date(Math.min(39,s.q))+' · '+reg[id].name,'Simulation menu',
 note(canSave?'Progress is saved in this browser. Each economy has its own campaign.':'Storage is unavailable. Keep this tab open to keep playing.')+
 primary('close','Back to simulation')+btn('help','How to play')+btn('switch','Switch economy')+btn('data','Data and assumptions')+btn('sound',audio?'Sound on':'Sound off')+btn('motion',quiet?'Animation off':'Animation on')+btn('reset','Restart economy')+btn('town','Riverbend campaign'));
}
function switcher(){
 if(s.q===s.end){lobby();return}
 modal('switch','works','Current game · '+reg[id].name,'Switch economy',
 '<p>Each economy runs in its own timeline. Return to this game by choosing '+reg[id].name+' from the start screen.</p>'+
 primary('lobby','Choose economy')+btn('close','Cancel'));
}
function act(action){
 const [a,b]=action.split('-'),i=Number(b);
 if(!['sound','step','fund','auto'].includes(a))sfx.play('tap');
 switch(a){
  case 'choose':enter(i);break;
  case 'close':close();break;
  case 'help':help();break;
  case 'data':data();break;
  case 'menu':menu();break;
  case 'switch':switcher();break;
  case 'lobby':lobby();break;
  case 'town':location.href='riverbend.html';break;
  case 'reset':modal('reset','gear','New simulation','Restart '+reg[id].label+'?', '<p>This replaces only your '+reg[id].name+' save and reshuffles the economic events.</p>'+primary('restart','Restart')+btn('close','Keep playing'));break;
  case 'restart':enter(id,true);break;
  case 'sound':audio=sfx.enable(!audio);if(s){draw();if(screen==='menu')menu();else message(audio?'Sound on':'Sound off')}else lobby();break;
  case 'motion':quiet=!quiet;animate();menu();break;
  case 'speed':rate=(rate+1)%3;if(timer){pause();run()}else renderDock();break;
  case 'auto':run();break;
  case 'step':pause();tick();break;
  case 'projects':projects();break;
  case 'farm':farm();break;
  case 'farmsource':if(G.farmChoose(s,id,i)){save();draw();farm()}break;
  case 'farmalloc':if(s.q<s.end&&i>=0&&i<3){player().farm.allocation=i;save();draw();farm()}break;
  case 'farmexpedite':if(G.farmExpedite(s,id)){save();draw();farm()}break;
  case 'farmcompare':farmCompare();break;
  case 'food':food();break;
  case 'corp':corp();break;
  case 'motormarket':motorExchange();break;
  case 'motorbid':if(G.motorBid(s,id,i)){save();draw();motorExchange()}break;
  case 'corpdecision':if(G.corpChoose(s,id,i)){save();draw();corp()}break;
  case 'corpreplay':corpReplay();break;
  case 'foodaction':if(G.foodChoose(s,id,b)){save();draw();food()}break;
  case 'sector':sector(i);break;
  case 'fund':if(s.q+G.quote(s,id,i).duration<=s.end&&G.build(s,id,i)){save();close();draw();sfx.play('build');message(G.plans[i][0]+' started')}break;
  case 'cancel':if(G.cancel(s,id,i)){save();draw();projects()}break;
  case 'policy':policy();break;
  case 'priority':case 'duty':if(s.q<s.end){player()[a==='duty'?'policy':'priority']=i;save();draw();policy()}else finish();break;
  case 'trade':trade();break;
  case 'goods':tradeGood=i;trade();break;
  case 'compare':compare();break;
  case 'stat':statMode=i;compare();break;
  case 'goals':goals();break;
  case 'news':news();break;
  case 'finish':finish();break;
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)act(b.dataset.a)});
dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
document.addEventListener('keydown',e=>{
 if(dlg.open||!s||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(e.code==='Space'&&(document.activeElement.tagName!=='BUTTON'||!document.activeElement.matches(':focus-visible'))){e.preventDefault();run()}
 else if(/^[1-5]$/.test(e.key))sector(Number(e.key)-1);
 else if(e.key==='6')farm();
 else if(e.key==='Escape')menu();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
mobile.addEventListener('change',()=>{if(s)draw()});
lobby();
})();
