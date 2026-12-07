'use strict';
// An independent, three-room AOBEE prototype. No network state or Temple saves.
const $ = id => document.getElementById(id);
const ctx = $('map').getContext('2d');
const tile = 40;
const rooms = {
  hub:{name:'水鏡の入口',grid:[
    '#####N#####','#.........#','#~~.....~~#','#..#...#..#','#.........#',
    'W.........#','#.........#','#.........#','R.........#','###########'
  ],portals:{N:['vault',5,8,'up'],W:['wind',9,5,'left'],R:['wind',3,8,'up']}},
  wind:{name:'風渡りの水路',grid:[
    '###########','#....~....#','#.C..~....#','#..P.~....#','#....~.#..#',
    '#....=....E','#....~....#','#.L.s~....#','#....~....#','###R#######'
  ],portals:{E:['hub',1,5,'right'],R:['hub',1,8,'right']}},
  vault:{name:'ふたつの風見の間',grid:[
    '###########','#.........#','#....M....#','#.*.....*.#','##:##G##:##',
    '#.........#','#...#...#.#','#.........#','#.........#','#####S#####'
  ],portals:{S:['hub',5,1,'down']}}
};
const vectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
const hints={
 hub:['水鏡の扉には小さな鍵穴がある。西側から水の音がする。','左のアーチの先に、鍵を探しに行ってみよう。'],
 wind:['水の向こうの風車と、橋に同じ模様がついている。','風車と同じ高さの岸に立ち、水の向こうを向いて投げてみよう。'],
 vault:['石壁の細い格子から、向こう側の風見が見える。','左右の格子に向かって、投げ輪を一枚ずつ通そう。']
};
for(const {grid} of Object.values(rooms)) if(grid.length!==10||grid.some(r=>r.length!==11)) throw Error('Invalid room');
const hero = new Image();
hero.src = 'hero.webp?v=1';
let state, step, flight, fx, hintLevel, buttonDir, repeat, lastKeyAt;
const pulses = [];
const now = () => performance.now();
const cell = (x,y) => rooms[state.room].grid[y]?.[x] || '#';
const player = () => state.player;
const setStatus = text => {$('status').textContent=text;};
function sync() {
  $('room').textContent=rooms[state.room].name;
  $('items').textContent=['風の投げ輪',state.key?'青銅の鍵':'',state.shard?'水のかけら':''].filter(Boolean).join(' · ');
}
function reset() {
  state={room:'hub',player:{x:5,y:8,dir:'up'},key:false,bridge:false,shortcut:false,west:false,east:false,shard:false,clear:false};
  step=flight=fx=null; hintLevel=0; lastKeyAt=0; buttonDir=null; clearInterval(repeat); pulses.length=0;
  $('result').hidden=true;sync();setStatus('水の音がする。まずは遺跡の中を見てみよう。');
}
const gateOpen = c => (c==='N'&&state.key)||(c==='R'&&state.shortcut)||c==='W'||c==='E'||c==='S';
const opened = c => (c==='='&&state.bridge)||(c==='G'&&state.west&&state.east);
function placePulse(x,y,color='#f9db89') {pulses.push({x,y,start:now(),color});}
function enter([room,x,y,dir]) {
  state.room=room;state.player={x,y,dir};step=flight=null;hintLevel=0;pulses.length=0;
  const description={
    hub:'水音が広間に響いている。',
    wind:'水路で道が途切れている。向こう岸に何か回るものが見える。',
    vault:'左右の壁に、風が通り抜ける細い格子がある。'
  };
  setStatus(description[room]);sync();
}
function move(dir) {
  if(state.clear||!vectors[dir]) return;
  const p=player();p.dir=dir;
  if(step&&now()-step.start<95) return;
  const [dx,dy]=vectors[dir],x=p.x+dx,y=p.y+dy,c=cell(x,y);
  const portal=rooms[state.room].portals[c];
  if(portal){
    if(gateOpen(c))enter(portal);
    else setStatus(c==='N'?'青銅色の鍵穴。鍵があれば開きそうだ。':'内側からしか開かない脇の扉だ。');
    return;
  }
  if(c==='~'||c==='s'||c==='='&&!state.bridge){setStatus('水が深くて渡れない。');return;}
  if(c==='G'&&!opened(c)){setStatus('扉の左右にある風見の紋が、まだ暗い。');return;}
  if(c==='.'||opened(c)){step={x:p.x,y:p.y,start:now()};p.x=x;p.y=y;}
}
function findInteract() {
  const p=player(),[dx,dy]=vectors[p.dir],targets=['C','L','M','P','*',':','N','R','G','='];
  const around=[[p.x+dx,p.y+dy],...[...Object.values(vectors)].map(([x,y])=>[p.x+x,p.y+y])];
  return around.find(([x,y])=>targets.includes(cell(x,y)));
}
function inspect() {
  if(state.clear) return;
  const target=findInteract();
  if(!target){setStatus('近くに調べられる仕掛けはなさそうだ。');return;}
  const [x,y]=target,c=cell(x,y);
  switch(c){
    case 'C':
      if(state.key){setStatus('小箱は空だ。');break;}
      state.key=true;placePulse(x,y);sync();setStatus('青銅の鍵を手に入れた！ 入口の鍵穴と同じ色だ。');break;
    case 'L':
      if(!state.shortcut){state.shortcut=true;placePulse(x,y);placePulse(3,9);setStatus('かんぬきを外した。南の扉から入口に戻れそうだ。');}
      else setStatus('南の脇の扉は開いている。');break;
    case 'M':
      if(!opened('G')){setStatus('台座には二つの風見の紋がある。');break;}
      state.clear=true; flight=null;buttonDir=null;clearInterval(repeat);
      $('resultNote').textContent=state.shard?'水のかけらも見つけたよ。':'水路には、寄り道で見つかるものもあるよ。';
      $('result').hidden=false;$('again').focus();setStatus('遺跡を踏破した！');break;
    case 'P':setStatus(state.bridge?'風車が回り、橋がかかっている。':'羽根に橋と同じ刻印がある。');break;
    case '*':case ':':setStatus('格子の細い隙間の奥で、風見がかすかに揺れている。');break;
    case 'N':setStatus(state.key?'鍵が合った。扉の先へ進める。':'扉には青銅色の鍵穴がある。');break;
    case 'R':setStatus(state.shortcut?'脇の扉が開いている。':'かんぬきがかかっている。');break;
    case 'G':setStatus(opened(c)?'奥から淡い光がもれている。':'左右の風見の印がある。');break;
    default:setStatus('橋の受け具に、風車の刻印がある。');
  }
}
function impact(x,y,c) {
  if(c==='P'&&!state.bridge){state.bridge=true;placePulse(x,y);placePulse(5,5);setStatus('羽根が回った！ 水路の橋がせり上がる。');}
  if(c==='*'){
    const side=x<5?'west':'east';
    if(!state[side]){state[side]=true;placePulse(x,y);
      if(opened('G')){placePulse(5,4);setStatus('二つの風見がそろい、奥の扉が開いた。');}
      else setStatus('風見の印に灯りがともった。');
    }
  }
  if(c==='s'&&!state.shard&&!flight.cargo){flight.cargo=true;placePulse(x,y,'#a5f8ff');}
}
function throwRing(){
  if(state.clear||flight) return;
  const p=player(),[dx,dy]=vectors[p.dir];
  flight={x:p.x,y:p.y,fromX:p.x,fromY:p.y,dx,dy,n:0,returning:false,cargo:false,start:now(),due:now()+65};
}
function updateFlight(t){
  if(!flight||t<flight.due) return;
  const f=flight,p=player();
  const finish=()=>{
    if(f.cargo){state.shard=true;sync();setStatus('投げ輪が、水のかけらを拾って戻ってきた！');}
    flight=null;
  };
  if(f.returning&&Math.abs(f.x-p.x)+Math.abs(f.y-p.y)===0){finish();return;}
  const x=f.x+(f.returning?Math.sign(p.x-f.x):f.dx),y=f.y+(f.returning?Math.sign(p.y-f.y):f.dy),c=cell(x,y);
  if(!f.returning&&(f.n>=5||c==='#'||c==='G'&&!opened(c)||rooms[state.room].portals[c])){
    if(!f.n)placePulse(f.x,f.y,'#9acbd9');
    f.returning=true;f.due=t+45;return;
  }
  f.fromX=f.x;f.fromY=f.y;f.x=x;f.y=y;f.n++;f.start=t;f.due=t+76;
  if(!f.returning) impact(x,y,c);
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}
function path(points,color,width=2){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
function star(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,k=i%2?r*.37:r;ctx[i?'lineTo':'moveTo'](x+Math.cos(a)*k,y+Math.sin(a)*k);}
  ctx.closePath();ctx.fill();
}
function tileDraw(c,x,y,t){
  const a=x*tile,b=y*tile,shade=(x*7+y*19)%7;
  rect(a,b,tile,tile,[(state.room==='wind'?'#24434a':'#29464b'),'#2c4b50','#2f4b51','#315057','#2a484d','#28484c','#304b4a'][shade]);
  if(c==='.'&&((state.room==='hub'&&(x===5||y===5))||(state.room==='vault'&&x===5&&y>4))){
    rect(a+3,b+2,34,36,'#81977928');path([[a+4,b+38],[a+4,b+3],[a+36,b+3],[a+36,b+38]],'#92a9802e',1);
  }
  rect(a,b+39,40,1,'#132f383f');rect(a+39,b,1,40,'#122c342f');
  if((x*11+y*7)%5===1){path([[a+4,b+23],[a+8,b+21],[a+12,b+24]],'#7dae904c',1);rect(a+8,b+18,2,2,'#abc99a55');}
  if(c==='~'||c==='='&&!opened(c)||c==='s'){
    rect(a,b,40,40,y%2?'#165369':'#184d64');rect(a,b,40,3,'#45929552');
    for(let i=0;i<3;i++){let q=(t/90+x*7+y*3+i*11)%31;path([[a+q,b+10+i*10],[a+q+5,b+10+i*10]],'#91edf248',1);}
    if(c==='s'&&!state.shard&&!flight?.cargo){ellipse(a+20,b+23,12,8,'#277688');star(a+20,b+19+Math.sin(t/220)*2,11,'#a7eeff');}
  }
  if(c==='#'||c==='G'&&!opened(c)){
    rect(a,b,40,40,'#183237');rect(a+1,b+1,38,27,c==='G'?'#796d53':'#486361');
    rect(a+1,b+28,38,7,'#263f41');path([[a+2,b+2],[a+37,b+2]],'#789089',2);
    path([[a+2,b+14],[a+37,b+14]],'#233b3b',1);path([[a+(shade+3)*3,b+3],[a+(shade+3)*3,b+14]],'#283f41',1);
    if(c==='G'){star(a+12,b+18,7,state.west?'#fff4a2':'#aa9d72');star(a+28,b+18,7,state.east?'#fff4a2':'#aa9d72');}
    else if(shade<=1){path([[a+9,b+4],[a+8,b+16],[a+13,b+29]],'#79a984',2);ellipse(a+9,b+16,4,2,'#91b888');}
  }
  if(c==='='&&opened(c)||c==='G'&&opened(c)){
    for(let i=0;i<5;i++)rect(a+2,b+i*8,36,6,i%2?'#9e7752':'#b39368');
    rect(a+3,b,3,40,'#e6c17d');rect(a+34,b,3,40,'#e6c17d');
  }
  if(c===':'){
    rect(a,b+3,40,33,'#142e37');rect(a,b,40,4,'#778e82');rect(a,b+33,40,6,'#516a63');
    for(let i=0;i<4;i++)rect(a+4+i*10,b+4,3,29,'#759995');
  }
  const portal=rooms[state.room].portals[c];
  if(portal){
    ellipse(a+20,b+(c==='N'?27:23),17,15,'#70634e');
    ellipse(a+20,b+(c==='N'?27:23),12,12,gateOpen(c)?'#16323d':'#413b39');
    rect(a+4,b+34,32,5,'#b29b72');
    if(!gateOpen(c))star(a+20,b+23,6,'#f0cb82');
    else {
      const rotation={N:0,S:Math.PI,W:-Math.PI/2,E:Math.PI/2,R:state.room==='wind'?Math.PI:-Math.PI/2}[c];
      ctx.save();ctx.translate(a+20,b+23);ctx.rotate(rotation);
      path([[-7,2],[0,-4],[7,2]],'#b0e0ce');ctx.restore();
    }
  }
  if(c==='C'){
    ellipse(a+20,b+28,15,6,'#182c30');
    rect(a+8,b+13,24,17,'#925943');rect(a+8,b+(state.key?9:13),24,6,'#d7a45e');
    rect(a+18,b+17,5,7,'#ffe398');rect(a+8,b+27,24,3,'#dfa85a');
  }
  if(c==='L'){
    rect(a+8,b+27,24,7,'#182e36');rect(a+10,b+23,20,6,'#839782');
    path([[a+20,b+25],[a+(state.shortcut?30:11),b+12]],'#ffe09b',4);
    ellipse(a+(state.shortcut?30:11),b+12,4,4,'#e5a156');
  }
  if(c==='P'||c==='*'){
    const on=c==='P'?state.bridge:x<5?state.west:state.east;
    ellipse(a+20,b+30,11,5,'#132d39');rect(a+18,b+13,4,17,'#bc9d73');
    ctx.save();ctx.translate(a+20,b+15);ctx.rotate(on?t/380:Math.PI/8);
    for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);rect(0,-3,13,6,on?'#fff1a5':'#a4d6c6');}
    ctx.restore();ellipse(a+20,b+15,4,4,'#eff9d6');
  }
  if(c==='M'){
    ellipse(a+20,b+26,18,10,'#162c37');ellipse(a+20,b+20,15,10,'#bda678');
    ellipse(a+20,b+16,11,6,'#266977');star(a+20,b+12+Math.sin(t/180)*2,11,'#e7ffe8');
  }
}
function draw(t){
  updateFlight(t);
  rooms[state.room].grid.forEach((row,y)=>[...row].forEach((c,x)=>tileDraw(c,x,y,t)));
  for(let i=pulses.length-1;i>=0;i--){
    const q=pulses[i],p=(t-q.start)/540;if(p>=1){pulses.splice(i,1);continue;}
    ctx.globalAlpha=1-Math.max(p,0);ctx.strokeStyle=q.color;ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(q.x*40+20,q.y*40+20,Math.max(3,8+p*29),0,7);ctx.stroke();ctx.globalAlpha=1;
  }
  const p=player(),k=step?Math.min(1,Math.max(0,(t-step.start)/116)):1;
  const X=(step?step.x*(1-k)+p.x*k:p.x)*40+20,Y=(step?step.y*(1-k)+p.y*k:p.y)*40+21;
  ellipse(X,Y+11,13,5,'#112932b8');const [dx,dy]=vectors[p.dir];
  path([[X+dx*17-dy*3,Y+dy*17+dx*3],[X+dx*23,Y+dy*23],[X+dx*17+dy*3,Y+dy*17-dx*3]],'#ffe79f');
  if(hero.complete&&hero.naturalWidth){
    const i={down:0,up:1,left:2,right:3}[p.dir];ctx.drawImage(hero,i*72,0,72,80,X-21,Y-29-(k<1?Math.sin(k*Math.PI)*3:0),42,47);
  }else ellipse(X,Y,11,15,'#6bd5ed');
  if(flight){
    const f=flight,r=Math.min(1,Math.max(0,(t-f.start)/75)),x=(f.fromX*(1-r)+f.x*r)*40+20,y=(f.fromY*(1-r)+f.y*r)*40+20;
    ctx.save();ctx.translate(x,y);ctx.rotate(t/38);path([[-8,6],[-1,-6],[8,3]],'#ffe39e',4);
    if(f.cargo)star(0,0,6,'#98f0ff');ctx.restore();
  }
  requestAnimationFrame(draw);
}
const keyOf=e=>e.key.length===1?e.key.toLowerCase():e.key;
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||state.clear)return;
  const k=keyOf(e),dir=keys[k];if(dir){e.preventDefault();if(now()-lastKeyAt>=90||!e.repeat){lastKeyAt=now();move(dir);}return;}
  if(k==='b'){e.preventDefault();if(!e.repeat)throwRing();}
  if((k===' '||k==='Enter')&&!e.target.closest('button,a')){e.preventDefault();if(!e.repeat)inspect();}
});
for(const button of document.querySelectorAll('[data-dir]')){
  button.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    button.setPointerCapture(e.pointerId);clearInterval(repeat);
    buttonDir=button.dataset.dir;move(buttonDir);
    repeat=setInterval(()=>{if(buttonDir)move(buttonDir);},119);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    button.addEventListener(name,()=>{if(buttonDir===button.dataset.dir){buttonDir=null;clearInterval(repeat);}});
  button.addEventListener('click',e=>{if(e.detail===0)move(button.dataset.dir);});
}
window.addEventListener('blur',()=>{buttonDir=null;clearInterval(repeat);});
$('inspect').onclick=inspect;$('throw').onclick=throwRing;$('again').onclick=reset;
$('hint').onclick=()=>{if(!state.clear)setStatus(hints[state.room][Math.min(1,hintLevel++)]);};
reset(); requestAnimationFrame(draw);
