(() => {
'use strict';
const G=Game, $=id=>document.getElementById(id);
const key='riverbend.campaign.1', popup=$('popup'), inside=$('inside');
const money=n=> n<0?'−'+money(-n): n>=1000?'$'+Number((n/1000).toFixed(3))+'M':n?'$'+n+'K':'$0';
const signed=n=>(n>0?'+':'')+money(n);
const num=n=>n.toLocaleString('en-US');
const crew=[['Hank Miller','Plant Manager'],['Ruth Carter','Lead Engineer'],['June Lin','Harbormaster'],['Ed Morgan','Equipment Buyer']];
const face=n=>'<span class="face f'+n+'" aria-hidden="true"></span>';
const person=n=>'<div class="person">'+face(n)+'<div><strong>'+crew[n][0]+'</strong><small>'+crew[n][1]+'</small></div></div>';
let s=G.fresh(),audio=false,screen='',saved=false,timer,lastFocus=null;
try{
 const copy=JSON.parse(localStorage.getItem(key));
 if(copy&&copy.version===1&&copy.history.length<=12&&copy.lv.length===5&&copy.q>=0&&copy.q<12){
  G.calc(copy);s=copy;saved=true;
 }
}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify(s));saved=true;}catch{saved=false;}
}
const forecast=()=>s.finished?s.history.at(-1):G.calc(s);
const cmd=(action,text,kind='action')=>`<button class="${kind}" data-do="${action}">${text}</button>`;
const primary=(action,text)=>cmd(action,text,'action primary');
const square=(action,pic,label)=>`<button data-do="${action}" class="square" title="${label}" aria-label="${label}">${icon(pic)}</button>`;
const option=(action,title,desc)=>cmd(action,'<strong>'+title+'</strong><span>'+desc+'</span>','option');
const sub=(action,text)=>cmd(action,text,'subtle');
const row=(name,value,c='',style='')=>`<div class="row ${style}"><span>${name}</span><b class="${c}">${value}</b></div>`;
const box=h=>'<div class="details">'+h+'</div>';
const hint=t=>'<p class="hint">'+t+'</p>';
const fine=t=>'<p class="fine">'+t+'</p>';
const section=(label,body)=>'<details><summary>'+label+'</summary>'+body+'</details>';
const delta=(x,y,unit='')=>x===y?num(x)+unit:num(x)+unit+' to '+num(y)+unit;
function say(t){
 const bar=$('note');clearTimeout(timer);bar.textContent=t;bar.classList.add('show');
 timer=setTimeout(()=>bar.classList.remove('show'),2500);
}
function advice(f){
 if(s.finished)return [0,G.totals(s).won?'We did it. Open the final report to see what we built.':'The campaign is over. Open the report to review our results.'];
 if(s.pending)return [G.events[s.calendar[s.q]].face,'There’s a decision waiting for you before we start this quarter.'];
 if(s.q===0&&s.built<0&&!s.reserve&&!s.ot)return [0,'We need 100 hydraulic motors. Pick a facility to upgrade, then run the quarter.'];
 if(f.cash<0)return [0,'That plan puts us in the red. Undo a project or cancel a temporary expense before shipping.'];
 if(s.built>=0)return [G.sites[s.built].lead,`${G.sites[s.built].name} upgraded. We can ship ${f.units} of ${f.orders} motors for ${signed(f.net)} this quarter.`];
 if(s.effect.down)return [0,'Our furnace is down. Tap the River Port to cover some of the shortfall with U.S. parts.'];
 if(s.effect.block&&f.units<f.orders&&Math.min(f.cap[0],f.cap[1])+f.cap[3]===f.units)return [2,'Imports are on hold. Get U.S. kits at the River Port or expand the mill or machine shop.'];
 if(f.units<f.orders){
   const need=f.cap[2]<=f.cap[4];
   return [need?0:1,`We’re ${f.orders-f.units} motors short. Upgrade the ${need?'Motor Works':'Trade School'} or try overtime at Motor Works.`];
 }
 if(f.foreign>0&&s.q!==11)return [1,`We’re importing ${f.foreign} parts. Try the ${f.cap[0]<=f.cap[1]?'Steel Mill':'Machine Shop'} or qualify U.S. suppliers at the port.`];
 return [0,s.q===11?'Last quarter. Check your job and shipment goals before you finish.':`Every part is American this quarter. Next quarter we expect at least ${G.demand[s.q+1]} orders.`];
}
function stat(pic,caption,value,action,title,c=''){
 return `<button class="stat" data-do="${action}" title="${title}">${icon(pic)}<span><small>${caption}</small><strong class="${c}">${value}</strong></span></button>`;
}
const spots=[[15,34,29,23],[48,33,24,16],[81,43,34,21],[18,70,34,26],[77,75,34,20]];
function tracks(){
 const t=G.totals(s),g=G.modes[s.mode];
 const line=(img,label,n,goal,unit='')=>'<span class="track">'+icon(img)+'<small>'+label+'</small><b>'+num(n)+unit+'/'+num(goal)+unit+'</b><span class="progress '+(n>=goal?'done':'')+'"><i style="width:'+Math.min(100,n*100/goal)+'%"></i></span></span>';
 return line('crate','Shipped',t.units,g.units)+line('flag','U.S. total',t.share,g.share,'%')+line('jobs','Jobs',t.jobs,g.jobs);
}
function render(){
 $('tracker').innerHTML=tracks();
 const f=forecast(), playable=!s.finished&&!s.pending;
 $('stats').innerHTML=stat('cash','Cash',money(s.money),'forecast','Cash on hand and quarter forecast',s.money>=0?'good':'bad')+
 stat('jobs','Jobs',num(f.jobs),'goals','Local jobs and campaign goals')+
 stat('flag','U.S. parts',f.share+'%','forecast','U.S. share of this quarter’s motor parts')+
 stat('crate','Motors',f.units+'<em>/'+f.orders+'</em>','forecast','Expected shipments and orders',f.units<f.orders?'gold':'');
 $('tools').innerHTML=square('goals','trophy','Campaign goals')+square('audio',audio?'sound':'mute',audio?'Mute music and sound':'Turn on music and sound')+square('menu','menu','Game menu');
 $('markers').innerHTML=G.sites.map((b,i)=>{
   const [x,y,w,h]=spots[i],built=s.built===i&&playable,max=s.lv[i]===b.costs.length,can=playable&&s.built===-1&&!max&&G.upgradeCost(s,i)<=s.money;
   const badge=built||max?icon('check','mark'):can?icon('plus','mark'):'<span class="mini">'+(s.lv[i]+1)+'</span>';
   const pips='<span class="levels">'+'<i></i>'.repeat(s.lv[i])+'</span>';
   const desc=b.name+', level '+(s.lv[i]+1)+(can?', upgrade available':built?', upgraded':'');
   return `<button data-do="site-${i}" aria-hidden="true" tabindex="-1" class="area" style="--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%"></button><button class="place ${built?'built':''}" data-do="site-${i}" aria-label="${desc}"><span class="tag">${icon(b.icon)}${b.name}${badge}${pips}</span></button>`;
 }).join('');
 const [n,words]=advice(f);
 $('advice').innerHTML=face(n)+'<span><strong>'+crew[n][0]+'</strong><small>'+crew[n][1]+'</small><span class="copy">'+words+'</span></span>';
 $('advice').title='View campaign goals';
 $('turn').innerHTML='<button id="clock" data-do="forecast" title="Quarter forecast">'+icon('calendar')+'<strong>'+G.date(s.q)+'</strong><small>Quarter '+(s.q+1)+' of 12</small></button>'+
  '<button id="run" class="action primary" data-do="run">'+(s.finished?'Final report':s.pending?'Decision':'Run Quarter')+icon('play')+'</button>';
 Scene.refresh(s);
}
function rise(i,message){
 const root=$('markers'),pin=root.querySelector('.place[data-do="site-'+i+'"]'),b=pin.getBoundingClientRect(),area=root.getBoundingClientRect();
 const el=document.createElement('div');el.className='rise';el.textContent=message;
 el.style.left=(b.x+b.width/2-area.left)+'px';el.style.top=b.y-area.top-10+'px';root.appendChild(el);
 setTimeout(()=>el.remove(),1850);
}
function dialog(id,pic,over,title,html,lock=false){
 if(!popup.open)lastFocus=document.activeElement?.dataset?.do;
 screen=id;
 inside.innerHTML=`<div class="modalhead">${icon(pic)}<div><span class="eyebrow">${over}</span><h2 id="title">${title}</h2></div>${lock?'':square('close','close','Close')}</div>${html}`;
 if(!popup.open)popup.showModal();
 inside.scrollTop=0;
 inside.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
function close(){
 if(s.pending)return;
 popup.close();screen='';
 if(lastFocus)document.querySelector('button:not(.area)[data-do="'+lastFocus+'"]')?.focus({preventScroll:true});
}
function site(i){
 if(s.pending)return eventView();
 if(s.finished)return result();
 const b=G.sites[i],f=forecast(),cost=G.upgradeCost(s,i),level=s.lv[i];
 let h='<p>'+b.desc+'</p>';
 const current=box(row('Level '+(level+1)+' capacity',f.cap[i]+' '+b.unit));
 if(s.built===i){
   h+=current+hint(b.plans[level-1]+' approved. This adds '+b.job+' local jobs.')+cmd('undo','Undo for '+money(b.costs[level-1]));
 }else if(!cost)h+=current+hint('Fully upgraded.');
 else if(s.built!==-1)h+=current+hint('One upgrade per quarter. Undo the '+G.sites[s.built].name+' project to switch.')+cmd('undo-'+i,'Undo previous upgrade');
 else{
   const trial={...s,lv:s.lv.slice(),money:Math.max(cost,s.money)};
   G.build(trial,i);const next=G.calc(trial);
   h+='<h3>'+b.plans[level]+'</h3>';
   const available=cost<=s.money;
   h+=box(row('Capacity',f.cap[i]+' to '+next.cap[i]+' '+b.unit,'gold')+
     row('Local jobs','+'+b.job,'good')+row('Motors this quarter',delta(f.units,next.units))+
     row('U.S. parts this quarter',delta(f.share,next.share,'%'))+
     row('Operating result',signed(next.net),next.net<0?'bad':'good','total'));
   if(next.units===f.units&&i===2&&f.cap[4]<=f.units&&f.units<f.orders)h+=hint('The Trade School also needs to train more crews before output can rise.');
   if(next.units===f.units&&i===4&&f.cap[2]<=f.units&&f.units<f.orders)h+=hint('Motor Works also needs more assembly slots before output can rise.');
   if(i===0&&s.effect.down)h+=hint('The new furnace capacity will be available after repairs next quarter.');
   if(available)h+=primary('build-'+i,'Upgrade · '+money(cost));
   else h+='<button class="action" disabled>Need '+money(cost-s.money)+' more</button>';
   if(available)h+=fine('One upgrade per quarter. You can undo it until you run production.');
 }
 if(i===2||i===3){
   const flag=i===2?'ot':'reserve', on=s[flag], alt=G.calc({...s,[flag]:!on});
   const desc=i===2?'Add 40 assembly and crew slots this quarter for $500K.':'Reserve 40 extra U.S. kits for $350K this quarter. Pay $3K for each part used.';
   const label=i===2?'overtime':'reserve kits';
   h+=section((on?'Active · ':'')+(i===2?'Overtime shift':'Reserve U.S. kits'),'<p>'+desc+'</p>'+
   box(row('Motors',delta(f.units,alt.units))+row('U.S. parts',delta(f.share,alt.share,'%'))+row('Operating result',signed(alt.net)))+
   cmd('toggle-'+flag,(on?'Cancel ':'Use ')+label));
 }
 if(s.built!==-1||!cost||cost>s.money)h+=sub('forecast','See quarter forecast');
 dialog('site',b.icon,'Level '+(level+1)+' of '+(b.costs.length+1)+' · '+G.date(s.q),b.name,h);
}
function bars(t){
 const goal=G.modes[s.mode];
 const line=(label,x,y,unit='')=>row(label,num(x)+unit+' / '+num(y)+unit,x>=y?'good':'')+
  '<div class="progress '+(x>=y?'done':'')+'"><i style="width:'+Math.min(100,100*x/y)+'%"></i></div>';
 return line('Motors shipped',t.units,goal.units)+line('U.S. parts used',t.share,goal.share,'%')+line('Local jobs',t.jobs,goal.jobs);
}
function history(){
 if(!s.history.length)return '';
 return section('Shipment history','<table><thead><tr><th>Quarter</th><th>Motors</th><th>U.S.</th><th>Balance</th></tr></thead><tbody>'+
 s.history.map((v,i)=>`<tr><td>${G.date(i)}</td><td>${v.units}/${v.orders}</td><td>${v.share}%</td><td>${money(v.cash)}</td></tr>`).join('')+'</tbody></table>');
}
function goals(){
 if(s.finished)return result();
 const g=G.modes[s.mode],t=G.totals(s);
 dialog('goals','trophy','Riverbend, VA · '+g.title,'Campaign goals',
 `<p>Revive this river town by the end of 2029. Meet all three targets and keep cash at or above zero.</p>
 <h3>After ${s.history.length} of 12 quarters</h3>`+bars(t)+
 fine('The U.S. share counts all parts shipped over the campaign. Jobs include your current upgrade.')+
 box(row('If you ship now',num(G.totals(s,true).units)+' motors')+row('Projected U.S. share',G.totals(s,true).share+'%'))+
 history()+primary('forecast','Quarter forecast')+cmd('help','How to play'));
}
function finances(f){
 return row('Motor revenue after labor',money(f.sales))+row('Purchased U.S. parts',money(-f.usCost))+row('Imports',money(-f.impCost))+
 row('Plant overhead',money(-f.overhead))+(f.fees?row('Temporary measures',money(-f.fees)):'')+
 row('Operating result',signed(f.net),f.net<0?'bad':'good','total')+row('Closing cash',money(f.cash),f.cash<0?'bad':'');
}
function forecastView(){
 if(s.finished)return result();
 const f=forecast(),show=n=>f.cap[n];
 const x=s.effect.choice;
 let h=box(row('Motors ready',f.units+' of '+f.orders,f.units<f.orders?'gold':'good')+row('Parts made in town',f.local)+row('From U.S. suppliers',f.bought)+row('Imported parts',f.foreign)+row('U.S. share',f.share+'%'));
 if(x!==undefined)h+=hint(G.events[s.calendar[s.q]].choices[x][1]);
 h+=section('Production limits',box(G.sites.map((b,i)=>row(b.name,show(i)+' '+b.unit)).join(''))+fine('The smaller of assembly and crew capacity usually sets the limit. Without imports, available parts can limit production too.'));
 h+=box(finances(f));
 h+=fine('Cash already reflects the current project. Temporary measures are charged at shipment.');
 if(s.built!==-1)h+=cmd('undo','Undo '+G.sites[s.built].name);
 if(s.ot)h+=cmd('toggle-ot','Cancel overtime');
 if(s.reserve)h+=cmd('toggle-reserve','Cancel U.S. reserve');
 h+=primary('run','Run Quarter')+sub('goals','View campaign goals');
 dialog('forecast','crate',G.date(s.q)+' · Quarter '+(s.q+1)+' of 12','Production forecast',h);
}
function help(){
 dialog('help','works','Riverbend, Virginia','How to play',
 '<p>You run a hydraulic motor plant. Equipment builders need more motors every year. Bring the supply chain home in 12 quarters.</p>'+
 '<h3>Plan your quarter</h3><ul><li>Choose a building on the map. Fund one permanent upgrade per quarter or keep your cash.</li><li>Tap a number at the top for your forecast or goals. The trophy tracks all three victory targets.</li><li>Run the quarter to ship motors and collect cash. Missed orders expire.</li></ul>'+
 '<h3>Build each motor</h3><p>It takes a casting from the Steel Mill, a rotor from the Machine Shop, an assembly slot at Motor Works and a crew from the Trade School.</p>'+
 '<p>By default, the River Port imports any missing parts. U.S. suppliers come before imports. The port can also reserve extra U.S. kits. Motor Works can run overtime.</p>'+
 section('Prices and costs','<p>Each motor normally earns $16K after labor and local materials. Purchased American parts cost $3K each. Imports usually cost $5K. Fixed costs are $200K plus $1K per job each quarter.</p>')+
 fine('This is a fictional economy. Figures are game values. Keyboard shortcuts include 1–5 for facilities, G for goals, F for forecast and Esc to close.')+
 primary('goals','Campaign goals')+cmd('close','Back to town'));
}
function menu(){
 dialog('menu','gear','Reindustrialize America','Game menu',
 '<p>Riverbend, Virginia · '+G.modes[s.mode].title+'</p>'+fine(saved?'Your campaign is saved automatically in this browser.':'Local saving is unavailable. Keep this tab open to continue.')+
 primary('close','Back to town')+cmd('help','How to play')+cmd('goals','Campaign goals')+cmd('audio',audio?'Sound on':'Sound off')+cmd('motion',Scene.running?'Animation on':'Animation off')+cmd('new','New campaign')+cmd('global','Global simulation')+
 fine('Riverbend · First edition'));
}
function newGame(){
 dialog('new','works','12 quarters · 2027–2029','New campaign', '<p>Choose a challenge. This replaces the campaign saved in this browser.</p>'+
 G.modes.map((m,i)=>option('start-'+i,m.title,'Start with '+money(m.money)+'. Ship '+num(m.units)+' motors with '+m.share+'% U.S. parts and support '+m.jobs+' jobs.')).join('')+cmd('close','Cancel'));
}
function report(){
 const f=s.history.at(-1), t=G.totals(s);
 dialog('report','crate',G.date(s.q-1)+' · Quarter '+s.q+' of 12','Shipment report',
 box(row('Motors delivered',f.units+' of '+f.orders)+row('American components',f.share+'%')+row('Operating result',signed(f.net),f.net>=0?'good':'bad')+row('Cash on hand',money(f.cash)))+
 '<h3>Campaign progress</h3>'+bars(t)+
 '<p>Next quarter brings '+forecast().orders+' orders.</p>'+primary('close','Plan '+G.date(s.q))+section('Quarter financials',box(finances(f))));
}
function eventView(){
 const e=G.events[s.calendar[s.q]],f=s.history.at(-1);
 dialog('event','calendar',G.date(s.q)+' · Quarter '+(s.q+1)+' of 12',e.title,
 box(row(G.date(s.q-1)+' shipped',f.units+'/'+f.orders+' · '+f.share+'% U.S.')+row('Operating result',signed(f.net),f.net<0?'bad':'good')+row('Cash on hand',money(s.money)))+
 person(e.face)+'<p>'+e.desc+'</p>'+e.choices.map((c,i)=>{
   const future={...s,plus:{...s.plus}};G.decide(future,i);
   const v=G.calc(future);
   return option('choice-'+i,c[0],c[1]+'<span class="preview">'+v.units+'/'+v.orders+' motors · '+v.share+'% U.S. · '+signed(v.net)+'</span>');
 }).join('')+fine('Forecasts show operating results before any new projects. One-time payments go directly to cash.')+section('Last quarter’s financials',box(finances(f))),true);
}
function result(){
 const t=G.totals(s),w=t.won,m=G.modes[s.mode],f=s.history.at(-1);
 const reason=s.money<0?'The plant ran out of cash. Leave a reserve for overhead and temporary measures.':t.share<m.share?'Too many early shipments relied on imports. Try qualifying U.S. suppliers at the port sooner.':t.units<m.units?'Not enough motors shipped. Balance assembly and crew capacity, and use overtime to cover gaps.':'The jobs target slipped away. New assembly lines and foundry upgrades hire the largest crews.';
 dialog('end',w?'trophy':'works',G.modes[s.mode].title+' · '+s.history.length+' quarters',w?'Riverbend revived!':'Campaign over',
 '<p>'+(w?'Riverbend is hiring again. Your crews shipped '+num(t.units)+' motors and brought '+num(t.jobs-100)+' new jobs to town.':reason)+'</p>'+
 box(row('Closing cash',money(s.money),s.money<0?'bad':'good')+row('Final shipment',f.units+' of '+f.orders)+row('U.S. parts shipped',num(t.us)))+bars(t)+history()+
 primary('new','Play again')+cmd('close','View town'));
}
function ship(){
 const f=G.run(s);
 if(!f)return;
 save();render();
 if(s.finished){sfx.play(G.totals(s).won?'win':'loss');result();}
 else if(s.pending){sfx.play('event');eventView();}
 else{sfx.play('ship');report();}
}
function run(){
 if(s.finished)return result();
 if(s.pending)return eventView();
 const f=forecast();
 if(f.cash<0||s.built===-1&&G.sites.some((b,i)=>G.upgradeCost(s,i)<=s.money)){
   const risk=f.cash<0;
   dialog('confirm','calendar',G.date(s.q),risk?'Cash shortfall':'Skip the upgrade?',
     '<p>'+(risk?'Shipping now leaves '+money(f.cash)+' and ends the campaign. Undo an upgrade or cancel temporary measures to protect your cash.':'You still have an upgrade available. You can save your cash, but unused upgrades don’t carry over.')+'</p>'+
     box(row('Motors ready',f.units+' of '+f.orders)+row('Closing cash',money(f.cash),risk?'bad':''))+
     primary(risk?'forecast':'close',risk?'Review costs':'Back to town')+cmd('ship',risk?'End campaign':'Ship without upgrade'));
 }else ship();
}
function act(id){
 const [a,t]=id.split('-'),i=Number(t);
 if(s.pending&&a!=='choice'){eventView();return;}
 if(!['build','run','ship','undo','audio'].includes(a))sfx.play('tap');
 switch(a){
  case 'close':close();break;
  case 'help':help();break;
  case 'goals':goals();break;
  case 'forecast':forecastView();break;
  case 'menu':menu();break;
  case 'global':location.href='index.html';break;
  case 'new':newGame();break;
  case 'start':s=G.fresh(i);save();render();close();say('New campaign · '+G.modes[i].title);break;
  case 'site':site(i);break;
  case 'audio':audio=sfx.enable(!audio);render();if(screen==='menu')menu();else say(audio?'Sound on':'Sound off');break;
  case 'motion':Scene.toggle();menu();break;
  case 'build':if(G.build(s,i)){save();render();close();sfx.play('build');rise(i,'+'+G.sites[i].job+' jobs');}break;
  case 'undo':if(G.undo(s)){save();render();sfx.play('undo');if(t!==undefined)site(i);else{close();say('Upgrade refunded');}}break;
  case 'toggle':if(!s.finished){s[t]=!s[t];save();render();forecastView();}break;
  case 'run':run();break;
  case 'ship':ship();break;
  case 'choice':if(G.decide(s,i)){save();render();close();say(G.events[s.calendar[s.q]].choices[i][0]);}break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(b&&!b.disabled)act(b.dataset.do);
});
popup.addEventListener('click',e=>{if(e.target===popup&&!s.pending)close()});
popup.addEventListener('cancel',e=>{e.preventDefault();close()});
document.addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||popup.open)return;
 const k=e.key.toLowerCase();
 if('12345'.includes(k)&&k.length===1)act('site-'+(Number(k)-1));
 else if(k==='g')act('goals');else if(k==='f')act('forecast');else if(k==='escape')act('menu');
});
$('banner').innerHTML=icon('usa');
save();render();if(s.finished)result();else if(s.pending)eventView();
})();
