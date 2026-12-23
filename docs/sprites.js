// Original hand-pixelled HUD sprites
(() => {
const colors={k:'#0b1424',s:'#273952',b:'#426392',v:'#719fd3',l:'#b2e0f2',w:'#fff5d6',c:'#fffef3',y:'#ffcf4b',u:'#ffec8c',o:'#eb8827',d:'#a44924',r:'#f24b42',p:'#9b2935',t:'#773e29',n:'#c57740',a:'#fbac52',m:'#71db88',g:'#3c9e65',f:'#1a6555',z:'#21283c',e:'#95aec3'};
const drawings={
 cash:[
 '...........kkk.....',
 '.........kkwwgk....',
 '.......kkwwmgggk...',
 '.....kkwwmggfmggk..',
 '...kkwwmmgmmmgfgk..',
 '.kkwwmgmmmwwmgfgk..',
 'kwmmgmmwmmwgggfkk..',
 'kgmgfmwwmgggfkfkuuk',
 'kggmgmwgggfkfkkyyyk',
 '.kgmgmggfkfk.kodddk',
 '.kfgggfkfkkkyyyykok',
 '..kffkfkf.kuyyyyykk',
 '...kkfkk..koddoddyk',
 '....kk....kyyyyyyok',
 '...........kkkkkkk.'],
 jobs:[
 '.......kkkkk.......',
 '.....kkuyyyok......',
 '...kkuukoyyoykk....',
 '..kuyyyyokyoyyyk...',
 '.kuyuyyyokyoyyyok..',
 '.kyuyyyyoyyoyyyok..',
 'kuyuyyyyyyoyyyyo dk.'.replace(' ',''),
 'kyyyyyyyyyoyyyyodk.',
 'kyyyyyyyyyyyyyoodk.',
 'kodoooyyyyyooooook.',
 'kyyuuuuuuuuuuyyyyok',
 'kddoooooooooooodddk',
 '.kkddddddddddddkk..',
 '...kkkkkkkkkkkk....'],
 crate:[
 '..kkkkkkkkkkkkkkk..',
 '.kuuuuuuuuuuuaaaak.',
 '.kannnnnannnnnnntk.',
 '.katwwwwkaattnantk.',
 '.katccccknauantntk.',
 '.katwwwwknnauatntk.',
 '.katttttknnnauantk.',
 '.kannnnnatnnnauatk.',
 '.kannnnnntnnnnauk k.'.replace(' ',''),
 '.kanntnnntnnnnnatk.',
 '.kannaattannnnnntk.',
 '.kanntnnntnnnnnntk.',
 '.kaaaaaaaaaaaaaatk.',
 '.ktttttttttttttttk.',
 '..kkkkkkkkkkkkkkk..'],
 flag:[
 'kkkkkk.....kkkk....',
 'kbvvbbkkkkkrrrrkk..',
 'kbcbcbvvbbrrrrrrrkk',
 'kbbbcbcbcbwwwwwwwrk',
 'kbcbcbvvbbrrrrrrrwk',
 'kbbbbbcbcbwwwwwwwrk',
 'kbcbcbvvbbrrrrrrrwk',
 'krrrrbbbbrwwwwwwwrk',
 'kwwwwrrrrrrrrrrrrwk',
 'krrrrwwwwwwwwwwwwrk',
 'kwwwwrrrrrrrrrrrrwk',
 'krrrrwwwwwwwwwwwwrk',
 'kkkkkrrrrrrrrrrrrrk',
 '.....kkkkkkkkkkkkkk'],
 steel:[
 '..........kkkk..',
 '........kkcwck..',
 '......kkcllvvk..',
 '....kkcllvvbk...',
 '..kkcllvvbkkk...',
 'kkwllvvbkkcwkk..',
 'kwwvvbkkbvlvsk..',
 'kembkkbvlvbskk..',
 '.kbkbvlvbskk....',
 '.kkbllvskk......',
 'kkclvskk........',
 'kwlvbk..........',
 'kkkkk...........'],
 gear:[
 '......kkkk......',
 '..kk..kllk..kk..',
 '.klkkkwccwkkklk.',
 '.klvlllccwllvvk.',
 '..kvlvbbbbvvlk..',
 '.kkwbkkkkkkbwkk.',
 'kwlvbk....kbvlwk',
 'klvvbk....kbvvlk',
 '.kkvbkkkkkkbvkk.',
 '..kvlvbbbbvlvk..',
 '.klvvvlvvllvvvk.',
 '.kbkkkvllvkkkbk.',
 '..kk..kvvk..kk..',
 '......kkkk......'],
 works:[
 '...........kkk..',
 '...........krk..',
 '....k...k..kwk..',
 '...kak.knk.krk..',
 '..kaakknnk.kwk..',
 '.kaannaaakkrkkk.',
 'kaanannnannnnnnk',
 'knnnnnnnnnnnnndk',
 'kyykuyykuyykkydk',
 'koono oonooon nndk'.replaceAll(' ',''),
 'kddnnnddddnnnddk',
 'kdnkkdkbbbkknndk',
 'kttbbtkssskbbttk',
 'kkkkkkkkkkkkkkkk'],
 port:[
 '......kkkk......',
 '.....kwllwk.....',
 '.....klkklk.....',
 '.....kvllvk.....',
 '...kkkvllvkkk...',
 '..kwllwllwllwk..',
 '..kkkbvllvbkkk..',
 '......vllv......',
 'kk....vllv....kk',
 'klkk..vllv..kklk',
 'klllkkvllvk klllk'.replace(' ',''),
 '.kvllkwllwkllvk.',
 '..kkvllllllvkk..',
 '....kkvllvkk....',
 '......kkkk......'],
 school:[
 '.......kk.......',
 '.....kkllkk.....',
 '...kkvwwvvvkk...',
 '.kkvwwwlvvbbbk k.'.replace(' ',''),
 'kllwwwvvvbsbbsbk',
 '.kkvlvvvbbbbkkk.',
 '..ykkvvvbbkkbk..',
 '..y.kbkkkkbbbk..',
 '..y.kvvbbbsssk..',
 '.kykkbvvvvbbsk..',
 '.kok.kbbbbssk...',
 '.kkk..kkkkkk....'],
 trophy:[
 '...kkkkkkkkkk...',
 '.kkkyuuuyyyokkk.',
 'kuykyuyyyyyokuyk',
 'kokkyuyyyyyokkyk',
 '.kokyuyyyyyokok.',
 '..kkoyyyyyyokk..',
 '....koyyyook....',
 '.....koyook.....',
 '......kyok......',
 '......kyok......',
 '....kkuyookk....',
 '...kuyyyyyook...',
 '...kddddddddk...',
 '...kkkkkkkkkk...'],
 calendar:[
 '...kk......kk...',
 '..kvvk....kvvk..',
 'kkrvvrrrrrrvvrkk',
 'krppprrrrrp pprrk'.replace(' ',''),
 'krrrrrrrrrrrrrpk',
 'kppppppppppppppk',
 'kcwwwwwwwwwwwwlk',
 'kcwsswwsswwsswlk',
 'kcwsswwsswwsswlk',
 'kcwwwwwwwwwwwwlk',
 'kcwsswwsswwrrwlk',
 'kcwsswwsswwrrwlk',
 'kcwwwwwwwwwwwwlk',
 'kllllllllllllllk',
 'kkkkkkkkkkkkkkkk']
};
function svg(w,h,data){return '<svg viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">'+data+'</svg>';}
const sprites={};
for(const [id,rows] of Object.entries(drawings)){
 let paths={};
 rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(colors[c])paths[c]=(paths[c]||'')+'M'+x+' '+y+'h1v1h-1z'}));
 sprites[id]=svg(Math.max(...rows.map(x=>x.length)),rows.length,Object.entries(paths).map(([c,p])=>'<path fill="'+colors[c]+'" d="'+p+'"/>').join(''));
}
const glyph={
 mute:'M1 7h3V6h2V4h2V2h2v14H8v-2H6v-2H4v-1H1z M12 6h2v2h2V6h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2V8h-2z',
 sound:'M0 7h3V6h2V4h2V2h2v14H7v-2H5v-2H3v-1H0z M11 6h2v6h-2zM14 3h2v2h-2zM16 5h2v8h-2zM14 13h2v2h-2z',
 menu:'M2 3h14v2.5H2zM2 8h14v2.5H2zM2 13h14v2.5H2z',
 close:'M2 2h3v2h2v2h4V4h2V2h3v3h-2v2h-2v4h2v2h2v3h-3v-2h-2v-2H7v2H5v2H2v-3h2v-2h2V7H4V5H2z',
 plus:'M7 2h4v5h5v4h-5v5H7v-5H2V7h5z',
 play:'M3 2h2v1h2v1h2v1h2v1h2v1h2v1h2v2h-2v1h-2v1h-2v1H9v1H7v1H5v1H3z',
 check:'M1 8h3v2h2v2h2v-2h2V8h2V6h2V4h2V2h2v5h-2v2h-2v2h-2v2h-2v2H8v2H5v-2H3v-2H1z',
 star:'M8 1h2v3h1v2h6v2h-2v2h-2v3h1v3h-2v-1h-2v-1H8v1H6v1H4v-3h1v-3H3V8H1V6h6V4h1z',
 help:'M5 1h8v2h2v5h-2v2h-2v2H8V9h2V7h2V4H6v3H3V3h2zM8 14h3v3H8z'
};
for (const [id,p] of Object.entries(glyph))sprites[id]=svg(18,18,'<path fill="currentColor" d="'+p+'"/>');
const us=[];
for(let x=0;x<36;x++){
 const y=Math.round(2.1*Math.sin(x*.179-1.4))+3;
 const dim=x>12&&x<24;
 for(let i=0;i<13;i++){
  const color=x<16&&i<7?(dim?'#254177':'#34559a'):i%2?(dim?'#dbc9ad':'#fff3d6'):(dim?'#c43235':'#ff5949');
  us.push('<path fill="'+color+'" d="M'+x+' '+(y+2*i)+'h1v2h-1z"/>');
 }
 if(x<16&&x%2){for(let j=0;j<4;j++)us.push('<path fill="#fff" d="M'+x+' '+(y+1+j*3+(x%4===1?0:1))+'h1v1h-1z"/>')}
}
sprites.usa=svg(36,33,us.join(''));
window.icon=(name,cls='')=>'<i aria-hidden="true" class="ico '+cls+'">'+(sprites[name]||'')+'</i>';
})();
