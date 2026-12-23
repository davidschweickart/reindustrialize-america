(function(){
'use strict';
const G=HydraulicCase,root=document.getElementById('casegame'),sum=a=>a.reduce((x,y)=>x+y,0);
const num=x=>Number(x).toLocaleString('en-US',{maximumFractionDigits:0}),dec=x=>Number(x).toFixed(2),money=x=>(x<0?'−':'')+'$'+dec(Math.abs(x))+'M';
let state=null,view='lobby',reset=false,saveOK=true;
const key=k=>'rai.case.danfoss.1.'+k;
const time=q=>{let n=q+2;return 'Q'+(n%4+1)+' '+(2021+Math.floor(n/4));};
function saved(k){try{const s=JSON.parse(localStorage.getItem(key(k)));if(s?.version===1&&s.path===k&&Number.isInteger(s.q)&&s.q>=0&&s.q<=12&&s.history?.length===s.q&&s.stock?.length===2&&s.repair?.length===3&&s.totals?.missedBy?.length===3){G.forecast(s);return G.upgrade(s)}}catch{}return null}
function save(){try{localStorage.setItem(key(state.path),JSON.stringify(state));saveOK=true}catch{saveOK=false}}
const button=(a,t,cl='')=>'<button type="button" data-act="'+a+'" class="'+cl+'">'+t+'</button>';
const metric=(k,v,cl='')=>'<div class="metric"><span>'+k+'</span><b class="'+cl+'">'+v+'</b></div>';
const stat=(k,v,cl='')=>'<div class="stat"><span>'+k+'</span><strong class="'+cl+'">'+v+'</strong></div>';
const table=(cols,rows)=>'<div class="tablewrap"><table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function lobby(){
 view='lobby';state=null;reset=false;
 root.innerHTML='<div class="choices">'+G.policies.map((p,i)=>{const s=saved(i);return '<article class="card"><span class="tag">'+p.tag+'</span><h3>'+p.name+'</h3><p>'+p.description+'</p>'+button('choose-'+i,s?(s.q>=s.end?'Review completed run':'Resume '+time(s.q)):'Start this path','primary')+'</article>';}).join('')+'</div><div class="toolbar">'+button('compare','Compare all three paths')+'</div>';
}
function enter(k){state=saved(k)||G.fresh(k);view='game';reset=false;save();draw()}
const dollars=x=>(x<0?'−':'')+'$'+num(Math.abs(x)*1e6);
function impactPanel(s,r,end){
 const d=end?r.impact:G.downstream(s,r);
 if(!d)return '<h3>Downstream impact ledger</h3><p class="notice">This completed run predates the stakeholder ledger. Original results are preserved; restart this path to collect detailed impacts.</p>';
 const rows=d.rows,all=k=>sum(rows.map(x=>x[k])),season=['Winter','Spring planting','Summer fieldwork','Fall harvest'][d.season];
 let h='<section class="impact" aria-label="Stakeholder impact"><div class="tag">Downstream impact · '+(end?'last quarter':'next quarter')+'</div><h3>Who feels the shortage?</h3><div class="chain"><span>Hydraulic parts</span><i>→</i><span>OEM assembly</span><i>→</i><span>Dealers &amp; repair</span><i>→</i><span>Equipment owners</span><i>→</i><span>End customers</span></div>'+
 '<div class="grid"><article class="card"><h3>Equipment manufacturers (OEMs)</h3>'+metric('Machines not delivered',num(sum(r.missed)))+metric('Deferred contribution proxy',dollars(all('oemDeferred')))+metric('Component price change absorbed',dollars(all('oemDelta')))+'<p class="small">Unfinished equipment ties up capacity and postpones customer delivery.</p></article>'+
 '<article class="card"><h3>Dealers &amp; service shops</h3>'+metric('Open repair orders',num(sum(r.backlog.flat())))+metric('Deferred service margin proxy',dollars(all('dealerDeferred')))+metric('Parts price change absorbed',dollars(all('dealerDelta')))+metric('Substitute rental days',num(d.covered))+'<p class="small">Backordered components reduce work completed; substitutes do not repair broken machines.</p></article></div>'+
 '<div class="grid three">'+G.stakeholders.map((x,i)=>{const v=rows[i];return '<article class="card"><h3>'+x.name+'</h3><p class="small">'+(i===0?season:'Illustrative operating workload')+'</p>'+metric('New equipment missed',num(r.missed[i]))+metric('Machines awaiting repair',num(sum(r.backlog[i])))+metric('Exposed workdays',num(v.exposure))+metric('Covered by substitute',num(v.covered),'good')+metric(x.activity,num(v.work),v.work?'bad':'')+metric('Work disruption value proxy',dollars(v.loss),v.loss?'bad':'')+metric('Buyer component price change',dollars(v.buyerDelta))+'</article>'}).join('')+'</div>'+
 '<p class="small">End customers: delayed fieldwork may affect crop timing, delayed crew-days may postpone project completion, and delayed service jobs may interrupt other businesses. These indicators are not crop yield, food prices, construction inflation, or measured losses. Deferred margins and buyer price transfers must not be added to disruption values as total damages.</p>'+
 metric('Sponsored rental expense (network cash)',dollars(d.rentalCost))+
 '<h3>Cumulative stakeholder ledger</h3><p class="small">Tracks executed quarters '+(s.impact.start+1)+' onward only. Earlier saved quarters remain unchanged. Exposure is a workload proxy; missed new machines and open repairs can recur.</p>'+
 table(['Stakeholder','Workdays unserved','Workload delayed','Disruption value proxy','Buyer price change'],G.stakeholders.map((x,i)=>{const v=s.impact.totals[i];return [x.name,num(v.unserved),num(v.work)+' '+x.activity.toLowerCase().replace(' delayed','').replace(' disrupted',''),dollars(v.loss),dollars(v.buyerDelta)]}))+'</section>';
 return h;
}
function recoveryPanel(s,r,end){
 const ledger=end?s.recovery:G.recoveryForecast(s,G.downstream(s,r));
 if(!ledger?.last)return '<section class="impact" aria-label="Recovery queue"><h3>Catch-up versus missed work</h3><p class="notice">This completed save predates the task queue. Existing results are preserved; restart a path to collect these outcomes.</p></section>';
 const q=ledger.last.q,a=ledger.last,total=G.recoverySummary(ledger),farm=ledger.tasks.filter(x=>x.kind==='farm'&&(x.open===q||x.due===q)),jobs=ledger.tasks.filter(x=>x.kind==='construction'&&(x.open===q||x.due===q)),acres=G.recoveryRules.acresPerDay;
 const taskDate=t=>'<p class="small">'+time(t.open)+' to '+time(t.due)+' · '+(t.closed?'deadline settled':'still open')+'</p>';
 const farmCards=farm.map(t=>'<article class="card"><h3>'+t.name+'</h3>'+taskDate(t)+metric('Planned acres',num(t.planned*acres))+metric('Planted on time',num(t.onTime*acres),'good')+metric('Caught up in the window',num(t.recovered*acres),'good')+metric('Still awaiting planting',num(t.waiting*acres))+metric('Missed planting window',num(t.missed*acres),t.missed?'bad':'')+'</article>').join('');
 const branch=(b,label,closed)=>'<h4>'+label+'</h4>'+metric('Disrupted crew-days',num(b.lost))+metric('Rental relief at start',num(b.rentalAtStart))+metric('Caught up later',num(b.recovered-b.rentalAtStart),'good')+metric('Usable schedule buffer',num(b.buffer))+metric('Buffer used at due date',num(b.buffered))+metric('Unrecovered disruption before buffer',num(b.lost-b.recovered)) + (closed?metric('Branch delay at due date',num(b.slip),b.slip?'bad':'good'):'');
 const constructionCards=jobs.map(t=>'<article class="card"><h3>'+t.name+'</h3>'+taskDate(t)+branch(t.critical,'Critical activity',t.closed)+branch(t.parallel,'Parallel activity',t.closed)+metric('Modeled milestone slip',t.closed?num(t.slip)+' days':'Not due yet',t.slip?'bad':'')+'<p class="small">The longer branch overrun controls the milestone; the two delays are not added.</p></article>').join('');
 return '<section class="impact recovery" aria-label="Recovery queue"><div class="tag">Task-level simulation · '+(end?'last quarter results':'quarter forecast')+'</div><h3>Catch-up versus missed work</h3><p class="small">Sampled planting blocks and construction projects retain their identities. These tasks represent 10% of overall sector exposure. The same open repair cannot create another copy of an unfinished task. These are fictional workload samples, not actual historical outcomes.</p>'+
 '<div class="stats">'+stat('Acre-seasons recovered',num(total.recoveredAcres),'good')+stat('Acre-seasons missed',num(total.missedAcres),total.missedAcres?'bad':'')+stat('Milestones late',num(total.projectsLate)+' / '+num(total.projectCount-total.projectsPending),total.projectsLate?'bad':'')+stat('Longest milestone slip',num(total.maxSlip)+' days',total.maxSlip?'bad':'')+'</div>'+
 '<p>Planting: '+num(a.caughtUpAcres)+' acres caught up and '+num(a.missedAcres)+' acres missed this quarter. Construction: '+num(a.closedProjects)+' milestone(s) due, '+num(a.projectSlip)+' modeled days of slip.</p><div class="grid">'+(farmCards||'<article class="card"><h3>Planting queue</h3><p>No planting block opens or closes this quarter.</p></article>')+(constructionCards||'<article class="card"><h3>Construction queue</h3><p>No tracked milestone begins or is due this quarter.</p></article>')+'</div>'+
 '<p class="small">This sample uses '+num(a.rentalUsed[0])+' farm and '+num(a.rentalUsed[1])+' construction rental days from the same stakeholder coverage, plus '+num(a.spareUsed[0])+' and '+num(a.spareUsed[1])+' modeled spare catch-up days, respectively. No second rental charge.</p>'+
 '<h3>'+(end?'Campaign totals':'Projected totals after this decision')+'</h3>'+metric('Planned acre-seasons',num(total.plannedAcres))+metric('Planted on time',num(total.onTimeAcres))+metric('Caught up within the window',num(total.recoveredAcres))+metric('Still awaiting planting',num(total.waitingAcres))+metric('Missed planting windows',num(total.missedAcres),total.missedAcres?'bad':'')+metric('Projects awaiting milestones',num(total.projectsPending))+metric('Sum of modeled project slips (not economy-wide delay)',num(total.projectSlipDays)+' days')+
 '<p class="small">Task ledger begins '+time(ledger.start)+'. Repeated sector exposure remains in the separate stakeholder ledger; never add this sample to its workdays, deferred margins or disruption value.</p></section>';
}
function draw(){
 if(!state)return lobby();view='game';const s=state,p=G.policies[s.path],end=s.q>=s.end,r=end&&s.last?s.last:G.forecast(s);
 const stats='<div class="stats">'+stat('Network cash',money(s.cash),s.cash>=0?'good':'bad')+stat('Delivered to date',num(s.totals.shipped))+stat('Missed deliveries',num(s.totals.missed),s.totals.missed?'bad':'')+stat('Machine-quarters down',num(s.totals.downtime),s.totals.downtime?'bad':'')+'</div>';
 let h='<div class="tag">'+p.tag+'</div><h3>'+p.name+' · '+(end?'Completed':time(s.q)+' · Quarter '+(s.q+1)+'/12')+'</h3>'+stats+
 '<div class="event"><strong>'+(end?'Final results':r.event.title)+'</strong>'+(end?'The illustrative 12-quarter run is complete.':r.event.detail)+'</div>'+
 (end?'':'<h3>Next quarter operating forecast</h3>')+'<div class="grid">'+G.products.map((name,k)=>'<article class="card"><h3>'+name+'</h3>'+metric('Opening inventory',num(end?r.available[k]-sum(r.receipts[k]):s.stock[k]))+metric('Supplier capacity',num(sum(r.capacities[k])))+metric('Incumbent A / B / others / new',r.capacities[k].map(num).join(' / '))+metric('Receipts',num(sum(r.receipts[k])))+metric('Unit price (simulated)','$'+num(r.unit[k]))+metric('Closing inventory',num(r.inventory[k]))+'</article>').join('')+'</div>'+
 '<h3>Downstream network · '+(end?'last quarter':'forecast')+'</h3>'+table(['Sector','Delivered / orders','Repairs done','Machines down'],G.sectors.map((x,i)=>[x.name,num(r.shipped[i])+' / '+num(r.orders[i]),num(sum(r.fixed[i])),num(sum(r.backlog[i]))]))+
 metric('New machines missed',num(sum(r.missed)),sum(r.missed)?'bad':'good')+metric('Parts purchasing',money(r.partsSpend))+metric('Service disruption cost proxy',money(r.runningLoss))+metric('Operating cash change',money(r.operations-(end?0:G.downstream(s,r).rentalCost)),r.operations<0?'bad':'good')+recoveryPanel(s,r,end)+impactPanel(s,r,end);
 if(!end){
  h+='<h3>Decide who pays and who keeps working</h3><div class="grid"><article class="card"><h3>Component price policy</h3><p>Share changes in component cost across OEMs, dealers and equipment buyers. Transfers do not create a second economic cost.</p>'+['absorb','share','pass'].map((k,i)=>button('pass-'+k,['OEMs & dealers absorb','Split 50/50 with buyers','Pass all through to buyers'][i],s.impact.pass===k?'selected':'')).join('')+'</article><article class="card"><h3>Sponsor substitute equipment</h3><p>24 substitute machines × 10 workdays each per quarter. Network pays rental cost, while original repair remains open. Compare the recovery forecast above when choosing which sector gets the scarce days.</p>'+['none','farm','construction','industrial','balanced'].map((k,i)=>button('rental-'+k,['No rental subsidy','Farmers first','Contractors first','Field service first','Share across sectors'][i],s.impact.rental===k?'selected':'')).join('')+'</article></div>';
  const q=G.quote(s,'qualify'),t=G.quote(s,'support');
  h+='<h3>Make this quarter’s decisions</h3><div class="grid"><article class="card"><h3>Inventory target</h3><p>Higher reserve stock buys resilience at a cash and carrying-cost penalty.</p>'+button('reserve-0','Lean · 0.24 quarter',s.reserve===0?'selected':'')+button('reserve-1','Buffer · 0.70 quarter',s.reserve===1?'selected':'')+'</article>'+
  '<article class="card"><h3>Allocate critical parts</h3><p>Production needs every part in its assumed bill of materials. Repairs need a single component.</p>'+['balanced','repair','build'].map((k,i)=>button('priority-'+k,['Balanced demand','Service first','New equipment first'][i],s.priority===k?'selected':'')).join('')+'</article>'+
  '<article class="card"><h3>Qualify independent capacity</h3><p>Cost '+money(q.cost)+'. New capacity starts three quarters after commitment.</p>'+(s.qualifyDue!==null?'<p class="small">'+(s.q>=s.qualifyDue?'Qualified alternate active':'Active '+time(s.qualifyDue))+'</p>':q.reason?'<p class="small">'+q.reason+'</p>':button('invest-qualify','Commit '+money(q.cost),'primary'))+'</article>'+
  '<article class="card"><h3>Transition support</h3><p>Remedy path only. An illustrative '+money(t.cost)+' buyer-network program improves the modeled independent line ramp.</p>'+(s.supported?'<p class="good">Support committed</p>':t.reason?'<p class="small">'+t.reason+'</p>':button('invest-support','Fund transition '+money(t.cost),'primary'))+'</article></div>';
 }
 h+='<h3>Cumulative impact in this scenario</h3>'+table(['Sector','Missed deliveries','Machine-quarters down'],G.sectors.map((x,i)=>[x.name,num(s.totals.missedBy[i]),num(s.totals.downBy[i])]))+
 metric('Repairs completed',num(s.totals.repaired))+metric('Total parts spending',money(s.totals.partsSpend))+metric('Qualification/transition investment',money(s.investment))+metric('Net network cash gain',money(s.cash-12))+
 (s.q?'<p class="small">Last recorded quarter: '+time(s.last.q)+'. The simulation does not estimate actual marketwide damages.</p>':'')+
 '<div class="toolbar">'+button('compare','Compare all paths')+button('lobby','Choose different scenario')+button('reset','Restart only this path')+'</div>'+
 (reset?'<p class="notice">Replace only this illustrative run? Other historical paths and the main game are unchanged.</p><div class="toolbar">'+button('confirmreset','Confirm restart')+button('cancelreset','Keep run','primary')+'</div>':'')+
 '<div class="sticky"><span>'+(saveOK?'Saved in this browser':'Local save unavailable')+'</span>'+(end?button('compare','See comparison','primary'):button('next','Advance quarter','primary'))+'</div>';
 root.innerHTML=h;
}
function comparison(){
 view='compare';const rows=G.policies.map((p,i)=>{const quiet=G.compare(i,true),stress=G.compare(i,false);return '<article class="card"><span class="tag">'+p.tag+'</span><h3>'+p.name+'</h3>'+metric('Quiet net cash gain',money(quiet.cash))+metric('Stress net cash gain',money(stress.cash))+metric('Machines delivered',num(stress.shipped))+metric('Missed new deliveries',num(stress.missed))+metric('Machine-quarters down',num(stress.downtime))+metric('Avg. orbital motor price','$'+num(stress.avgUnit[0]))+metric('Avg. steering unit price','$'+num(stress.avgUnit[1]))+metric('Farm acres delayed',num(stress.impact[0].work))+metric('Construction crew-days disrupted',num(stress.impact[1].work))+metric('Service jobs delayed',num(stress.impact[2].work))+metric('Operator disruption value proxy',dollars(sum(stress.impact.map(x=>x.loss))))+metric('Acre-seasons missed planting window',num(stress.recovery.missedAcres))+metric('Acre-seasons caught up',num(stress.recovery.recoveredAcres))+metric('Sample milestones late',num(stress.recovery.projectsLate))+metric('Longest modeled milestone slip',num(stress.recovery.maxSlip)+' days')+'</article>'});
 root.innerHTML='<h3>Same stress, three policy paths</h3><p>All paths start with the same opening stock and cash, balanced allocation, lean reserves and no additional qualification or support. The quiet run disables disruptions. These are synthetic scenario outputs, not actual Danfoss, Eaton, Interpump or White Drive prices, conduct or losses.</p><div class="choices comparison">'+rows.join('')+'</div><p class="small">A remedy can have transfer costs while preserving independent capacity. A merger can lower costs in quiet conditions yet concentrate failure risk. Actual outcomes depend on the precise assumptions and player decisions; no scenario establishes past or future misconduct.</p><div class="toolbar">'+button(state?'game':'lobby',state?'Resume your scenario':'Choose a scenario','primary')+'</div>';
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b)return;
 const [act,arg]=b.dataset.act.split('-');
 switch(act){
  case 'choose':enter(Number(arg));document.getElementById('play').scrollIntoView({block:'start'});break;
  case 'compare':comparison();document.getElementById('play').scrollIntoView({block:'start'});break;
  case 'lobby':lobby();document.getElementById('play').scrollIntoView({block:'start'});break;
  case 'game':draw();break;
  case 'next':if(state&&G.advance(state)){save();draw();document.getElementById('play').scrollIntoView({block:'start'})}break;
  case 'reserve':if(G.set(state,'reserve',Number(arg))){save();draw()}break;
  case 'pass':case 'rental':if(G.set(state,act,arg)){save();draw()}break;
  case 'priority':if(G.set(state,'priority',arg)){save();draw()}break;
  case 'invest':if(G.invest(state,arg)){save();draw()}break;
  case 'reset':reset=true;draw();break;
  case 'cancelreset':reset=false;draw();break;
  case 'confirmreset':state=G.fresh(state.path);reset=false;save();draw();break;
 }
});
lobby();
})();
