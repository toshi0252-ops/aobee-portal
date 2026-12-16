'use strict';
const palettes={
 gauge:{ground:['#526957','#586b53','#5b6d58'],water:'#245e72',light:'#c2d49b',wall:'#71866c'},
 dock:{ground:['#46575e','#4a5d61','#4d6063'],water:'#285069',light:'#c5bf99',wall:'#6e7771'},
 junction:{ground:['#4e596b','#4b5564','#535e70'],water:'#245b73',light:'#aabbc7',wall:'#69728a'},
 drain:{ground:['#4c6057','#4b5d53','#51645b'],water:'#245d64',light:'#aed0a5',wall:'#697c6a'},
 split:{ground:['#405868','#445e69','#46616b'],water:'#1b5974',light:'#aed4d2',wall:'#5e7980'},
 final:{ground:['#526076','#53637a','#546577'],water:'#1d5574',light:'#c7c4a9',wall:'#788699'}
};
function campaignTile(c,x,y,t){
 const r=state.room,p=palettes[r],a=x*40,b=y*40,seed=(x*113+y*57)%97,cx=a+20,cy=b+20;
 const polygon=(points,color)=>shape(points.map(([u,v])=>[a+u,b+v]),color);
 const base=ctx.createLinearGradient(a,b,a+33,b+38);
 base.addColorStop(0,p.ground[seed%3]);base.addColorStop(1,p.ground[(seed+1)%3]);
 rect(a,b,40,40,base);
 // Fitted stone with irregular chalked joints.
 rect(a,b+39,40,1,'#182e3d65');rect(a+39,b,1,40,'#182e3d56');
 path([[a,b+1],[a+35,b+1],[a+38,b+4]],'#b0cfbb32',1);
 if(seed%4===0){path([[a+8,b+25],[a+12,b+21],[a+18,b+23],[a+21,b+20]],'#1a354366',1);ellipse(a+19,b+27,2,1,p.light+'6d');}
 if(c==='~'||c==='o'||c==='='){
  const water=ctx.createLinearGradient(a,b,a+40,b);
  water.addColorStop(0,'#163b52');water.addColorStop(.38,p.water);water.addColorStop(1,'#24596b');
  rect(a,b,40,40,water);
  path([[a,b+1],[a+40,b+1]],'#99d3c754',1);
  for(let i=0;i<4;i++){
   const u=(t/70+seed+i*13)%32;
   path([[a+u,b+8+i*7],[a+u+6,b+8+i*7]],i%2?'#a3ddd368':'#70b6cd6b',1);
  }
  if(c==='o'){
   const on=x===3?state.flow!==1:state.flow!==0;
   ellipse(cx,cy+(on?0:7),9,5,on?'#dfc792':'#7d947e');path([[cx-7,cy+(on?-1:6)],[cx+7,cy+(on?-1:6)]],'#f1e5b0',1);
  }
  if(c==='='&&campaignFloor(c,x,y)){
   const wood=r==='dock'||r==='split';
   ellipse(cx,cy+9,18,15,'#18353d');
   for(let i=0;i<4;i++){
    rect(a+3,b+3+i*9,34,7,wood?(i%2?'#c2a279':'#d2b184'):(i%2?'#abb8a4':'#c2cbb4'));
    rect(a+3,b+9+i*9,34,2,'#30454a7e');
   }
   path([[a+4,b+5],[a+4,b+37]],'#d8c9a7',2);
  }else if(c==='='&&r!=='dock'){
   path([[a+6,cy+4],[cx,cy-5],[a+34,cy+4]],'#a5d0c783',2);
  }
  if(r==='gauge'&&y===4){
   const flowing=x<5?state.flow!==1:x>5?state.flow!==0:state.flow===2;
   if(flowing){
    const y0=b+13+Math.sin(t/220+x)*3;
    path([[a+9,y0],[cx,y0-2],[a+30,y0]],'#c1f2d292',1.2);
   }
  }
 }
 if(c==='#'){
  const block=ctx.createLinearGradient(a,b,a,b+36);block.addColorStop(0,p.wall);block.addColorStop(1,'#33465a');
  rect(a,b,40,40,'#263946');rect(a+1,b+1,38,32,block);
  path([[a+2,b+2],[a+37,b+2]],p.light,2);
  path([[a+3,b+15],[a+37,b+15],[a+37,b+32]],'#293946',1);
  path([[a+8+seed%20,b+4],[a+8+seed%20,b+15],[a+18+seed%15,b+15],[a+18+seed%15,b+32]],'#233a486f',1);
 }
 if(c===':'){
  rect(a,b,40,40,'#193242');
  if(r==='final'&&state.restoreVillage){
   rect(a+5,b,30,40,'#82918b');path([[a+6,b+1],[a+6,b+39],[a+35,b+39]],'#e6ddaf',2);
  }else{
   rect(a,b+3,40,4,p.wall);rect(a,b+32,40,5,p.wall);
   for(let j=0;j<4;j++)rect(a+3+j*10,b+4,3,30,'#a2b4a9');
  }
 }
 if(rooms[r].portals[c]){
  const open=campaignGate(c);
  ellipse(cx,cy+10,18,12,'#263b46');
  polygon([[3,34],[5,15],[11,8],[29,8],[35,15],[37,34]],p.light);
  polygon([[9,35],[10,17],[15,12],[25,12],[30,17],[31,35]],open?'#203f4f':'#493b48');
  rect(a+5,b+32,30,4,p.wall);
  if(open){
   const [dx,dy]=vectors[c==='W'?'left':c==='E'?'right':c==='S'?'down':'up'];
   path([[cx+dy*5-dx*2,cy+7-dx*5-dy*2],[cx+dx*5,cy+7+dy*5],[cx-dy*5-dx*2,cy+7+dx*5-dy*2]],'#e6f6bd',2);
  }else star(cx,cy+5,6,'#eeb987');
 }
 if(c==='A'||c==='V'||c==='*'){
  const on=c==='V'?(r==='drain'?state.drainOpen:state.finalDrain):c==='A'?(r==='gauge'?state.flow===2:r==='split'?state.eastFlow===2:state.finalSplit):(r==='drain'?state.drained:r==='split'?state.diverted:state.restoreVillage);
  ellipse(cx,cy+12,15,7,'#233743');ellipse(cx,cy+8,14,8,'#8c9d93');
  ellipse(cx,cy+6,11,6,on?'#b5dfaa':'#7e9c97');
  if(c==='A'){
   path([[cx,cy+7],[cx,cy-5],[cx-8,cy-13]],on?'#f1edbc':'#c9ddd1',2);
   if(on||((r==='gauge'?state.flow:state.eastFlow)===1))path([[cx,cy-5],[cx+8,cy-13]],'#f1edbc',2);
  }else if(c==='V'){
   const xx=cx+(on?8:-8);
   path([[cx,cy+6],[xx,cy-10]],'#ddb788',4);ellipse(xx,cy-10,5,4,'#f8d798');
  }else{
   ctx.save();ctx.translate(cx,cy-1);ctx.rotate(on?t/300:.37);
   for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);rect(-2,-13,4,14,on?'#e7f0af':'#a7c3b6');}
   ctx.restore();ellipse(cx,cy-1,4,4,'#dddab1');
  }
 }
 if(c==='1'||c==='2'||c==='3'){
  const ind=Number(c),color=state.tow===ind?'#f3d89c':ind===state.tow+1?'#bed9cd':'#8aaca8';
  ellipse(cx,cy+8,12,5,'#263d49');rect(cx-2,cy-2,4,10,'#b3a889');
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy-4,8,0,2*Math.PI);ctx.stroke();
  for(let j=0;j<ind;j++)rect(cx-(ind-1)*2+j*4-1,cy+12,2,3,color);
 }
 if(c==='O'||c==='H'){
  ellipse(cx,cy+9,13,5,'#293943');
  polygon([[8,11],[28,8],[33,14],[30,29],[10,29]],c==='H'?'#9e795b':'#9d986e');
  polygon([[11,12],[27,10],[30,14],[28,24],[12,25]],'#d8c296');
  for(let j=0;j<3;j++)path([[a+13,b+15+j*3],[a+26-j*2,b+14+j*3]],'#7d715a',1);
  if(c==='H')star(cx+6,cy-6,4,'#ffdfa0');
 }
 if(c==='F'){
  rect(a+5,b+8,30,28,p.wall);rect(a+9,b+9,22,20,'#4a7384');
  ellipse(cx,cy+4,8,10,'#5c4650');ellipse(cx,cy+5,5.5,6,'#d6ad86');
  rect(a+6,b+28,28,6,p.light);rect(a+27,b+13,3,12,'#fff4ca');
 }
}

// Readable landmarks seen while exploring, rather than long text explanations.
function drawCampaignDetails(t){
 const r=state.room, paint=(d,f,stroke,w)=>smooth(d,f,stroke,w);
 if(r==='gauge'){
  paint('M 47 181 C 91 183 120 186 134 208 M 390 181 C 332 185 307 187 302 208',null,'#c0d39955',2.7);
  path([[77,157],[55,157],[62,150]],'#d5d5ad',2);
  path([[364,157],[386,157],[379,150]],'#d5d5ad',2);
 }else if(r==='dock'){
  // The blocked landings are capped by a visible rockfall. The right pier stays open.
  for(const [x,y,r] of [[92,171,20],[114,177,14],[78,183,12],[210,164,19],[229,181,13],[191,179,10]]){
   shape([[x-r,y+9],[x-r*.58,y-r*.45],[x+r*.30,y-r*.68],[x+r,y+3],[x+r*.65,y+11]],'#455059');
   shape([[x-r*.84,y+6],[x-r*.58,y-r*.45],[x+r*.30,y-r*.68],[x+r*.62,y-r*.18],[x+r*.10,y+r*.22]],'#8e8f83');
  }
  if(state.tow<3){const px=[100,220,340][state.tow-1];glow(px,215,34,'#e6ce9030');}
  path([[334,201],[338,188],[338,171]],'#c7af82',3);
  path([[347,201],[351,186],[352,170]],'#c7af82',3);
 }else if(r==='junction'){
  paint('M 80 219 L 115 216 L 134 220 M 306 220 L 324 215 L 351 217',null,'#8ab6bb',2);
  for(const [x,on] of [[92,state.drained],[347,state.diverted]]){
   ellipse(x,218,6,4,on?'#b5edba':'#9c8d7d');
   if(on)glow(x,218,29,'#b5edba41');
  }
 }else if(r==='drain'||r==='split'){
  const center=r==='drain'?220:260;
  if(r==='drain'&&state.drainOpen||r==='split'&&state.eastFlow===2){
   for(let j=-1;j<=1;j++){const y=221+(t/48+j*31)%25;
    path([[center-18,y],[center-13,y-5],[center-8,y+1]],'#c5ded088',1);
   }
  }
 }else if(r==='final'){
  const marks=[[100,state.finalDrain],[220,state.finalSplit],[340,state.restoreVillage]];
  for(let i=0;i<marks.length;i++){
   const [x,done]=marks[i];
   const y=269;
   ellipse(x,y,12,5,'#364957');ellipse(x,y-2,10,4,done?'#bcdeab':'#a99883');
   for(let k=0;k<=i;k++)rect(x-i*2+k*4-1,y-4,2,4,done?'#f7f4bd':'#e3cbb0');
   if(done)glow(x,y,31,'#bdf0ab3c');
  }
  const xx=386,top=119,bottom=144,markY=135;
  rect(xx-4,top-3,11,32,'#394a56');rect(xx-1,top,5,bottom-top,'#708c91');
  const height=state.restoreVillage?9:state.finalDrain?12:20;
  rect(xx-1,bottom-height,5,height-1,state.finalDrain?'#8bd1c7':'#e4a48a');
  path([[xx-5,markY],[xx+8,markY]],'#fff5cc',2);
 }
}
