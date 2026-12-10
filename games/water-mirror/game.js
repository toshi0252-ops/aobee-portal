'use strict';
// An independent, three-room AOBEE prototype. No network state or Temple saves.
const $ = id => document.getElementById(id);
const ctx = $('map').getContext('2d');
const tile = 40;
const rooms = {
  village:{name:'第1章　水の消えた村',grid:[
    '########K##','#....B....#','#..~~~~~..#','#..~~~~~..#','#.........#',
    '#....F.##.#','#.........#','#...J..U..#','#.........#','###########'
  ],portals:{K:['hub',5,8,'up']}},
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
campaign.home.grid=rooms.village.grid;
Object.assign(rooms,campaign);
const isVillage=()=>state.room==='village'||state.room==='home';
const vectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
const hints={
 village:['舟のそばから北へ。水路の手前に村の子がいる。','水路の中央で北を向いて、向こうの鐘に投げ輪を当てよう。'],
 hub:['水鏡の扉には小さな鍵穴がある。西側から水の音がする。','左のアーチの先に、鍵を探しに行ってみよう。'],
 wind:['岸には橋脚しかないのに、水の中には橋が映っている。','金色が水に映る列に立って、向こう岸の風車に投げてみよう。'],
 vault:['石壁の細い格子から、向こう側の風見が見える。','左右の格子に向かって、投げ輪を一枚ずつ通そう。']
};
for(const {grid} of Object.values(rooms)) if(grid.length!==10||grid.some(r=>r.length!==11)) throw Error('Invalid room');
const hero = new Image();
hero.src = 'hero.webp?v=1';
let state, step, flight, hintLevel, lastKeyAt;
let stick=null;
const moveZone=$('moveZone'), knob=$('moveKnob');
const pulses = [];
const now = () => performance.now();
const cell = (x,y) => rooms[state.room].grid[y]?.[x] || '#';
const player = () => state.player;
const setStatus = text => {$('status').textContent=text;};
function sync() {
  $('chapterBadge').textContent='第'+(campaign[state.room]?.chapter||1)+'章 / 全5章';
  $('room').textContent=rooms[state.room].name;
  $('throw').disabled=!state.ring;
  $('items').textContent=[state.ring?'風の投げ輪':'',state.key?'青銅の鍵':'',state.shard?'水のかけら':''].filter(Boolean).join(' · ')||'ミナモ村';
  updateAction();
  $('objective').textContent=storyStatus[state.room]?storyStatus[state.room]():state.room==='village'?(state.bell?'北東の門から遺跡へ':state.ring?'投げ輪で水路の鐘を鳴らそう':state.talked?'ミナの話を聞こう':'村の様子を見てみよう'):state.room==='wind'?(state.bridge?'石橋を渡って奥へ':'水面の映り込みを見てみよう'):state.room==='hub'?(state.key?'北の扉へ':'西の水路で鍵を探そう'):'ふたつの風見を回そう';
}
function reset() {
  state={room:'village',player:{x:5,y:8,dir:'up'},talked:false,ring:false,bell:false,key:false,bridge:false,shortcut:false,west:false,east:false,shard:false,clear:false,flow:0,gaugeRead:false,tow:1,dockTruth:false,mark:false,drainOpen:false,drained:false,eastFlow:0,diverted:false,finalDrain:false,finalSplit:false,restoreVillage:false,homeWell:false,homeBoat:false};
  step=flight=null; hintLevel=0; lastKeyAt=0; releaseStick(); pulses.length=0;
  $('result').hidden=true;sync();setStatus('ミナモ村、朝。昨日まで舟が浮いていた場所に、今は土が見えている。');
}
const gateOpen = c => campaign[state.room]?campaignGate(c): (c==='K'&&state.bell)|| (c==='N'&&state.key)||(c==='R'&&state.shortcut)||c==='W'||c==='E'||c==='S';
const opened = c => (c==='='&&state.bridge)||(c==='G'&&state.west&&state.east);
function placePulse(x,y,color='#f9db89') {pulses.push({x,y,start:now(),color});}
function enter([room,x,y,dir]) {
  const oldChapter=campaign[state.room]?.chapter||1;
  state.room=room;state.player={x,y,dir};step=flight=null;hintLevel=0;pulses.length=0;
  const description={
    hub:'遺跡の奥で水音がする。村と違って、ここにはまだ水が残っている。',
    wind:'岸には橋脚がふたつだけ。でも、水に映っている形は……？',
    vault:'左右の壁に、風が通り抜ける細い格子がある。'
  };
  setStatus(campaign[room]?.description||description[room]);sync();
  if(campaign[room])saveCampaign(campaign[room].chapter!==oldChapter);
}
function move(dir) {
  if(state.clear||!vectors[dir]) return;
  const p=player();p.dir=dir;
  if(step&&now()-step.start<95){updateAction();return;}
  const [dx,dy]=vectors[dir],x=p.x+dx,y=p.y+dy,c=cell(x,y);
  const portal=rooms[state.room].portals[c];
  if(portal){
    if(gateOpen(c))enter(portal);
    else if(campaign[state.room])campaignNoGate();
    else setStatus(c==='K'?'門は閉まっている。水路の手前にいる子に聞いてみよう。':c==='N'?'青銅色の鍵穴。鍵があれば開きそうだ。':'内側からしか開かない脇の扉だ。');
    return;
  }
  if(campaign[state.room]&&campaignBlocked(dir,c,x,y))return;
  const walkable=campaign[state.room]?campaignFloor(c,x,y)||(state.room==='final'&&(c===':'||c==='*')&&state.restoreVillage):opened(c);
  if(c==='~'||c==='s'||c==='='&&!walkable||c==='o'){setStatus('水が深くて渡れない。');updateAction();return;}
  if(c==='G'&&!opened(c)){setStatus('扉の左右にある風見の紋が、まだ暗い。');return;}
  if(c==='.'||walkable){
    step={x:p.x,y:p.y,start:now()};p.x=x;p.y=y;
    if(state.room==='village'&&!state.talked&&x===5&&y===6)setStatus('水路の手前に村の子がいる。近くで「話す」を押してみよう。');
    updateAction();
  } else updateAction();
}
function findInteract() {
  const p=player(),[dx,dy]=vectors[p.dir],targets=['C','L','M','P','*',':','N','R','G','=','J','U','F','B','K','A','O','H','1','2','3','V','D'];
  const around=[[p.x+dx,p.y+dy],...[...Object.values(vectors)].map(([x,y])=>[p.x+x,p.y+y])];
  return around.find(([x,y])=>targets.includes(cell(x,y)));
}
function updateAction(){
  const target=findInteract();
  $('inspectLabel').textContent=target&&cell(...target)==='F'?(state.talked&&!state.ring?'話のつづき':'話す'):'調べる';
}
function inspect() {
  if(state.clear) return;
  const target=findInteract();
  if(!target){setStatus('近くに調べられる仕掛けはなさそうだ。');return;}
  const [x,y]=target,c=cell(x,y);
  if(campaign[state.room]&&campaignInspect(c,x,y))return;
  switch(c){
    case 'J':setStatus('底に泥がついた舟。舟をつないだ縄は、まだ濡れている。');break;
    case 'U':setStatus('井戸の釣瓶が底に着く音がした。ここも水がない。');break;
    case 'F':
      if(!state.talked){
        state.talked=true;sync();
        setStatus('ミナ「夜のうちに水が引いたの。弟と乗る舟も、もう浮かばない。水門を見に行きたいけど、遺跡の門を開ける鐘は水路の向こうで……」');
      }else if(!state.ring){
        state.ring=true;hintLevel=0;placePulse(x,y);sync();
        setStatus('あおびー「ぼくが見てくるよ」　ミナ「じゃあ、これ持ってって。水路の正面から投げれば、向こうの鐘に届くよ」');
      }else setStatus(state.bell?'ミナ「開いたね！ 北東の門を抜けると遺跡だよ。気をつけてね」':'ミナ「鐘と同じ列、水路のまんなかで北を向いて投げてみて」');
      break;
    case 'B':setStatus('門を開ける鐘だ。水路ごしに投げ輪が届きそう。');break;
    case 'K':setStatus(state.bell?'門が開いている。この先は遺跡だ。':'門から伸びた鎖が、水路の向こうの鐘につながっている。');break;
    case 'C':
      if(state.key){setStatus('小箱は空だ。');break;}
      state.key=true;placePulse(x,y);sync();setStatus('青銅の鍵を手に入れた！ 入口の鍵穴と同じ色だ。');break;
    case 'L':
      if(!state.shortcut){state.shortcut=true;placePulse(x,y);placePulse(3,9);setStatus('かんぬきを外した。南の扉から入口に戻れそうだ。');}
      else setStatus('南の脇の扉は開いている。');break;
    case 'M':
      if(!opened('G')){setStatus('台座には二つの風見の紋がある。');break;}
      placePulse(x,y);
      state.mirror=true;
      enter(['gauge',5,8,'up']);
      setStatus('水鏡の紋章に、舟が浮いている村が映った。今の景色じゃない。丘の量水所で、水の行き先を調べよう。');
      break;
    case 'P':setStatus(state.bridge?'風車が回り、橋がかかっている。':'羽根に橋と同じ刻印がある。');break;
    case '*':case ':':setStatus('格子の細い隙間の奥で、風見がかすかに揺れている。');break;
    case 'N':setStatus(state.key?'鍵が合った。扉の先へ進める。':'扉には青銅色の鍵穴がある。');break;
    case 'R':setStatus(state.shortcut?'脇の扉が開いている。':'かんぬきがかかっている。');break;
    case 'G':setStatus(opened(c)?'奥から淡い光がもれている。':'左右の風見の印がある。');break;
    default:setStatus(state.bridge?'石橋が上がった。向こう岸へ渡れそう。':'橋脚の間は空っぽ。でも水面にだけ石橋が見える。金の光は少し北に揺れている。');
  }
}
function impact(x,y,c) {
  if(campaign[state.room]&&campaignImpact(c,x,y))return;
  if(c==='B'&&!state.bell){state.bell=true;placePulse(x,y);placePulse(8,0);sync();setStatus('鐘が鳴り、北東の門が開いた。遺跡へ行ってみよう。');}
  if(c==='P'&&!state.bridge){state.bridge=true;placePulse(x,y);placePulse(5,5);setStatus('水面の金の光が弾けた！ 映っていた石橋が、水からせり上がる。');}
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
  if(state.clear||flight||!state.ring||$('chapterMenu').open) return;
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
  if(campaign[state.room]&&state.room!=='home'){campaignTile(c,x,y,t);return;}
  if(isVillage()&&c!== '~'&&c!=='K'){villageTile(c,x,y,t);return;}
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
    drawWaterBank(c,x,y,t);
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
      const rotation={N:0,S:Math.PI,W:-Math.PI/2,K:0,E:Math.PI/2,R:state.room==='wind'?Math.PI:-Math.PI/2}[c];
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
  tickStick(t);
  updateFlight(t);
  rooms[state.room].grid.forEach((row,y)=>[...row].forEach((c,x)=>tileDraw(c,x,y,t)));
  if(campaign[state.room]&&!isVillage()){drawRuinsAtmosphere(t);drawCampaignDetails(t);}
  if(isVillage()&&typeof drawVillageAtmosphere==='function')drawVillageAtmosphere(t);
  if((state.room==='hub'||state.room==='vault')&&typeof drawRuinsAtmosphere==='function')drawRuinsAtmosphere(t);
  if(state.room==='wind'&&typeof drawWindAtmosphere==='function')drawWindAtmosphere(t);
  if(state.room==='wind'&&!state.bridge)drawReflection(t);
  if(state.endingDue&&t>=state.endingDue)finishStory();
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
  if(e.metaKey||e.ctrlKey||e.altKey||state.clear||$('chapterMenu').open)return;
  const k=keyOf(e),dir=keys[k];if(dir){e.preventDefault();if(now()-lastKeyAt>=90||!e.repeat){lastKeyAt=now();move(dir);}return;}
  if(k==='b'){e.preventDefault();if(!e.repeat)throwRing();}
  if((k===' '||k==='Enter')&&!e.target.closest('button,a')){e.preventDefault();if(!e.repeat)inspect();}
});
// Floating touch joystick. Keep four directions so a throw lines up with its tile.
const stickClamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function releaseStick(pointerId){
  if(!stick||(pointerId!=null&&stick.id!==pointerId))return;
  const id=stick.id;
  stick=null;
  moveZone.classList.remove('active');
  knob.style.removeProperty('transform');
  if(moveZone.hasPointerCapture(id))moveZone.releasePointerCapture(id);
}
function tickStick(t){
  if(!stick?.dir||t<stick.next)return;
  move(stick.dir);
  stick.next=t+Math.round(220-108*stick.strength);
}
moveZone.addEventListener('pointerdown',e=>{
  if(stick||state.clear||$('chapterMenu').open||e.button!==0)return;
  e.preventDefault();
  const rect=moveZone.getBoundingClientRect();
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dir:null,next:0,strength:0};
  moveZone.setPointerCapture(e.pointerId);
  moveZone.style.setProperty('--origin-x',stickClamp(e.clientX-rect.left,32,rect.width-32)+'px');
  moveZone.style.setProperty('--origin-y',stickClamp(e.clientY-rect.top,32,rect.height-32)+'px');
  moveZone.classList.add('active');
});
moveZone.addEventListener('pointermove',e=>{
  if(!stick||stick.id!==e.pointerId)return;
  e.preventDefault();
  const dx=e.clientX-stick.x,dy=e.clientY-stick.y, dist=Math.hypot(dx,dy), factor=Math.min(dist,24)/(dist||1);
  knob.style.transform='translate('+dx*factor+'px,'+dy*factor+'px)';
  if(dist<9){stick.dir=null;return;}
  let dir=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
  // Slightly favor the current axis near diagonals to avoid flicker.
  if(stick.dir&&(Math.abs(Math.abs(dx)-Math.abs(dy))<7)){
    if((stick.dir==='left'&&dx<0)||(stick.dir==='right'&&dx>0)||
      (stick.dir==='up'&&dy<0)||(stick.dir==='down'&&dy>0))dir=stick.dir;
  }
  stick.strength=stickClamp((dist-9)/32,0,1);
  if(stick.dir!==dir){stick.dir=dir;stick.next=0;tickStick(now());}
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])
  moveZone.addEventListener(event,e=>releaseStick(e.pointerId));
for(const event of ['blur','resize','orientationchange'])
  window.addEventListener(event,()=>releaseStick());
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseStick();});
// Keep the action thumb usable while the other finger owns the joystick.
for(const [id,action] of [['inspect',inspect],['throw',throwRing]]){
  const button=$(id);
  let lastTouch=-Infinity;
  button.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    e.preventDefault();lastTouch=now();action();
  });
  button.addEventListener('click',e=>{
    if(e.pointerType==='touch'||(e.detail!==0&&now()-lastTouch<700))return;
    action();
  });
}
$('again').onclick=()=>replayOpening();
$('hint').onclick=()=>{
  if(state.clear)return;
  if(state.room==='village'){
    if(state.bell){setStatus('開いた門は地図の右上。水路の右側から回り込めるよ。');return;}
    if(!state.ring){setStatus(state.talked?'「話のつづき」を押して、ミナの話を最後まで聞いてみよう。':hints.village[0]);return;}
    setStatus(hints.village[1]);return;
  }
  const text=(campaignHints[state.room]||hints[state.room])[Math.min(1,hintLevel++)];
  setStatus(text);
};

const saveKey='aobee-water-mirror-v1';
let progress={last:null,points:{}};
try{
 const old=JSON.parse(localStorage.getItem(saveKey)||'null');
 if(old&&typeof old.points==='object'&&old.points&&!Array.isArray(old.points))progress=old;
}catch{}
function validSave(s,chapter){
 if(!s||!s.player||!vectors[s.player.dir])return false;
 if(s.room==='village'&&s.ring===false)return !chapter||chapter===1;
 if(!Object.hasOwn(campaign,s.room)||s.ring!==true)return false;
 const r=campaign[s.room];
 return (!chapter||r.chapter===chapter)&&Number.isInteger(s.player.x)&&Number.isInteger(s.player.y)&&
  !!r.grid[s.player.y]?.[s.player.x]&&Number.isInteger(s.tow)&&s.tow>=1&&s.tow<=3&&
  [s.flow,s.eastFlow].every(v=>Number.isInteger(v)&&v>=0&&v<3);
}
function writeProgress(){try{localStorage.setItem(saveKey,JSON.stringify(progress));}catch{}}
function replayOpening(){
 reset();progress.last={room:'village',ring:false,player:{x:5,y:8,dir:'up'}};writeProgress();
}
function saveCampaign(newChapter=false){
 if(!campaign[state.room])return;
 const snapshot=Object.assign({},state,{player:{...state.player},endingDue:null});
 if(state.room==='home'&&!snapshot.clear)snapshot.homeBoat=false;
 const i=campaign[state.room].chapter;
 if(newChapter&&!progress.points[i])progress.points[i]=snapshot;
 progress.last=snapshot;writeProgress();
}
function restore(s){
 if(s.room==='village'&&s.ring===false){reset();return;}
 state={...s,player:{...s.player},endingDue:null};
 step=flight=null;hintLevel=0;lastKeyAt=0;releaseStick();pulses.length=0;
 $('result').hidden=!state.clear;
 sync();
 if(state.clear){
  $('resultNote').textContent=state.shard?'水のかけらも、旅の思い出に。':'井戸の水音が、また村の朝に帰ってきた。';
  setStatus('全5章クリア。章選択から、もう一度旅に出られる。');
 }else setStatus(campaign[state.room].description);
}
function finishStory(){
 state.endingDue=null;
 if(state.clear)return;
 state.clear=true;flight=null;releaseStick();
 $('resultNote').textContent=state.shard?'水のかけらも、旅の思い出に。':'井戸の水音が、また村の朝に帰ってきた。';
 $('result').hidden=false;$('again').focus();
 setStatus('あおびー「うん。あの絵と、同じだ」');
 saveCampaign();
}
$('chapterButton').onclick=()=>{
 releaseStick();
 const list=$('chapterList');list.replaceChildren();
 for(let i=1;i<=5;i++){
  const b=document.createElement('button');
  b.type='button';b.textContent='第'+i+'章　'+chapterNames[i-1];
  b.disabled=i!==1&&!validSave(progress.points[i],i);
  b.onclick=()=>{$('chapterMenu').close();if(i===1){replayOpening();}else{restore(progress.points[i]);saveCampaign();}};
  list.append(b);
 }
 $('chapterMenu').showModal();
};
reset();
if(validSave(progress.last))restore(progress.last);
requestAnimationFrame(draw);

