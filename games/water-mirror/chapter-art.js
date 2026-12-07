'use strict';
// Chapter art follows the collision grid. The reflected bridge is never walkable.
function shape(points, fill){
  ctx.fillStyle=fill;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fill();
}
function villageTile(c,x,y,t){
  const a=x*40,b=y*40,seed=x*41+y*119;
  const ground=ctx.createLinearGradient(a,b,a+35,b+40);
  ground.addColorStop(0,['#8e8560','#8b825f','#89815c','#908461'][seed%4]);
  ground.addColorStop(1,'#746a4c');
  rect(a,b,40,40,ground);
  const roadAt=(xx,yy)=>yy===4||xx===5&&yy>=6||xx===9||yy===1;
  const road=roadAt(x,y);
  if(road){
    const sand='#a69b72';
    ellipse(a+20,b+20,14,14,sand);
    for(const [dx,dy] of Object.values(vectors)){
      if(!roadAt(x+dx,y+dy)||rooms.village.grid[y+dy]?.[x+dx]!=='.')continue;
      if(dx)rect(dx<0?a:a+19,b+6,21,28,sand);
      if(dy)rect(a+6,dy<0?b:b+19,28,21,sand);
    }
    path([[a+4,b+27],[a+7,b+25],[a+11,b+26]],'#736e55',1);
    ellipse(a+29,b+10,2,1,'#e8c994');
  }else for(let i=0;i<7;i++){
    const px=a+(seed+i*31)%36,py=b+(seed+i*17)%35;
    path([[px,py+3],[px+1,py],[px+4,py+1]],i%2?'#bdab70':'#52694a',1);
  }
  if(c==='#'){
    ellipse(a+20,b+31,21,9,'#3f5440');
    if(y===5){
      rect(a+2,b+17,37,20,'#bda47a');
      rect(a+8,b+23,10,10,'#446657');rect(a+24,b+23,8,14,'#695442');
      shape([[a,b+19],[a+9,b+5],[a+30,b+5],[a+40,b+19]],'#894f3e');
      path([[a+4,b+16],[a+36,b+16]],'#bf7960');
    }else {
      ellipse(a+20,b+23,21,15,'#426553');
      ellipse(a+21,b+18,17,12,'#57785a');
      ellipse(a+16,b+14,11,7,'#759264');
      if(seed%3===0)ellipse(a+24,b+17,2,2,'#efcf83');
    }
  }
  if(c==='J'){
    ellipse(a+20,b+29,20,8,'#5d5b45');ellipse(a+20,b+28,14,6,'#79674f');
    shape([[a+3,b+12],[a+17,b+9],[a+37,b+12],[a+32,b+26],[a+12,b+29]],'#9b553c');
    shape([[a+7,b+13],[a+18,b+11],[a+32,b+14],[a+29,b+22],[a+13,b+24]],'#543c36');
    path([[a+13,b+18],[a+30,b+17]],'#d6a878',3);
    path([[a+8,b+22],[a+5,b+32],[a+15,b+34]],'#e4cc95',1.5);
  }
  if(c==='U'){
    ellipse(a+22,b+32,17,6,'#504e3d');rect(a+6,b+22,29,8,'#737768');
    ellipse(a+20,b+22,15,7,'#aaa389');ellipse(a+20,b+22,10,4,'#3c5046');
    path([[a+8,b+24],[a+8,b+11],[a+31,b+11],[a+31,b+24]],'#5c4c3c',3);
    path([[a+20,b+11],[a+20,b+23]],'#d6ba8b',1);
    shape([[a+3,b+11],[a+20,b+3],[a+36,b+11]],'#935946');
  }
  if(c==='B'){
    ellipse(a+20,b+29,14,6,'#625d46');
    path([[a+7,b+29],[a+7,b+7],[a+32,b+7],[a+32,b+29]],'#664f3b',3);
    shape([[a+16,b+10],[a+24,b+10],[a+27,b+23],[a+13,b+23]],state.bell?'#ffe5a0':'#d5964e');
    ellipse(a+20,b+23,8,2,'#754f31');ellipse(a+20,b+24,2,2,'#ffda79');
  }
  if(c==='F'){
    ellipse(a+20,b+32,12,4,'#655f45');
    path([[a+15,b+28],[a+15,b+33],[a+25,b+33],[a+25,b+28]],'#4c5362',3);
    shape([[a+14,b+19],[a+26,b+19],[a+30,b+29],[a+10,b+29]],'#9e5555');
    ellipse(a+20,b+16,10,11,'#4d3a38');ellipse(a+20,b+17,7,7,'#e1ad7e');
    ellipse(a+17,b+17,1,1.3,'#563e39');ellipse(a+23,b+17,1,1.3,'#563e39');
    path([[a+11,b+14],[a+21,b+13],[a+27,b+15]],'#51403a',3);
    if(!state.talked)star(a+20,b+3+Math.sin(t/250)*1.7,5,'#fff0ac');
  }
}
function drawWaterBank(c,x,y,t){
  const a=x*40,b=y*40;
  const yy=state.room==='village'?y===2?b+4:b+36:b+37;
  const water=c==='~'||c==='s'||c==='='&&!state.bridge;
  if(!water)return;
  if(state.room==='village'){
    if(x===3)rect(a,b,4,40,'#9c9065');
    if(x===7)rect(a+36,b,4,40,'#9c9065');
    rect(a,yy-2,40,5,'#9c9065');
    path([[a+4,yy+(y===2?3:-3)],[a+35,yy+(y===2?3:-3)]],'#7bb9a6',1.1);
    for(let i=0;i<3;i++){
      const xx=a+7+i*11+Math.sin(t/490+i)*2;
      path([[xx,yy+2],[xx+1,yy-5],[xx+4,yy-9]],i%2?'#c1b677':'#697952',1.3);
    }
  }else if(state.room==='wind'){
    rect(a,b,3,40,'#4ca29b6a');rect(a+38,b,2,40,'#49958e69');
    ellipse(a+24,yy,6,1,'#70c7c766');
  }
}
function drawReflection(t){
  const f=Math.sin(t/300);
  // Stone stubs stand on the two banks; only the surface shows their missing span.
  for(const a of [186,244]){
    ellipse(a+5,228,10,5,'#1b3436');
    shape([[a,213],[a+11,213],[a+9,228],[a+1,228]],'#8b8d77');
    path([[a,213],[a+11,213]],'#c9c5a0',2);
  }
  ctx.save();ctx.beginPath();ctx.rect(200,118,40,123);ctx.clip();
  ctx.globalAlpha=.66;
  for(let i=0;i<5;i++){
    const yy=204+i*7,z=Math.sin(t/290+i)*2;
    shape([[199+z,yy],[242+z,yy+4],[242-z,yy+8],[199-z,yy+4]],i%2?'#58b7bd':'#97dfd2');
  }
  for(let i=0;i<5;i++){
    const yy=132+i*5;
    ellipse(220+Math.sin(t/180+i)*4,yy,10-i,1.6,'#f9d88a');
  }
  ctx.restore();star(220+f*3,140,5,'#ffe7a1');
}
