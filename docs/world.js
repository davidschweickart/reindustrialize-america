(() => {
 const view=document.querySelector('#view'),world=document.querySelector('#world');
 const ctx=document.querySelector('#effects').getContext('2d');
 const desktop=[[15.4,23.5],[48.3,24.4],[81,31.8],[18.2,57.4],[76.6,62]];
 const mobile=[[16.2,19.2],[49.5,26.2],[81,39.5],[18.7,57.8],[76.9,68.2]];
 function fit(){
  const w=view.clientWidth,h=view.clientHeight;
  const portrait=w/h<1.21;
  const ratio=Math.max(1,Math.min(1.32,1.25*h/w));
  const hh=portrait?h:Math.max(h,Math.min(w/1.62,h*1.09));
  world.style.width=w*ratio+'px';
  world.style.height=hh+'px';
  world.style.top=-Math.min(26,(hh-h)*.27)+'px';
  const xy=portrait?mobile:desktop;
  document.querySelectorAll('.place').forEach((pin,i)=>{
    const half=pin.offsetWidth/2+Math.min(18,w*.026);
    const margin=50-(w/2-half)*100/(w*ratio);
    pin.style.setProperty('--px',Math.min(100-margin,Math.max(margin,xy[i][0]))+'%');
    pin.style.setProperty('--py',xy[i][1]+'%');
  });
 }
 new ResizeObserver(fit).observe(view);
 document.fonts.ready.then(fit);
 let time=0,prev=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,lv=[0,0,0,0,0],off=false;
 const spark=[];
 const rand=(a=1)=>Math.random()*a;
 for(let n=0;n<145;n++){
  const y=rand(320)+518, x=rand(345)+222+(y-518)*.38;
  if(y<584||(x>525&&y<777)||(x>294&&y<625))spark.push([x>>0,y>>0,rand(6),rand(7)|0]);
 }
 for(let n=0;n<60;n++)spark.push([310+rand(145)|0,864+rand(116)|0,rand(6),rand(7)|0]);
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function smoke(x,y,size,n){
    for(let i=0;i<9;i++){
      const age=(time*.19+i/9+n)%1;
      const dx=Math.sin(i*6+time*1.9)*5, r=Math.round(size*(1.4*age+.45));
      ctx.globalAlpha=.38*(1-age);
      rect(x+dx-r-age*50,y-age*61-r,2*r,2*r,'#ffdfbc');
      rect(x+dx-r*.6-age*50,y-age*61-1.4*r,1.5*r,2*r,'#fff4da');
    }
    ctx.globalAlpha=1;
 }
 function paint(){
  ctx.clearRect(0,0,1536,1024);
  for(const [x,y,ph,w] of spark) {
   const v=Math.sin(ph+time*(w*.26+1.4));
   if(v<.35)continue;
   ctx.globalAlpha=(v-.35)*1.15;
   rect(x-4*v,y,4+w,2,'#fff1b4');
   if(v>.96&&w===4)rect(x-1,y-3,2,8,'#fff');
  }
  ctx.globalAlpha=1;
  if(!off) {
   [228,280,324].forEach((x,n)=>smoke(x,152,9+lv[0],n*.21));
   ctx.globalAlpha=.22+.12*Math.sin(time*18);
   rect(218,382,20,17,'#ffd453');
   for(let i=0;i<16+lv[0]*3;i++){
    const a=(time*.95+i*.061)%1;
    ctx.globalAlpha=(1-a)*.92;
    rect(233+Math.sin(43*i)*a*26,409-48*a,2,3,'#ffea8a');
   }
   ctx.globalAlpha=1;
  }
  smoke(654,591,5,0);
  const bx=(time*37)%1870 - 160;
  for(let i=0;i<5;i++){
    const x=bx-i*29;
    const y=65+Math.sin(time*.5-i*.9)*6+i*6;
    const f=Math.round(3*Math.sin(time*5+i));
    rect(x,y,6,2,'#4a3841');rect(x-4,y-f,4,2,'#4a3841');rect(x+6,y-f,4,2,'#4a3841');
  }
  window.drawTrain(ctx,time+5,lv[3]);
 }
 function tick(now){
  if(paused)return;
  if(!document.hidden&&now-prev>=45){
   time+=Math.min(.1,(now-prev)/1000);prev=now;paint();
  }
  requestAnimationFrame(tick);
 }
 window.Scene={fit,refresh(s){lv=s.lv;off=s.effect.down;fit();if(paused)paint()},
   toggle(){paused=!paused;if(!paused)requestAnimationFrame(tick);return !paused},
   get running(){return !paused}};
 paint();if(!paused)requestAnimationFrame(tick);
})();
