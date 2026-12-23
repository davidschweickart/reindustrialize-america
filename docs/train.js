/* River line — coordinates are native pixels of the valley painting. */
(() => {
  'use strict';
  const width = 1536, top = 416, height = 264;
  const ink = '#160e24', iron = '#443445', silver = '#b09187', white = '#fff3c9';
  const gold = '#ffbf31', amber = '#df731f', dark = '#631f17', red = '#ac311f';
  let sprite, mask, buffer, segments, lengths;
  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    return g;
  }

  // Paint a long strip with wheels at its lower edge. The strip is read from
  // the locomotive backwards, so the same art serves several train lengths.
  function stock() {
    const g = surface(700, 38);
    g.translate(g.canvas.width, 38);
    const rect = (x,y,w,h,c) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
    let used = 0;
    const shift = w => { used += w; g.translate(-w, 0); };
    function underframe(w) {
      rect(0,-7,w,3,ink);
      rect(4,-10,w-8,7,ink);
      rect(5,-8,w-10,1,silver);
      rect(14,-4,w-28,3,iron);
      for (const x of [6,w-20]) {
        rect(x,-6,14,5,ink);
        for (const dx of [1,9]) {
          rect(x+dx,-5,5,5,ink);
          rect(x+dx+1,-4,3,3,iron);
          rect(x+dx+2,-4,2,1,silver);
        }
        rect(x+2,-7,12,1,iron);
        rect(x+5,-5,4,2,iron);
      }
    }
    function roof(x,y,w,shade,light) {
      for(let i=0;i<5;i++) {
        rect(x+i*2,y-i,w,1,ink);
        if(i>0 && i<4) rect(x+i*2+1,y-i,w-2,1,i===1 ? light : shade);
      }
    }
    function engine() {
      const navy = '#132749', blue = '#245184', sky = '#68aac3';
      shift(84);
      underframe(84);
      rect(4,-10,75,2,gold);
      // Long hood with a pair of radiator grilles and access panels.
      rect(6,-24,52,14,ink);
      rect(7,-23,51,12,blue);
      roof(6,-24,50,'#6c7e91','#c8c6af');
      for(let x=9;x<52;x+=5) rect(x,-23,1,12,navy);
      for(const x of [10,24]) {
        rect(x,-23,11,6,ink);
        for(let j=0;j<3;j++) rect(x+1,-23+j*2,9,1,'#4c6880');
        rect(x+4,-28,7,1,ink);
      }
      rect(40,-31,5,5,ink);
      rect(41,-30,3,2,iron);
      rect(7,-16,51,3,gold);
      rect(7,-16,51,1,white);
      // Cab, sloping windshield, pilot, short nose and headlamps.
      rect(53,-30,15,19,ink);
      rect(54,-29,13,18,gold);
      rect(54,-27,12,7,ink);
      for (const x of [55,61]) {
        rect(x,-26,4,4,navy);
        rect(x,-26,3,2,sky);
        rect(x,-26,1,1,white);
      }
      for(let i=0;i<8;i++) {
        const y = -30-Math.floor(i/2);
        rect(68+i,y,1,19,ink);
        if(i===7) break;
        rect(68+i,y+1,1,7,navy);
        rect(68+i,y+2,1,3,sky);
        rect(68+i,y+9,1,9,amber);
      }
      roof(51,-30,18,amber,white);
      rect(53,-17,15,4,blue);
      rect(55,-19,4,1,ink);
      rect(67,-20,14,12,ink);
      rect(68,-19,12,9,gold);
      rect(68,-19,12,1,white);
      rect(68,-16,6,3,blue);
      rect(74,-15,6,3,amber);
      rect(74,-19,5,4,ink);
      rect(75,-18,4,2,white);
      rect(78,-16,1,2,white);
      for(const x of [72,76,80]) {
        rect(x,-8,2,4,amber);
        rect(x-1,-7,2,2,gold);
      }
      for (const x of [5,50,65]) rect(x,-17,1,9,ink);
      rect(5,-17,45,1,iron);
      for(let x=8;x<49;x+=10) rect(x,-17,1,7,ink);
      rect(5,-9,63,1,white);
    }
    function box(main,edge,shine) {
      shift(65);
      underframe(65);
      rect(2,-26,61,17,ink);
      rect(3,-25,53,16,main);
      rect(57,-26,5,16,edge);
      roof(2,-26,53,'#b28e74','#f4d296');
      for(let x=4;x<56;x+=5) {
        rect(x,-24,1,15,edge);
        rect(x+1,-24,1,15,shine);
      }
      rect(20,-24,18,15,ink);
      rect(21,-23,16,13,main);
      for(let y=-21;y<-10;y+=3) rect(21,y,16,1,edge);
      rect(22,-22,1,11,shine);
      rect(35,-17,2,3,white);
      rect(4,-25,51,1,shine);
      rect(45,-22,4,3,white);
      rect(46,-14,7,1,white);
      rect(6,-12,8,1,'#ffe1a6');
      for(let y=-24;y<-9;y+=3) rect(58,y,4,1,ink);
    }
    function hopper() {
      shift(64);
      underframe(64);
      rect(2,-22,60,14,ink);
      rect(3,-21,52,12,red);
      rect(56,-21,5,12,dark);
      for(let x=3;x<56;x+=6) {
        rect(x,-21,2,12,dark);
        rect(x+2,-21,1,12,'#e87138');
      }
      for(let i=0;i<53;i++) {
        const h = Math.round(8*Math.sin(Math.PI*i/53))+(13*i%7)%3;
        rect(i+5,-22-h,1,h,ink);
        rect(i+5,-22-h,1,1,'#686174');
        if(i%3) rect(i+4,-22-Math.floor(h*.6),1,2,iron);
      }
      rect(2,-22,56,1,'#f6af52');
      rect(3,-21,50,1,'#d45322');
      rect(5,-18,4,2,white);
    }
    function tank() {
      shift(64);
      underframe(64);
      rect(5,-25,54,15,ink);
      rect(7,-27,50,19,ink);
      rect(10,-28,44,21,ink);
      const colors=['#eacbac',white,'#ddc5b9','#968892','#675765','#47394e'];
      colors.forEach((c,i) => rect(i===0||i===5 ? 10 : 7,-27+i*3,i===0||i===5 ? 44:50,3,c));
      rect(52,-24,6,13,iron);
      rect(54,-22,4,9,'#796a70');
      rect(26,-31,11,4,ink);
      rect(27,-30,8,2,iron);
      for(const x of [14,30,34,47]) rect(x,-27,1,19,ink);
      for(let y=-26;y<-8;y+=3) rect(30,y,4,1,ink);
      rect(18,-22,7,5,red);
      rect(19,-21,5,1,white);
      rect(38,-16,6,1,white);
    }
    engine();
    box('#c04825','#6a211c','#f4863d');
    tank();
    hopper();
    lengths = [used];
    box('#14616e','#182743','#51a593');
    lengths.push(used);
    hopper();
    tank();
    lengths.push(used);
    box('#cc7321','#78301a','#ffba40');
    box('#9d2e28','#4c1b29','#e26034');
    lengths.push(used);
    return g.canvas;
  }

  // Only the river-facing truss, near-bank trees and utility poles cross in
  // front of the line. Knock their silhouettes out of the moving stock.
  function foreground() {
    const g = surface(width,height);
    g.translate(0,-top);
    const polygon = pts => {
      g.beginPath();
      g.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2) g.lineTo(pts[i],pts[i+1]);
      g.closePath(); g.fill();
    };
    const pole = (x,y,w=5) => {
      g.fillRect(x-w/2,y,w,50);
      g.fillRect(x-8,y+5,16,4);
      g.fillRect(x-7,y+2,2,4);
      g.fillRect(x+5,y+3,2,4);
    };
    polygon([0,410,89,410,89,435,93,425,97,445,101,445,107,429,116,443,121,465,130,461,138,478,151,486,151,505,0,505]);
    polygon([226,496,234,475,232,469,242,465,242,461,253,464,254,458,265,458,268,452,274,459,283,458,287,469,282,471,289,485,284,495]);
    pole(342,425,4);
    g.lineCap='square';
    const beam = (x1,y1,x2,y2,w) => {
      g.lineWidth=w; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke();
    };
    beam(375,476,415,424,8);
    beam(416,425,455,478,5);
    beam(466,478,501,426,7);
    beam(501,426,541,482,5);
    beam(513,481,551,427,5);
    beam(553,428,588,485,8);
    beam(590,486,631,429,9);
    beam(637,431,664,474,4);
    beam(659,488,692,432,6);
    beam(695,432,727,492,5);
    beam(733,432,762,478,4);
    beam(746,494,782,435,7);
    beam(785,435,824,497,9);
    for(const [x,y] of [[418,477],[457,478],[503,480],[551,482],[634,489],[693,491],[733,493],[782,497]]) {
      beam(x,431,x,y,5);
    }
    beam(373,481,590,490,6);
    beam(590,490,824,502,7);
    pole(1054,525);
    pole(1108,537);
    pole(1163,549);
    polygon([1193,603,1194,564,1195,564,1197,604]);
    polygon([1243,609,1245,595,1251,590,1252,583,1261,574,1273,582,1274,587,1280,590,1279,599,1275,609]);
    return g.canvas;
  }
  function track() {
    // Consecutive columns at one elevation are a single blit.
    const points = [[0,487],[161,483],[302,477],[375,474],[426,476],
      [524,481],[648,487],[789,494],[830,497],[866,504],[930,521],
      [1050,553],[1117,569],[1215,592],[1325,616],[1419,638],[1536,665]];
    const runs = [];
    for(let i=1;i<points.length;i++) {
      const [a,b] = points[i-1], [c,d] = points[i];
      for(let x=a;x<c;x++) {
        const y = Math.round(b+(d-b)*(x-a)/(c-a));
        const prev = runs[runs.length-1];
        if(prev && y === prev.y) prev.end++;
        else runs.push({x,y,end:x+1});
      }
    }
    return runs;
  }
  window.drawTrain = (ctx,t,level=0) => {
    const head = Math.round(((t + 2) % 30) * 93);
    if(head<94 || head>width+600) return;
    if(!sprite) {
      sprite = stock();
      mask = foreground();
      segments = track();
      buffer = surface(width,height);
    }
    const tail = head-lengths[Math.max(0,Math.min(3,level|0))];
    const left = Math.max(0,tail), right = Math.min(width,head);
    if(left>=right) return;
    buffer.clearRect(left,0,right-left,height);
    for(const run of segments) {
      if(run.end<=left) continue;
      if(run.x>=right) break;
      const x = Math.max(left,run.x), w = Math.min(right,run.end)-x;
      buffer.drawImage(sprite,sprite.width-head+x,0,w,38,x,run.y-top-38,w,38);
    }
    buffer.globalCompositeOperation = 'destination-out';
    buffer.drawImage(mask,left,0,right-left,height,left,0,right-left,height);
    buffer.globalCompositeOperation = 'source-over';
    ctx.drawImage(buffer.canvas,left,0,right-left,height,left,top,right-left,height);
  };
})();
