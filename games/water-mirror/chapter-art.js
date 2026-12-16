'use strict';
// Original painted scenery for chapter one. Everything here is read-only world art.
const artVillageLayers=new Map();
function shape(points,fill){
  ctx.fillStyle=fill;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fill();
}
function smooth(d,fill,stroke,width=1){
  const p=new Path2D(d);
  if(fill){ctx.fillStyle=fill;ctx.fill(p);}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(p);}
}
function artRamp(x,y,X,Y,stops){
  const g=ctx.createLinearGradient(x,y,X,Y);
  stops.forEach(([n,c])=>g.addColorStop(n,c));
  return g;
}
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function artSeed(id){
  let a=id|0;
  return ()=>{a=(Math.imul(a,1664525)+1013904223)|0;return (a>>>0)/4294967296;};
}
function artGrass(x,y,s,color){
  smooth(`M ${x-s} ${y-s*.5} Q ${x-s*.28} ${y-s*.15} ${x} ${y} Q ${x+s*.15} ${y-s} ${x+s*.9} ${y-s*1.18} Q ${x+s*.5} ${y-s*.4} ${x} ${y} Q ${x-s*.7} ${y-s*.3} ${x-s} ${y-s*.5}`,color);
}
function paintedTree(x,y,size,seed){
  const ran=artSeed(seed);ctx.save();ctx.translate(x,y);ctx.scale(size,size);
  ellipse(9,11,22,9,'#142c2699');
  smooth('M -3 12 Q -1 4 -3 -11 L 5 -10 Q 1 4 5 12 Z','#5e4432');
  smooth('M -2 9 L 0 -4 L 2 10 Z','#af865a');
  const s=artRamp(-20,-25,14,25,[[0,'#b1bf76'],[.24,'#748f55'],[.58,'#447957'],[1,'#224a43']]);
  smooth('M -20 4 C -27 -2 -22 -11 -16 -14 C -21 -23 -9 -26 -4 -24 C 1 -34 16 -31 19 -23 C 29 -21 28 -12 26 -10 C 36 -4 29 6 24 7 C 27 14 17 19 8 14 C 2 20 -5 15 -9 12 C -17 15 -25 10 -20 4Z',s,'#315b46',1.2);
  for(let i=0;i<19;i++){
    const px=(ran()-.5)*43,py=(ran()-.5)*34-5;
    ellipse(px,py,2+ran()*4,1+ran()*2.5,px+py<1?'#c5cb7e47':'#23574865');
  }
  smooth('M -15 -16 Q -11 -23 -6 -20 M 0 -24 Q 7 -30 11 -26 M -21 0 Q -17 -5 -12 -6 M 8 -14 Q 13 -16 16 -14',null,'#e1cb897d',1.5);
  ctx.restore();
}
function cottage(a,b,v){
  const colors=[['#ca8c62','#fcdf9d','#985533'],['#9f7655','#e7c88d','#6a5543'],['#b96a53','#fdd59a','#8c4a43']];
  const [mid,light,dark]=colors[v%3];ctx.save();ctx.translate(a,b);
  ellipse(20,35,22,11,'#192f28a0');
  path([[0,37],[40,37]],'#534934',3);
  rect(3,16,34,21,'#f3c489');rect(26,16,11,20,'#b68760');
  for(let i=0;i<3;i++)path([[4,21+i*5],[36,21+i*5]],'#ae77584d',.8);
  rect(5,23,10,9,'#75533f');rect(6,24,8,7,'#437778');rect(7,25,6,4,'#7ab39e');path([[10,23],[10,32]],'#e8be8f',1);
  shape([[19,37],[19,26],[23,24],[27,26],[27,37]],'#573c37');rect(24,31,1.5,1.5,'#f8c273');
  shape([[0,20],[8,3],[30,1],[40,20],[29,23],[2,22]],dark);
  shape([[2,18],[10,4],[28,3],[35,17],[27,19]],artRamp(0,3,33,20,[[0,light],[.5,mid],[1,dark]]));
  shape([[27,19],[28,3],[37,15],[40,20],[28,22]],dark);
  for(let i=0;i<5;i++){
    const y=6+i*2.6;
    path([[7-i,y],[16,y+1],[27,y-.3]],i%2?'#ecd29964':'#794f4864',.9);
  }
  rect(8,5,5,8,'#a7846f');rect(7,3,7,3,'#f1c689');
  ctx.restore();
}
function stonePillar(x,y,w,h){
  const g=artRamp(x-w/2,y-h,x+w,y,[[0,'#ecdb9e'],[.46,'#a4a183'],[.55,'#758781'],[1,'#395e5f']]);
  ellipse(x+4,y+4,w*.74,h*.23,'#1d3940a6');
  shape([[x-w/2,y-h],[x+w*.41,y-h-3],[x+w*.54,y-1],[x-w*.58,y+2]],g,'');
  shape([[x-w/2-2,y-h],[x+w*.41,y-h-5],[x+w*.58,y-h-1],[x+w*.08,y-h+4],[x-w*.52,y-h+3]],'#c8bf9a');
  path([[x-w*.50,y-h+7],[x+w*.36,y-h+5]],'#516662',1);
  path([[x-w*.47,y-h+8],[x+w*.18,y-h+7]],'#e2d1968c',1);
  path([[x+w*.34,y-h+4],[x+w*.29,y-h+8],[x+w*.43,y-h+12]],'#3d605c',1);
}
function paintVillageBase(restored){
  const ran=artSeed(40518);
  rect(0,0,440,400,artRamp(34,12,380,395,restored?[[0,'#c5bc7b'],[.40,'#a2a666'],[.80,'#718857'],[1,'#4a7357']]:[[0,'#a0aa76'],[.42,'#8a986a'],[.78,'#697e55'],[1,'#4a7157']]));
  glow(84,71,223,restored?'#fff1a76b':'#e9df8c48');
  // Continuous road, worn edges, lower terraced swale. Tile seams are not painted.
  const road='M 40 180 C 122 175 155 174 197 183 C 240 189 296 180 353 176 Q 371 175 369 154 L 369 55 Q 371 49 354 52 L 83 56 M 227 359 Q 219 301 220 256 Q 219 215 202 184 M 344 46 Q 341 30 341 5';
  smooth(road,null,'#445e45',39);
  smooth(road,null,'#b5a072',34);
  smooth(road,null,artRamp(44,46,375,363,[[0,'#e6cb8f'],[.6,'#ccb68c'],[1,'#a89a6d']]),28);
  smooth(road,null,'#e7ce9b5c',16);
  // Low ground that used to be the mooring. Leave the usual water mark on its stones.
  const bay='M 41 267 C 51 247 73 238 106 235 C 137 233 168 251 184 276 C 199 301 198 321 173 336 C 140 352 86 340 68 351 L 42 350 Z';
  smooth(bay,restored?artRamp(60,240,180,349,[[0,'#8bcbc2'],[.35,'#4b8f98'],[1,'#2d737e']]):artRamp(46,240,177,347,[[0,'#b3976a'],[.31,'#917761'],[.67,'#785e49'],[1,'#5a6555']]),'#647d56',3);
  smooth('M 46 269 C 69 242 110 242 134 247 C 156 253 168 262 178 280 C 195 304 183 324 163 332',null,restored?'#d6dfac':'#cfba85',2);
  smooth('M 47 275 C 69 245 110 246 132 252 C 161 261 172 279 178 298 C 183 314 169 325 148 327',null,restored?'#acdad1':'#a18163',1.2);
  // Per-mark texture is seeded, so an autofocus/repaint will never change the artwork.
  for(let j=0;j<420;j++){
    const x=ran()*440,y=ran()*400,f=ran(),s=ran(),r=ran();
    if(x>116&&x<320&&y>78&&y<163)continue;
    if(f>.68)ellipse(x,y,1.2+r*2.1,.38+s*.94,r>.5?'#f8dba664':'#385b4569');
    else if(f>.36)artGrass(x,y,2+3*s,r>.5?'#354f4277':'#d3c87b95');
    else if(y>246&&y<339&&x>54&&x<168&&!restored&&j%4===1)
      path([[x-2,y],[x,y+3],[x+4,y+1],[x+7,y+4]],'#453e354e',.8);
  }
  for(let j=0;j<8;j++){
    const x=58+j*16,y=260+Math.sin(j*.38)*-14+j*1.8;
    ellipse(x,y+2,5.2,2.9,'#425849');
    ellipse(x-1,y,4.2,2.4,'#d0b98c');
  }
  // A mooring post carries the actual former water line.
  rect(155,289,9,18,'#4f403b');rect(155,289,5,18,'#be935f');ellipse(159,289,4.5,1.7,'#e9c486');path([[154,300],[164,300]],'#f5ebbc',2);
  for(let j=0;j<15;j++){
    const x=51+ran()*135,y=233+ran()*120;
    if(j%2)artGrass(x,y,4+ran()*4,restored?'#d7d69a':'#8d8253');
  }
  const grid=rooms.village.grid;
  for(let y=0;y<10;y++)for(let x=0;x<11;x++){
    if(grid[y][x]!=='#')continue;
    const a=x*40,b=y*40;
    if(y===5){cottage(a,b,(x+1)%3);continue;}
    const r=artSeed(188+x*47+y*117);
    paintedTree(a+18+(r()-.5)*11,b+18+(r()-.5)*11,.74+r()*.33,1607+x*53+y*97);
  }
}
function villageTile(c,x,y,t){
  const restored=!!state.restoreVillage;
  if(x===0&&y===0){
    let layer=artVillageLayers.get(restored);
    if(layer)ctx.drawImage(layer,0,0);
    else {
      ctx.save();paintVillageBase(restored);ctx.restore();
      layer=document.createElement('canvas');layer.width=440;layer.height=400;
      layer.getContext('2d').drawImage(ctx.canvas,0,0);artVillageLayers.set(restored,layer);
    }
  }
  const a=x*40,b=y*40;
  if(c==='J')drawMooringBoat(a,b,t,restored);
  if(c==='U')drawVillageWell(a,b,restored);
  if(c==='B')drawVillageBell(a,b,t);
  if(c==='F')drawMina(a,b,t,restored);
}
function drawMooringBoat(a,b,t,restored){
  if(restored){
    const xx=a-4,yy=b+25;
    ellipse(xx,yy+8,5,2,'#456856');path([[xx-2,yy+4],[xx-2,yy+8],[xx+3,yy+8]],'#374655',1.4);
    ellipse(xx,yy+2,4,5,'#d28b5e');ellipse(xx,yy-3,3.3,3.4,'#593f39');ellipse(xx-1,yy-2,2.5,2.3,'#d6a378');
  }
  const drift=restored&&state.homeBoat?state.endingDue?Math.max(0,Math.min(1,1-(state.endingDue-t)/1550)):1:0;
  ctx.save();ctx.translate(a-drift*37,b+drift*9+(restored?Math.sin(t/550)*1.4:0));
  if(restored){
    smooth('M -7 28 Q 14 34 36 29 M -8 33 Q 13 39 34 34 M 4 24 Q 13 22 36 24',null,'#c7eee696',1.2);
    ellipse(16,27,23,8,'#4b9197');
  }else{
    ellipse(17,30,23,8,'#3c4b43a8');
    smooth('M -6 30 Q 5 35 17 33 L 27 37 M -9 24 L 1 27',null,'#433f37',.8);
  }
  smooth('M -2 13 Q 4 9 14 8 Q 28 7 37 14 Q 35 22 27 27 Q 18 32 8 26 Q 1 22 -2 13 Z',artRamp(4,9,18,32,[[0,'#f2bd82'],[.45,'#b46945'],[1,'#714638']]),'#744736',1.1);
  smooth('M 3 13 Q 18 7 33 14 Q 30 23 23 25 Q 14 28 8 23 Q 5 19 3 13 Z','#633f35','#f9c894',1.1);
  smooth('M 8 14 L 27 13 M 10 18 L 28 17 M 12 22 L 25 21',null,'#aa6745',1);
  shape([[8,16],[29,14],[29,17],[9,19]],'#e1a366');
  shape([[12,21],[25,20],[25,23],[13,24]],'#cf9564');
  if(!restored||!state.homeBoat)smooth('M -1 14 Q -7 13 -9 17 Q -8 21 -3 19 Q -3 18 -6 19',null,'#eccda0',1.3);
  if(!restored)smooth('M 6 26 Q 18 32 29 26',null,'#554436',2);
  ctx.restore();
}
function drawVillageWell(a,b,restored){
  ctx.save();ctx.translate(a,b);
  ellipse(22,33,19,7,'#3450468c');
  smooth('M 4 24 L 6 32 Q 18 40 34 31 L 36 22 Z',artRamp(8,22,33,34,[[0,'#c8b99f'],[.65,'#8a9582'],[1,'#576f68']]));
  path([[8,29],[14,30],[13,34],[25,35],[26,30],[33,28]],'#536e63',1);
  ellipse(20,23,16,7,'#d9c7a1');ellipse(20,23,11,4.3,restored?'#5ba9b1':'#454431');
  if(restored)path([[15,23],[21,22],[27,23]],'#c1eee1',1.3);
  else path([[13,24],[23,22],[27,23]],'#6d5f48',1.3);
  path([[8,24],[8,8],[30,8],[31,24]],'#644e44',2.8);
  path([[19,9],[19,21]],'#f1d19a',1.2);ellipse(19,14,2.8,2.8,'#9d6447');
  shape([[1,10],[18,0],[24,-1],[38,9],[32,12],[5,12]],'#85513d');
  shape([[3,9],[18,1],[22,0],[34,8],[26,10]],'#c58d62');
  path([[4,9],[24,9],[34,10]],'#e6b079',1);
  // Mina’s pale gauge reads even at phone scale.
  rect(28,26,6,1.4,'#f8e9c2');
  ctx.restore();
}
function drawVillageBell(a,b,t){
  ctx.save();ctx.translate(a,b);
  ellipse(20,32,17,6,'#38534478');
  path([[6,32],[6,9],[33,9],[33,32]],'#57473c',4);
  path([[5,29],[5,9],[31,9]],'#c09969',1.6);
  smooth('M 1 10 Q 19 3 38 9 L 36 12 Q 19 8 2 14 Z','#8b6247');
  const r=state.bell?Math.sin(t/88)*.5:0;
  ctx.translate(20+r,12);
  smooth('M -4 0 Q -7 4 -7 9 L -10 13 Q 0 16 10 13 L 7 9 Q 7 4 4 0 Z',artRamp(-7,0,8,14,[[0,'#fff0b0'],[.38,'#d99c4d'],[1,'#8a6349']]),'#7a5940',1);
  ellipse(0,13,8,2,'#89613e');ellipse(0,14,2.3,2,'#ffc867');
  ctx.restore();
}
function drawMina(a,b,t,restored){
  ctx.save();ctx.translate(a,b);
  ellipse(20,34,12,5,'#3d515666');
  smooth('M 10 29 Q 9 21 14 17 Q 20 14 26 17 Q 31 20 30 29 L 26 33 L 14 33 Z','#704c51');
  shape([[12,24],[16,18],[25,18],[29,25],[26,32],[15,32]],'#bb765b');
  path([[13,24],[19,27],[26,26],[28,23]],'#f3b982',1.5);
  rect(15,31,4,4,'#40636b');rect(23,31,4,4,'#40636b');
  ellipse(20,15,10.5,10.2,'#4a403b');ellipse(20,16,7.9,7.5,'#e8ab82');ellipse(14,18,2.4,1.5,'#b46958');ellipse(26,18,2.4,1.5,'#b46958');
  ellipse(17,16,1.15,1.35,'#514444');ellipse(23,16,1.15,1.35,'#514444');
  smooth('M 10 13 Q 10 6 19 5 Q 27 4 31 12 Q 26 11 22 10 Q 17 15 10 13 Z','#554240');
  path([[14,10],[18,8],[23,8]],'#8f644e',1);ellipse(26,11,2.8,1.2,'#edce87');
  if(!state.talked&&!restored)star(20,1+Math.sin(t/260)*1.6,5.6,'#fff1b2');
  ctx.restore();
}
function drawWaterBank(c,x,y,t){
  if(!(c==='~'||c==='s'||c==='='&&!state.bridge))return;
  const a=x*40,b=y*40;
  if(state.room==='village'||state.room==='home'){
    const restored=!!state.restoreVillage;
    ctx.save();ctx.beginPath();ctx.rect(a,b,40,40);ctx.clip();
    const water='M 126 96 C 161 87 198 94 218 91 S 291 83 314 96 Q 322 117 309 140 C 281 146 248 143 212 147 C 180 152 149 151 127 140 Q 116 120 126 96 Z';
    rect(a,b,40,40,'#898864');
    smooth('M 121 87 Q 173 77 202 85 Q 226 89 251 81 Q 299 77 316 88 Q 327 101 320 126 Q 315 149 298 152 Q 248 148 214 158 Q 154 162 127 151 Q 112 139 119 105 Z','#4f5f49','#a2a066',1.6);
    smooth(water,restored?artRamp(125,83,307,143,[[0,'#6fbeb2'],[.4,'#409d9f'],[1,'#295f7b']]):artRamp(127,89,307,150,[[0,'#c8ad7e'],[.46,'#9b8765'],[1,'#806d54']]),'#c7ae7a',1.3);
    const ribbon='M 124 119 C 146 109 161 123 180 120 S 222 105 242 112 Q 267 124 308 109 Q 314 111 316 118 C 281 139 261 132 242 127 C 214 120 204 134 181 134 C 150 130 144 128 126 130 Z';
    if(!restored)smooth(ribbon,artRamp(127,106,310,139,[[0,'#529c93'],[.4,'#6fa69c'],[1,'#398184']]),'#b7c399',1.3);
    const r=artSeed(5002+11*x+y*100);
    for(let i=0;i<10;i++){
      const l=a+2+r()*34,q=b+4+r()*28,s=r();
      if(restored||q>113&&q<127)path([[l,q],[l+2+s*4,q-Math.sin(t/430+i)*1.0],[l+6+s*3,q]],s>.5?'#c8e7c16e':'#afdcc441',.85);
      else if(i%2)ellipse(l,q,2.5,.9,s>.5?'#6a5e49':'#cfb789');
      else path([[l,q],[l+2,q+2],[l+5,q+1]],'#6257476d',.8);
    }
    for(let i=0;i<4;i++){
      const z=a+3+i*11+Math.sin(x*2+i)*2;
      const yy=y===2?b+8+Math.sin(x+i)*3:b+28+Math.sin(x+i)*4;
      artGrass(z,yy,3+i*.56,i%2?'#795f47':'#d7c078');
    }
    ctx.restore();
  }else if(state.room==='wind'){
    const adjacent=(xx,yy)=>{
      const d=roomArtCell(xx,yy);
      return d==='~'||d==='s'||d==='='&&!state.bridge;
    };
    const left=!adjacent(x-1,y),right=!adjacent(x+1,y);
    rect(a,b,40,40,artRamp(a,b,a+40,b+40,[[0,'#305a6b'],[.30,'#226475'],[.69,'#194666'],[1,'#315e72']]));
    if(left){
      smooth(`M ${a} ${b} Q ${a+5} ${b+17} ${a+4} ${b+22} Q ${a+5} ${b+33} ${a} ${b+40} Z`,'#789986');
      smooth(`M ${a+5} ${b} Q ${a+11} ${b+16} ${a+6} ${b+24} Q ${a+10} ${b+34} ${a+5} ${b+40}`,null,'#97c7b0',1.1);
    }
    if(right){
      smooth(`M ${a+40} ${b} Q ${a+32} ${b+18} ${a+36} ${b+26} Q ${a+34} ${b+36} ${a+40} ${b+40} Z`,'#819e87');
      smooth(`M ${a+35} ${b} Q ${a+29} ${b+16} ${a+32} ${b+24} Q ${a+31} ${b+34} ${a+35} ${b+40}`,null,'#93bba8',1.1);
    }
    for(let i=0;i<5;i++){
      const q=b+(i*9+t/135+x*3)%39;
      const xx=a+10+(Math.sin(t/580+y+i*3)+1)*8;
      path([[xx-5,q],[xx,q+1],[xx+4,q]],i%2?'#bedfe987':'#83c7d066',.85);
    }
  }
}
function roomArtCell(x,y){return rooms[state.room]?.grid?.[y]?.[x];}
function drawReflection(t){
  // Luminous arch is clipped to water and never rendered as walkable stone.
  ctx.save();ctx.beginPath();ctx.rect(200,120,40,120);ctx.clip();
  glow(220,222,25,'#8bf0e357');
  const shift=Math.sin(t/280)*1.6;
  ctx.translate(shift,0);
  smooth('M 193 226 Q 199 208 219 205 Q 238 206 248 225 L 244 233 Q 237 222 218 221 Q 202 221 195 233 Z',
    artRamp(201,202,232,239,[[0,'#d1fbcd'],[.38,'#81d7c9'],[1,'#4c8899']]));
  smooth('M 194 224 Q 223 209 247 223 M 198 230 Q 220 219 241 228',null,'#c5f4e3',1.25);
  path([[207,213],[211,220],[209,225]],'#458397',1);path([[223,206],[223,214],[227,220]],'#568f9e',1.2);path([[234,210],[232,218],[237,223]],'#508da1',1);
  ctx.translate(-shift,0);
  for(let j=0;j<7;j++){
    const y=207+(j*4.2+t/200)%32,xx=207+Math.sin(j+t/220)*3;
    const ripple=artRamp(203,y,238,y,[[0,'#325d7180'],[.3,'#38799261'],[.65,'#c9ecde9c'],[1,'#32697665']]);
    path([[201,y],[xx,y+.5],[230,y-.3],[239,y+1.1]],ripple,1.05);
  }
  const f=Math.sin(t/300);
  glow(220,143,17,'#ffe4a06f');
  for(let j=0;j<6;j++){
    const xx=219+Math.sin(t/200+j*.65)*3.8,yy=132+j*4.2;
    ellipse(xx,yy,8-j*.75,j%2?.9:1.35,j<3?'#ffe4a3cc':'#d7c0869e');
  }
  star(219+f*3,142,5,'#fff5c3');
  ctx.restore();
}
function drawVillageAtmosphere(t){
  const restored=!!state.restoreVillage;
  // The gate has the same tile and collision as before; its lintel now matches the village.
  const gx=340,gy=28;
  stonePillar(gx-13,gy+8,7,18);stonePillar(gx+13,gy+8,7,18);
  shape([[gx-20,gy-13],[gx-14,gy-17],[gx+15,gy-17],[gx+20,gy-13],[gx+15,gy-9],[gx-16,gy-9]],'#625a48');
  path([[gx-16,gy-14],[gx+14,gy-14]],'#d9c5a1',1.6);
  // Soft sun flecks stay away from silhouettes and key cues.
  for(let i=0;i<8;i++){
    const x=22+(i*73)%393+Math.sin(t/1380+i)*3,y=42+(i*47)%310+Math.sin(t/900+i*2)*5;
    if((i%3)===0)glow(x,y,4,'#fff0a66e');else ellipse(x,y,1,.65,'#fff2b88f');
  }
  if(restored){
    glow(174,299,30,'#d4fbda17');
    for(let i=0;i<4;i++){
      const x=141+i*12+Math.sin(t/448+i)*3,y=313+i*6;
      path([[x-5,y],[x,y-1],[x+3,y]],'#c3f3e29c',.9);
    }
  }
}
const artRuinsLayers=new Map();
function artRuinsStones(room){
  let layer=artRuinsLayers.get(room);
  if(layer)return layer;
  const grid=rooms[room]?.grid;
  if(!grid)return null;
  layer=document.createElement('canvas');layer.width=440;layer.height=400;
  const g=layer.getContext('2d');
  const rand=artSeed(20112+room.length*87);
  const fill=(d,color,stroke,width=1)=>{
    const p=new Path2D(d);
    if(color){g.fillStyle=color;g.fill(p);}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);}
  };
  for(let y=0;y<grid.length;y++)for(let x=0;x<grid[y].length;x++){
    const c=grid[y][x],a=x*40,b=y*40;
    if(c==='.'&&rand()>.12){
      const d=Math.round(3+rand()*6),m=y%2?3:0;
      const variant=`M ${a+2} ${b+4+d} Q ${a+9} ${b+2+d} ${a+14+m} ${b+5+d}
       M ${a+17+m} ${b+5+d} Q ${a+24} ${b+d} ${a+36} ${b+4+d}
       M ${a+4} ${b+29+d*.66} Q ${a+10} ${b+32+d*.55} ${a+14} ${b+28+d*.7}`;
      fill(variant,null,'#9ab5a236',1);
      fill(`M ${a+2} ${b+5+d} Q ${a+9} ${b+3+d} ${a+14+m} ${b+6+d} L ${a+15+m} ${b+9+d}`,null,'#233b3a5c');
      if(rand()>.7)fill(`M ${a+19} ${b+21} l 5 3 1 5 6 2 m -7 -6 7 0 3 -3`,null,'#1c39375e');
      if(rand()>.65)for(let j=0;j<4;j++){
        const xx=a+6+rand()*29,yy=b+5+rand()*30;
        g.fillStyle=j%2?'#adba826e':'#526f5f66';g.fillRect(xx,yy,1.3,1.1);
      }
    }else if(c==='#'){
      const light=rand()>.5;
      fill(`M ${a+1} ${b+9} L ${a+9} ${b+6} L ${a+15} ${b+8} L ${a+24} ${b+6} L ${a+28} ${b+9} L ${a+38} ${b+6} L ${a+39} ${b+11} L ${a+29} ${b+14} L ${a+12} ${b+12} L ${a+2} ${b+14} Z`,light?'#a4b5a33d':'#6f938479');
      if(light){
        fill(`M ${a+4} ${b+6} Q ${a+9} ${b+9},${a+8} ${b+16} Q ${a+13} ${b+20},${a+15} ${b+25} M ${a+9} ${b+13} L ${a+16} ${b+11}`,null,'#92af83aa',1.3);
        for(let i=0;i<4;i++){g.fillStyle=i%2?'#acc4838a':'#64977f8f';g.fillRect(a+3+rand()*13,b+7+rand()*17,2.4,1.5);}
      }
    }
  }
  artRuinsLayers.set(room,layer);
  return layer;
}
function drawRuinsAtmosphere(t){
  const layer=artRuinsStones(state.room);if(layer)ctx.drawImage(layer,0,0);
  // Light is laid down below the hero, projectiles and interaction pulses.
  glow(62,92,150,'#bdd5931b');glow(387,178,110,'#8ba2db17');
  for(let i=0;i<8;i++){
    const x=41+(i*71)%362+Math.sin(t/1930+i)*3,y=40+(i*53)%311+Math.sin(t/1000+i*3)*2;
    ellipse(x,y,.75,.6,i%3?'#a8d1b37b':'#c9d78b88');
  }
}
function drawWindAtmosphere(t){
  drawRuinsAtmosphere(t);
  if(state.bridge)drawWaterBank('~',5,5,t);
  // Piers remain in both states; only the bridge shifts from a broken reflection to solid stone.
  stonePillar(191,228,11,20);stonePillar(250,228,11,20);
  if(!state.bridge)return;
  smooth('M 191 222 Q 218 211 250 222 L 249 237 Q 221 229 191 236 Z','#496961');
  smooth('M 192 211 Q 221 198 250 212 L 250 226 Q 222 216 191 226 Z',
    artRamp(196,201,234,226,[[0,'#c4c3a2'],[.48,'#e2cc9d'],[1,'#8b9e8c']]),'#5b755f',1.35);
  path([[192,212],[201,209],[211,206],[222,205],[237,208],[248,212]],'#f2dbaa',1.4);
  for(let i=0;i<5;i++){
    const x=200+i*9,z=Math.abs(x-221)*.23;
    path([[x,206+z],[x+1,213+z],[x-1,220+z]],'#6c8778',1.1);
  }
  path([[192,223],[203,218],[219,216],[235,218],[249,222]],'#ddc89a',1.45);
}
