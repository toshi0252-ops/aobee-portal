/* Action combat: attacks are separate from interaction; story outcomes remain unchanged. */
var TempleCombat=(()=>{
 const weapons={sword:{name:'剣',damage:1,reach:1,width:1,cooldown:360,break:1},spear:{name:'槍',damage:2,reach:3,width:0,cooldown:340,break:1},hammer:{name:'ハンマー',damage:3,reach:1,width:1,cooldown:570,break:3}};
 const armors={travel:{name:'旅装',distance:3,cost:20,shield:0,recharge:0},leaf:{name:'守り手の胴衣',distance:2,cost:24,shield:1,recharge:8000},iron:{name:'星鉄の鎧',distance:1,cost:30,shield:2,recharge:12000}};
 const seeds={field_ch2_dungeon_hall:[[16,10,'rush']],field_ch2_dungeon_key:[[15,11,'shield']],field_ch2_dungeon_vault:[[9,6,'shield'],[15,6,'rush'],[12,9,'archer']],field_ch3_dungeon_hall:[[16,10,'archer']],field_ch3_dungeon_key:[[15,11,'shield']],field_ch3_dungeon_vault:[[9,6,'shield'],[15,6,'rush'],[12,9,'archer']],field_ch4_dungeon_hall:[[16,10,'rush']],field_ch4_dungeon_key:[[15,11,'archer']],field_ch4_dungeon_vault:[[9,6,'shield'],[15,6,'rush'],[12,9,'archer'],[6,12,'rush']],field_ch5_dungeon_hall:[[16,10,'archer']],field_ch5_dungeon_key:[[15,11,'shield']],field_ch5_dungeon_vault:[[9,6,'shield'],[15,6,'rush'],[12,9,'archer'],[6,12,'rush']],field_dungeon_hall:[[16,10,'rush']],field_dungeon_key:[[15,11,'shield']],field_dungeon_vault:[[9,6,'shield'],[15,6,'rush'],[12,9,'archer']],field_meadow:[[17,8,'rush'],[6,5,'rush'],[7,12,'shield'],[19,13,'rush']],field_river:[[18,8,'rush'],[5,6,'rush'],[19,12,'shield']],field_deep:[[10,5,'rush'],[18,10,'shield'],[5,11,'rush'],[16,13,'rush']],field_cave:[[12,7,'rush'],[19,9,'shield'],[6,12,'rush']],field_falls:[[5,6,'rush'],[18,6,'shield'],[17,12,'rush']],field_ch2_grove:[[8,10,'rush'],[18,12,'shield']],field_ch3_cove:[[7,10,'rush'],[18,11,'rush']],field_ch4_terrace:[[11,11,'rush'],[17,10,'shield']],field_ch5_garden:[[7,10,'rush'],[15,11,'shield']],ch2_hub:[[9,11,'rush'],[18,6,'archer'],[15,12,'rush']],ch2_water:[[19,11,'archer'],[5,12,'rush'],[15,6,'shield']],ch3_shore:[[15,9,'shield'],[19,12,'archer'],[15,13,'rush']],ch4_storage:[[9,13,'shield'],[20,13,'archer'],[5,8,'rush']],ch5_court:[[15,12,'rush'],[9,8,'archer'],[19,5,'shield']]};
 let armor='travel',shards=0,levels={},bossLife={},mobs={},clock=0,energy=100,guardUntil=0,guardAt=-Infinity,dodgeUntil=0,lastDodge=-Infinity,lastAttack=-Infinity,lastHurt=-Infinity,combo=0,shield=0,rechargeAt=0;
 let previousArea='';let armorPools={};let lastWeapon='';let hitStop=0;let effects=[],projectiles=[],actorStates=new WeakMap(),audio=null,sound=true;
 const beforeAction=action;
 const active=()=>s101CanInteract()&&!playMenuOpen&&!chapterClearOpen&&!document.hidden;
 const direction=()=>({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[player.dir];
 let swordSwing=null,swordVisual=null,attackPointer=null,bufferUntil=-Infinity,bufferArea='';
 const heroPosition=()=>typeof TempleFreeMove==='object'?TempleFreeMove.position():player;
 const aim=()=>typeof TempleFreeMove==='object'?TempleFreeMove.facing():direction();
 const freeActors=()=>area==='forest'||area.startsWith('field_');
 function actorPose(e){const a=actorStates.get(e);return freeActors()&&a&&Number.isFinite(a.x)&&Math.round(a.x)===e.x&&Math.round(a.y)===e.y?{x:a.x,y:a.y}:e;}
 function lineClear(from,to){const dx=to.x-from.x,dy=to.y-from.y,steps=Math.ceil(Math.hypot(dx,dy)*12);for(let i=1;i<steps;i++){const x=Math.round(from.x+dx*i/steps),y=Math.round(from.y+dy*i/steps);if((x===Math.round(from.x)&&y===Math.round(from.y))||(x===Math.round(to.x)&&y===Math.round(to.y)))continue;if(wall(x,y))return false;}return true;}
 function swordArc(target,from,to){const p=heroPosition(),dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);if(d>1.85||!lineClear(p,target))return false;if(d<.25)return true;const angle=Math.atan2(Math.sin(Math.atan2(dy,dx)-swordSwing.angle),Math.cos(Math.atan2(dy,dx)-swordSwing.angle));const padding=Math.min(.75,Math.asin(Math.min(1,.28/d)));return angle>=from-padding&&angle<=to+padding;}
 const level=key=>levels[key]||0;
 function boss(){if(typeof TempleExpansion==='object'&&TempleExpansion.boss())return TempleExpansion.boss();
  if(typeof TempleFields==='object'){const v=TempleFields.vaultBoss();if(v)return v;}
  if(area==='ruins'&&ruinKey&&ruinBossHP>0&&bossIntro)return {id:'guardian',name:'遺跡の守護機械',x:ruinBossX,y:ruinBossY,max:5,remaining:ruinBossHP/5,open:!bossWarnAt&&bossAttackAt>0&&bossAttackAt-simulationTime>650&&guardianRecovery&&!guardianStrikes,story:true,hint:guardianStrikes?'次の放出を待とう':'赤い光を避け、放出後に反撃'};
  if(area==='seal'&&['cooperate','battle'].includes(chapter1Story.mode)){const spent=shadowWindow===sealNextAt&&shadowStrikes>=2;return {id:'shadow',name:'星喰いの影',x:12,y:4,max:9,remaining:chapter1Story.bossHP/9,open:chapter1Story.mode==='battle'&&sealCycle==='open'&&!spent,story:true,hint:chapter1Story.mode==='cooperate'?'西の協力台から合図':spent?'次の放出を待とう':'光の放出後に反撃'};}
  if(!['ch2_tower4','ch3_beacon','ch4_scribe','ch5_core'].includes(area))return null;
  const c2=TempleChapter2.getState(),c3=TempleChapter3.getState(),c4=TempleChapter4.getState(),c5=TempleChapter5.getState();
  if(area==='ch2_tower4'&&!c2.stopped)return {id:'root',name:'根の番人',x:12,y:5,max:3,remaining:(4-c2.bossStage)/3,open:TempleChapter2.getBattleState().cycle==='open'&&(c2.bossStage===1||c2.bossStage===2&&c2.redirected),story:true,api:TempleChapter2,hint:c2.bossStage===3?(c2.held?'放出後、北の停止端末を調べる':'西の協力台で合図'):c2.bossStage===2&&!c2.redirected?'西の光路端末を切り替える':'光が金色になったら武器で反撃'};
  if(area==='ch3_beacon'&&!c3.stopped)return {id:'tide',name:'潮の番人',x:12,y:5,max:3,remaining:(3-c3.valves.filter(Boolean).length)/3,open:false,story:true,hint:c3.valves.every(Boolean)?'放出後、北の停止端末を調べる':'敵の波を避け、放出後に左右の水門を固定 '+c3.valves.filter(Boolean).length+'/2'};
  if(area==='ch4_scribe'&&!c4.scribeStopped)return {id:'scribe',name:'忘却の書記',x:12,y:5,max:4,remaining:(4-Number(c4.backup)-c4.protected)/4,open:false,story:true,hint:!c4.backup?'西の端末で原本を複製する':'放出後、昔の事故→島の封鎖→最近の変更 '+c4.protected+'/3'};
  if(area==='ch5_core'&&!c5.networkBalanced)return {id:'core',name:'星の番人',x:12,y:5,max:10,remaining:(10-c5.relays.filter(Boolean).length-c5.hits-Number(c5.warubeeHeld)-Number(c5.mioReady))/10,open:c5.battleStarted&&c5.stage===2&&TempleChapter5.getBattleState().cycle==='open',story:true,api:TempleChapter5,hint:!c5.battleStarted?'北の星核端末を調べる':c5.stage===1?'放出後、四地域の端末を同期 '+c5.relays.filter(Boolean).length+'/4':c5.stage===2?'放出後、北の防衛端末を攻撃 '+c5.hits+'/3':!c5.warubeeHeld?'西の協力台で合図':!c5.mioReady?'東の観測端末を確認':'放出後、北の星核端末で復旧'};
  return null;
 }
 function life(b){if(b.story)return {hp:Math.max(1,Math.round(b.max*b.remaining)),stagger:0,until:0};if(bossLife[b.id])return {...bossLife[b.id],hp:Math.min(bossLife[b.id].hp,Math.max(1,Math.ceil(b.max*b.remaining)))};return {hp:Math.max(1,Math.ceil(b.max*b.remaining)),stagger:0,until:0}}
 let guardianRecovery=false,guardianWarning=false,guardianStrikes=0,shadowWindow=-1,shadowStrikes=0;
 function storyStrike(b,damage){
  if(!b.open){fx(b.x,b.y,b.hint,'#b8cfe7');return false;}
  if(b.id==='root'||b.id==='core'){if(!b.api.weaponStrike())return false;fx(b.x,b.y,'回路遮断！','#fff1a1');tone('hit');return true;}
  const amount=damage>=3?2:1;
  if(b.id==='guardian'){
   if(guardianStrikes>=1){fx(b.x,b.y,'次の放出を待とう','#b8cfe7');return false;}
   guardianStrikes++;ruinBossHP=Math.max(0,ruinBossHP-amount);fx(b.x,b.y,'弱点 −'+amount,'#fff1a1');if(!ruinBossHP)defeat(b);
  }else if(b.id==='shadow'){
   if(shadowWindow!==sealNextAt){shadowWindow=sealNextAt;shadowStrikes=0;}
   if(shadowStrikes>=2){fx(b.x,b.y,'次の放出を待とう','#b8cfe7');return false;}
   shadowStrikes++;const old=sealStage();chapter1Story.bossHP=Math.max(0,chapter1Story.bossHP-amount);fx(b.x,b.y,'弱点 −'+amount,'#fff1a1');
   if(!chapter1Story.bossHP)defeat(b);else if(sealStage()!==old){sealCycle='waiting';sealNextAt=0;}
  }else return false;
  tone('hit');return true;
 }
 let finishOrigin=null;
 function finishAt(x,y,fn){const actor=player,place=area,position={x:player.x,y:player.y,dir:player.dir},previous=finishOrigin;finishOrigin=previous||{actor,place,position};player.x=x;player.y=y;player.dir='up';try{return fn()}finally{if(player===actor&&area===place)Object.assign(player,position);finishOrigin=previous;templeMove=null}}
 function tone(kind){if(!sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio??=new AC();audio.resume();const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;o.type=kind==='hammer'?'triangle':'sine';o.frequency.setValueAtTime(kind==='parry'?850:kind==='hammer'?125:kind==='hit'?420:260,now);o.frequency.exponentialRampToValueAtTime(kind==='parry'?1200:80,now+.1);g.gain.setValueAtTime(.035,now);g.gain.exponentialRampToValueAtTime(.001,now+.13);o.connect(g);g.connect(audio.destination);o.start(now);o.stop(now+.14)}catch{}}
 function fx(x,y,text,color='#ffe3a0'){effects.push({x,y,text,color,at:clock});effects=effects.slice(-28)}
 function award(amount,x,y){shards+=amount;fx(x,y,'星片 +'+amount,'#a8ffda');syncEquipment()}
 function actors(){return area==='forest'?enemy:(mobs[area]||[])}
 function stateFor(e,index){let state=actorStates.get(e);if(!state){const kind=['rush','shield','archer'].includes(e.kind)?e.kind:['rush','shield'][index%2];e.kind=kind;state={phase:'idle',due:clock+500,dir:[0,1],kind,x:e.x,y:e.y};actorStates.set(e,state)}return state}
 function forestMove(e,a,dx,dy){if(Math.round(a.x)!==e.x||Math.round(a.y)!==e.y){a.x=e.x;a.y=e.y;}const p=heroPosition();for(const [vx,vy] of [[dx,0],[0,dy]]){if(!vx&&!vy)continue;const x=a.x+vx,y=a.y+vy,tx=Math.round(x),ty=Math.round(y);if(wall(tx,ty)||occupied(tx,ty,e)||Math.hypot(x-p.x,y-p.y)<.65)continue;a.x=x;a.y=y;e.x=tx;e.y=ty;}}
 function tickForest(e,a){const p=heroPosition(),ep=actorPose(e),dx=p.x-ep.x,dy=p.y-ep.y,d=Math.hypot(dx,dy);if(a.phase==='windup'){if(clock>=a.due){const reach=d<1.36&&d>.01&&(dx*a.dir[0]+dy*a.dir[1])/d>.55;if(reach&&lineClear(ep,p))hurt(1,e);a.phase='recover';a.due=clock+(area==='forest'?1500:1050);}return;}if(a.phase==='stunned'||a.phase==='recover'){if(clock>=a.due){a.phase='idle';a.due=clock+160;}return;}if(d>(area==='forest'?3.6:4.5)||clock<a.due||actors().some(other=>other!==e&&other.hp>0&&actorStates.get(other)?.phase==='windup'))return;if(d<1.08){a.dir=d?[dx/d,dy/d]:[0,1];a.phase='windup';a.due=clock+(area==='forest'?1300:1050);return;}if(d){a.dir=[dx/d,dy/d];const speed=area==='forest'?.018:.024;forestMove(e,a,dx/d*speed,dy/d*speed);}}
 function occupied(x,y,except){return actors().some(e=>e!==except&&e.hp>0&&e.x===x&&e.y===y)}
 function hits(x,y){const p=heroPosition(),[dx,dy]=aim(),vx=x-p.x,vy=y-p.y,forward=vx*dx+vy*dy,side=vx*(-dy)+vy*dx,w=weapons[templeWeapon];if(templeWeapon==='spear'){if(forward<.3||forward>w.reach+.2||Math.abs(side)>.52)return false;}else if(Math.hypot(vx,vy)>1.65||forward<-.15||Math.abs(side)>1.3)return false;return lineClear(p,{x,y});}
 function requestAttack(){if(!active())return false;const wait=weapons[templeWeapon].cooldown-(clock-lastAttack);if(wait>0&&wait<=160){bufferUntil=clock+160;bufferArea=area;return true;}return attack();}
 function defeat(b){
  award(6,b.x,b.y);fx(b.x,b.y,'回路停止！','#a3ffde');player.hp=Math.min(maxHealth(),player.hp+1);updateHud();
  if(b.id==='guardian'){ruinBossHP=0;say([['守護機械','……おまえの光は、誰かを照らす光なのだな。'],['語り','守護機械は動きを止め、奥の封印が解けた。']],()=>objective('北の祭壇を調べよう'));}
  else if(b.id==='shadow'){finishSealCombat();}
  else b.api.completeCombat();
 }
 function attack(){
  if(!active())return false;
  const w=weapons[templeWeapon];if(clock-lastAttack<w.cooldown)return false;
  const b=boss();
  if(b?.id==='shadow'&&chapter1Story.mode==='cooperate'){toast('西の協力台でわるびーと合図しよう');return false;}
  if(b?.id==='core'&&!TempleChapter5.getState().battleStarted){toast('北の星核端末を調べて戦闘を開始しよう');return false;}
  bufferUntil=-Infinity;combo=templeWeapon==='sword'&&lastWeapon==='sword'&&clock-lastAttack<850?combo%3+1:1;lastAttack=clock;lastWeapon=templeWeapon;guardUntil=0;templeAttack={time:performance.now(),weapon:templeWeapon,area};tone(templeWeapon);
  if(templeWeapon==='sword'){const [x,y]=aim();swordSwing={area,at:clock,angle:Math.atan2(y,x),last:-1.5,seen:new Set()};swordVisual={area,at:clock,angle:swordSwing.angle};return true;}
  swordSwing=swordVisual=null;return resolveHits((target)=>hits(target.x,target.y));
 }
 function resolveHits(test,seen=new Set()){
  const w=weapons[templeWeapon],b=boss();let hit=typeof TempleFields==='object'&&TempleFields.sweep(test,seen,templeWeapon);const damage=w.damage+level(templeWeapon)+(templeWeapon==='sword'&&combo===3?2:0);
  for(const e of [...actors()])if(e.hp>0&&!seen.has(e)&&test(templeWeapon==='sword'?actorPose(e):e)){seen.add(e);
   const a=stateFor(e,actors().indexOf(e)),[dx,dy]=direction(),front=(player.x-e.x)*a.dir[0]+(player.y-e.y)*a.dir[1]>0;
   if(a.kind==='shield'&&(freeActors()?a.phase==='windup':a.phase!=='stunned')&&front&&templeWeapon!=='hammer'&&combo!==3){if(freeActors()){a.phase='stunned';a.due=clock+820;}fx(e.x,e.y,'盾！ 隙を狙おう','#b8cfe7');tone('hit');hit=true;continue;}
   e.hp-=damage;a.phase='stunned';a.due=clock+(templeWeapon==='hammer'?1000:420);fx(e.x,e.y,'−'+damage+(combo===3?' 連撃！':''));tone('hit');hit=true;
   if(freeActors()){const ep=actorPose(e),p=heroPosition(),len=Math.hypot(ep.x-p.x,ep.y-p.y)||1;for(let i=0;i<8;i++)forestMove(e,a,(ep.x-p.x)/len*.09,(ep.y-p.y)/len*.09);}else for(let n=0;n<(templeWeapon==='hammer'?2:1);n++){const x=e.x+dx,y=e.y+dy;if(wall(x,y)||occupied(x,y,e)||(x===player.x&&y===player.y))break;e.x=x;e.y=y}
   if(e.hp<=0){const list=actors();list.splice(list.indexOf(e),1);award(2,e.x,e.y)}
  }
  if(b&&!seen.has('boss:'+b.id)&&test(b)){seen.add('boss:'+b.id);
   if(b.story){if(storyStrike(b,damage))hit=true;if(hit){hitStop=55;saveGame(true)}return hit;}
   if(b.strict&&!b.open){fx(b.x,b.y,'防壁！ '+b.hint,'#b8cfe7');if(hit)saveGame(true);return hit;}
   const state=life(b);bossLife[b.id]=state;state.stagger+=w.break;
   if(state.stagger>=3&&clock>=(state.resistUntil||0)){state.stagger=0;state.until=clock+1100;state.resistUntil=clock+3500;fx(b.x,b.y,'体勢を崩した！','#a6f9ff');}
   const exposed=b.open||state.until>clock;const amount=damage+(exposed?damage:0)+(b.help?1:0);state.hp=Math.max(0,state.hp-amount);fx(b.x,b.y,'−'+amount+(exposed?' 弱点！':''));tone('hit');hit=true;
   if(state.hp===0)defeat(b);else{const phase=state.hp>b.max*2/3?1:state.hp>b.max/3?2:3;if(b.id==='guardian')ruinBossHP=Math.max(1,Math.ceil(5*state.hp/b.max));if(b.id==='shadow')chapter1Story.bossHP=Math.max(1,Math.ceil(9*state.hp/b.max));b.api?.combatPhase?.(phase);}
  }
  if(hit){hitStop=55;saveGame(true)}return hit;
 }
 function tickSword(){if(!swordSwing)return;if(area!==swordSwing.area||templeWeapon!=='sword'||!active()){swordSwing=null;return;}const t=Math.min(1,(clock-swordSwing.at)/340),angle=-1.5+3*t;resolveHits(target=>swordArc(target,swordSwing.last,angle),swordSwing.seen);swordSwing.last=angle;if(t>=1)swordSwing=null;}
 function dodge(){
  if(!active()||clock-lastDodge<(typeof TempleExpansion==='object'&&TempleExpansion.hasBoots()?400:550))return false;const a=armors[armor],cost=Math.max(12,a.cost-level(armor)*4-(typeof TempleExpansion==='object'&&TempleExpansion.hasBoots()?6:0));if(energy<cost){toast('回避の息を整えよう');return false}
  const [dx,dy]=direction(),origin={x:player.x,y:player.y};energy-=cost;lastDodge=clock;dodgeUntil=clock+380+level(armor)*50;guardUntil=0;
  for(let n=0;n<a.distance;n++){const x=player.x,y=player.y;if(occupied(x+dx,y+dy))break;move(dx,dy);if(area!==dodgeArea||!active()||(player.x===x&&player.y===y))break;}
  if(area===dodgeArea)templeMove={x:origin.x,y:origin.y,tx:player.x,ty:player.y,area,time:performance.now()};fx(origin.x,origin.y,'回避','#b8e8ff');tone('sword');return true;
 }
 let dodgeArea='';function evade(){dodgeArea=area;return dodge()}
 function guard(){if(!active()||energy<12)return false;energy-=12;guardAt=clock;guardUntil=clock+1000;fx(player.x,player.y,'ガード','#a8e4ff');return true}
 let arrivalShieldUntil=0;
 function hurt(amount=1,source=null){
  if(!active()||arrivalShieldUntil>clock||dodgeUntil>clock||clock-lastHurt<1000)return false;
  if(guardUntil>clock){lastHurt=clock;if(clock-guardAt<=200){fx(player.x,player.y,'弾いた！','#a0ffff');tone('parry');const b=boss();if(b){const state=life(b);bossLife[b.id]=state;state.until=clock+1800}for(const e of actors())if(Math.abs(e.x-player.x)+Math.abs(e.y-player.y)<=4){const state=stateFor(e,actors().indexOf(e));state.phase='stunned';state.due=clock+1300;}}else fx(player.x,player.y,'防いだ','#addbff');guardUntil=0;return false;}
  if(shield>0){shield--;lastHurt=clock;rechargeAt=clock+Math.max(4000,armors[armor].recharge-level(armor)*1800);fx(player.x,player.y,'鎧が防いだ','#d7e9ff');return false;}
  lastHurt=clock;player.hp-=amount;fx(player.x,player.y,'−'+amount,'#ff9d91');tone('hit');updateHud();return true;
 }
 function strike(e,a){
  const tiles=a.kind==='rush'?3:1,[dx,dy]=a.dir;
  for(let n=0;n<tiles;n++){const x=e.x+dx,y=e.y+dy;if(x===player.x&&y===player.y){hurt(1,e);break}if(wall(x,y)||occupied(x,y,e))break;e.x=x;e.y=y}
 }
 function clearArrival(){
  // Keep previously saved enemies away from the spawn square without resetting defeated enemies.
  for(const e of actors())if(Math.hypot(e.x-player.x,e.y-player.y)<2.3){
   const candidates=[];for(let y=1;y<17;y++)for(let x=1;x<23;x++){const d=Math.hypot(x-player.x,y-player.y);if(d>=3&&d<=5&&!wall(x,y)&&!occupied(x,y,e))candidates.push({x,y,d});}
   candidates.sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y));if(candidates[0]){e.x=candidates[0].x;e.y=candidates[0].y;actorStates.delete(e);}
  }
  arrivalShieldUntil=clock+2600;
 }
 function respawnSpot(){
  const open=(x,y)=>!wall(x,y),free=(x,y)=>open(x,y)&&[[0,1],[1,0],[0,-1],[-1,0]].some(([a,b])=>open(x+a,y+b));
  if(free(12,14))return[12,14];
  const seen=new Set(['12,14']),queue=[[12,14]];
  while(queue.length){const [x,y]=queue.shift();for(const [a,b] of [[0,1],[1,0],[0,-1],[-1,0]]){const nx=x+a,ny=y+b,k=nx+','+ny;if(nx<1||nx>22||ny<1||ny>16||seen.has(k))continue;seen.add(k);queue.push([nx,ny]);if(free(nx,ny))return[nx,ny];}}
  return[12,14];
 }
 function tickActors(){
  if(seeds[area]&&!Object.hasOwn(mobs,area))mobs[area]=seeds[area].filter(([x,y])=>!wall(x,y)).map(([x,y,kind])=>({x,y,kind,hp:kind==='shield'?4:3}));
  for(const [index,e]of actors().entries()){
   const a=stateFor(e,index);if(freeActors()){tickForest(e,a);continue;}const distance=Math.abs(e.x-player.x)+Math.abs(e.y-player.y);if(distance>7||clock<a.due)continue;
   if(a.phase==='windup'){if(a.kind==='archer')projectiles.push({x:e.x,y:e.y,dx:a.dir[0],dy:a.dir[1],due:clock+150,remaining:7});else strike(e,a);a.phase='recover';a.due=clock+900;continue;}
   if(a.phase==='stunned'||a.phase==='recover'){a.phase='idle';a.due=clock+180;continue;}
   const dx=player.x-e.x,dy=player.y-e.y;a.dir=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)||1];
   if(distance<=(a.kind==='archer'?6:a.kind==='rush'?3:1)){a.phase='windup';a.due=clock+(a.kind==='archer'?800:650);continue;}
   const [mx,my]=a.dir,x=e.x+mx,y=e.y+my;if(!wall(x,y)&&!occupied(x,y,e)&&!(x===player.x&&y===player.y)){e.x=x;e.y=y}a.due=clock+600;
  }
  for(const shot of projectiles){if(clock<shot.due)continue;shot.x+=shot.dx;shot.y+=shot.dy;shot.due=clock+160;shot.remaining--;if(shot.x===player.x&&shot.y===player.y){hurt(1,shot);shot.remaining=0}if(wall(shot.x,shot.y))shot.remaining=0}projectiles=projectiles.filter(p=>p.remaining>0);
  if(player.hp<=0){player.hp=maxHealth();const spot=respawnSpot();player.x=spot[0];player.y=spot[1];templeMove=null;projectiles=[];lastHurt=clock;clearArrival();updateHud();toast('入口で回復。倒した敵と装備強化は残っています');saveGame(true)}
 }
 function resetRuntime(){guardianRecovery=guardianWarning=false;guardianStrikes=shadowStrikes=0;shadowWindow=-1;swordSwing=swordVisual=null;attackPointer=null;bufferUntil=-Infinity;bufferArea='';previousArea="";arrivalShieldUntil=0;clock=0;energy=100;guardUntil=dodgeUntil=0;lastDodge=lastAttack=lastHurt=-Infinity;combo=0;lastWeapon='';armorPools={};shield=armors[armor].shield;rechargeAt=0;hitStop=0;effects=[];projectiles=[];actorStates=new WeakMap();}
 const oldStep=simulationStep;simulationStep=function(t){if(hitStop>0&&active()){hitStop-=1000/60;clock+=1000/60;return}oldStep(t);if(!active()){attackPointer=null;bufferUntil=-Infinity;return;}if(previousArea!==area){bufferUntil=-Infinity;guardianWarning=false;guardianRecovery=false;guardianStrikes=0;shadowWindow=-1;shadowStrikes=0;if(previousArea){if(area==='forest'){forestEnemiesInitialized=true;enemy=freshForestEnemies();}else if(seeds[area]&&!/_vault$/.test(area))delete mobs[area];}previousArea=area;projectiles=[];effects=[];actorStates=new WeakMap();if(seeds[area]&&!Object.hasOwn(mobs,area))mobs[area]=seeds[area].filter(([x,y])=>!wall(x,y)).map(([x,y,kind])=>({x,y,kind,hp:kind==='shield'?4:3}));clearArrival();saveGame(true)}if(area==='ruins'){if(bossWarnAt){guardianRecovery=false;guardianWarning=true;}else if(guardianWarning){guardianWarning=false;guardianRecovery=true;guardianStrikes=0;}}clock+=1000/60;energy=Math.min(100,energy+1000/60*.025*(s104ChestOpened?1.25:1));if(armors[armor].shield&&shield<armors[armor].shield&&clock>=rechargeAt){shield++;rechargeAt=clock+Math.max(4000,armors[armor].recharge-level(armor)*1800)}tickSword();if((attackPointer!==null||bufferArea===area&&clock<=bufferUntil)&&active())attack();tickActors();effects=effects.filter(f=>clock-f.at<650)};
 const oldMove=move;move=function(dx,dy){if(occupied(player.x+dx,player.y+dy)){player.dir=dx<0?'left':dx>0?'right':dy<0?'up':'down';return}const before=area;oldMove(dx,dy);if(area!==before){projectiles=[];effects=[];actorStates=new WeakMap()}};
 const oldSnapshot=snapshot;snapshot=function(){const saved=oldSnapshot();if(finishOrigin&&finishOrigin.actor===player&&finishOrigin.place===area)saved.player={...saved.player,...finishOrigin.position};return {...saved,combat:{version:1,armor,shards,levels:{...levels},bossLife:JSON.parse(JSON.stringify(bossLife)),mobs:JSON.parse(JSON.stringify(mobs)),sound}}};
 const oldRestore=restoreGame;restoreGame=function(data){const result=oldRestore(data);if(result===false)return false;const s=data.combat||{};armor=Object.hasOwn(armors,s.armor)?s.armor:'travel';shards=Number.isInteger(s.shards)&&s.shards>=0?Math.min(9999,s.shards):0;levels={};for(const key of [...Object.keys(weapons),...Object.keys(armors)])levels[key]=[0,1,2].includes(s.levels?.[key])?s.levels[key]:0;bossLife={};for(const [id,max]of Object.entries({guardian:20,shadow:28,root:32,tide:28,scribe:32,core:44,forge:36,vault1:18,vault2:24,vault3:28,vault4:32,vault5:38})){const value=s.bossLife?.[id];if(value&&Number.isInteger(value.hp)&&value.hp>=0&&value.hp<=max)bossLife[id]={hp:value.hp,stagger:0,until:0}}mobs={};for(const place of Object.keys(seeds))if(Array.isArray(s.mobs?.[place]))mobs[place]=s.mobs[place].filter(e=>e&&Number.isInteger(e.x)&&Number.isInteger(e.y)&&e.x>0&&e.x<23&&e.y>0&&e.y<17&&['rush','archer','shield'].includes(e.kind)&&Number.isInteger(e.hp)&&e.hp>0&&e.hp<=4).map(e=>({x:e.x,y:e.y,kind:e.kind,hp:e.hp}));sound=s.sound!==false;resetRuntime();s104GrantReward(true);syncEquipment();if(boss())objective('');return result};
 function upgrade(key){if(!Object.hasOwn(weapons,key)&&!Object.hasOwn(armors,key))return false;const cost=(level(key)+1)*4;if(level(key)>=2||shards<cost){$('combatGearStatus').textContent=level(key)>=2?'この装備は最大まで強化済み':'星片が'+cost+'必要です。敵を倒して集めよう';return false}shards-=cost;levels[key]=level(key)+1;syncEquipment();saveGame(true);return true}
 function equipArmor(key){if(!Object.hasOwn(armors,key)||key===armor)return;armorPools[armor]={shield,rechargeAt};armor=key;const pool=armorPools[key];shield=pool&&clock<pool.rechargeAt?pool.shield:armors[key].shield;rechargeAt=pool?.rechargeAt||clock+armors[key].recharge;syncEquipment();saveGame(true)}
 function syncEquipment(){if(!$('combatGearStatus'))return;$('combatGearStatus').textContent='星片 '+shards+(s104ChestOpened?' ／ 星詠みの護符：余力回復+25%':'')+' ／ 武器：'+weapons[templeWeapon].name+' +'+level(templeWeapon)+' ／ 防具：'+armors[armor].name+' +'+level(armor);for(const key of Object.keys(weapons))$('equip-'+key).textContent=weapons[key].name+' +'+level(key)+' · '+({sword:'素早い3連撃・3撃目が強打',spear:'3マス先を貫く・一撃が重い',hammer:'盾を砕く・大きく吹き飛ばす'})[key];for(const key of Object.keys(armors))$('armor-'+key).setAttribute('aria-pressed',String(key===armor));$('combatUpgradeWeapon').textContent='武器を強化 '+(level(templeWeapon)>=2?'（最大）':'星片'+((level(templeWeapon)+1)*4));$('combatUpgradeArmor').textContent='防具を強化 '+(level(armor)>=2?'（最大）':'星片'+((level(armor)+1)*4));$('combatSound').textContent='効果音：'+(sound?'入':'切');}
 function cycleWeapon(){const keys=Object.keys(weapons);templeWeapon=keys[(keys.indexOf(templeWeapon)+1)%3];templeAttack=null;swordVisual=null;updateEquipment();syncEquipment();toast(weapons[templeWeapon].name+'に持ち替えた');saveGame(true)}
 document.body.insertAdjacentHTML('beforeend',`<div id="combatControls" hidden><button id="combatAttack" type="button" aria-label="武器で攻撃">攻撃 <small>J</small></button><button id="combatDodge" type="button">回避 <small>K</small></button><button id="combatGuard" type="button">ガード <small>L</small></button><button id="combatWeapon" type="button" aria-label="武器を持ち替える">持替 <small>Q</small></button><div id="combatEnergy" aria-label="回避の余力"><i></i></div></div><div id="combatBoss" hidden><b id="combatBossName"></b><div><i id="combatBossLife"></i></div><small>攻撃で削る・崩したら連撃！ 回避／ガードで反撃</small></div><style>#combatControls[hidden],#combatBoss[hidden]{display:none!important}#combatControls button{position:fixed;z-index:24;border:1px solid #ead39a;border-radius:50%;background:linear-gradient(#bb9560,#705135);color:#fff8dc;font-weight:bold;font-size:17px;touch-action:manipulation;min-width:52px;min-height:48px}#combatControls small{display:block;font-size:10px;opacity:.75}#combatAttack{right:18px;bottom:14px;width:90px;height:90px}#combatDodge{right:122px;bottom:14px;width:64px;height:64px}#combatGuard{right:122px;bottom:85px;width:64px;height:54px}#combatWeapon{right:198px;bottom:14px;width:58px;height:54px}body.playing #act{bottom:112px;right:18px;width:80px;height:48px;min-height:44px;border-radius:12px;font-size:14px}#combatEnergy{position:fixed;right:126px;bottom:155px;width:56px;height:5px;background:#0d223b;border:1px solid #bbdcdf;z-index:23}#combatEnergy i{display:block;height:100%;background:#9fe7c8}#combatBoss{position:fixed;top:55px;left:50%;transform:translateX(-50%);width:min(300px,48vw);z-index:15;background:#112b3deb;padding:5px 9px;border-radius:8px;color:#ffe3ac;text-align:center;font-size:14px;pointer-events:none}#combatBoss>div{height:7px;background:#4d3341;margin:4px 0}#combatBossLife{display:block;height:100%;background:linear-gradient(90deg,#ff9c6a,#ffe28a)}#combatBoss small{font-size:11px;display:block}#equipmentPanel section{max-height:90dvh;overflow:auto;touch-action:pan-y}#equipmentPanel button{min-height:44px}#combatGearStatus{color:#ffe3a0}body:not(.playing) #combatControls{display:none!important}@media(max-height:400px){#combatBoss{top:53px;font-size:12px}#combatBoss small{font-size:10px}#combatControls button{font-size:15px}}</style>`);
 $('equipmentPanel').querySelector('section').insertAdjacentHTML('beforeend','<h3>防具と強化</h3><p>旅装：3マス回避 ／ 胴衣：一撃を自動防御 ／ 星鉄：二撃を自動防御・回避は短い。防御は時間で回復します。</p><button id="armor-travel" type="button">旅装 · 回避重視</button><button id="armor-leaf" type="button">守り手の胴衣 · バランス</button><button id="armor-iron" type="button">星鉄の鎧 · 防御重視</button><p id="combatGearStatus"></p><button id="combatUpgradeWeapon" type="button">武器を強化</button><button id="combatUpgradeArmor" type="button">防具を強化</button><button id="combatSound" type="button">効果音：入</button>');
 $('equipmentTitle').textContent='武器・防具・強化';$('equipmentPanel').querySelector('p').textContent='J：攻撃　K：向いている方向へ回避　L：ガード（直前なら弾く）　Q：武器持替。スマホは右の専用ボタン。ボスは金色に光る隙を狙おう。章によっては端末操作と仲間との協力が必要です。';
 $('combatAttack').onclick=requestAttack;$('combatDodge').onclick=evade;$('combatGuard').onclick=guard;$('combatWeapon').onclick=cycleWeapon;for(const key of Object.keys(armors))$('armor-'+key).onclick=()=>equipArmor(key);$('combatUpgradeWeapon').onclick=()=>upgrade(templeWeapon);$('combatUpgradeArmor').onclick=()=>upgrade(armor);$('combatSound').onclick=()=>{sound=!sound;syncEquipment();saveGame(true)};
 const attackButton=$('combatAttack');attackButton.addEventListener('pointerdown',e=>{if(!active())return;attackPointer=e.pointerId;try{attackButton.setPointerCapture(e.pointerId)}catch{}requestAttack();},{capture:true});attackButton.addEventListener('lostpointercapture',e=>{if(e.pointerId===attackPointer)attackPointer=null;});attackButton.addEventListener('click',e=>{if(e.detail>0){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{if(e.pointerId===attackPointer)attackPointer=null;},{capture:true});window.addEventListener('blur',()=>attackPointer=null);document.addEventListener('visibilitychange',()=>{if(document.hidden)attackPointer=null;});
 const previousEquipment=$('equipment').onclick;$('equipment').onclick=()=>{syncEquipment();previousEquipment()};for(const key of Object.keys(weapons)){const previous=$('equip-'+key).onclick;$('equip-'+key).onclick=()=>{previous();syncEquipment()}}
 document.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(!['j','k','l','q'].includes(key)||!active())return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)({j:requestAttack,k:evade,l:guard,q:cycleWeapon})[key]()},{capture:true});
 const priorObjective=objective;objective=function(text){const b=boss();priorObjective(b?b.name+'：'+(b.hint||'予兆を回避し、攻撃で削る。ガードやギミックから反撃！'):text)};
 const priorLabel=TemplePresentation.label;TemplePresentation.label=function(g,text,...args){if(/防御中：|攻撃できる！|停止できる！|光の放出を待とう|西の協力台で合図/.test(text)&&boss())return;priorLabel(g,text,...args)};
 const oldDraw=draw;draw=function(){oldDraw();const g=ctx;if($('start').style.display!=='none')return;g.save();g.setTransform(1,0,0,1,-templeCameraX(),-Math.max(0,Math.min(180,templePose().y*40-250)));for(const [index,e]of actors().entries()){const a=actorStates.get(e),kind=a?.kind||e.kind||['rush','shield'][index%2],pos=actorPose(e),x=pos.x*40+20,y=pos.y*40+34;if(area!=='forest')TemplePresentation.prop(g,11,x,y,48,56);g.strokeStyle=kind==='shield'?'#bfd6ee':kind==='archer'?'#bcf5e9':'#ffb9a1';g.lineWidth=4;g.beginPath();g.arc(x,y-24,20,0,Math.PI*2);g.stroke();if(kind==='shield'){g.fillStyle='#c8dded';g.fillRect(x-8,y-18,16,20)}if(kind==='archer'){g.strokeStyle='#8fffe2';g.beginPath();g.arc(x,y-22,24,-1.2,1.2);g.stroke()}if(a?.phase==='windup'){g.fillStyle='#ff806b70';const [dx,dy]=a.dir;if(area==='forest'){const angle=Math.atan2(dy,dx);g.beginPath();g.moveTo(x,y-14);g.arc(x,y-14,58,angle-.95,angle+.95);g.closePath();g.fill();}else for(let n=1;n<=(kind==='archer'?6:kind==='rush'?3:1);n++)g.fillRect((e.x+dx*n)*40+2,(e.y+dy*n)*40+2,36,36)}if(a?.phase==='stunned'){g.fillStyle='#a9faff';g.fillRect(x-15,y-58,30,4)}}for(const p of projectiles){g.fillStyle='#ffcf7a';g.beginPath();g.arc(p.x*40+20,p.y*40+20,8,0,7);g.fill()}for(const f of effects){const age=(clock-f.at)/650;g.globalAlpha=1-age;g.fillStyle=f.color;g.beginPath();g.arc(f.x*40+20,f.y*40+15,12+age*30,0,7);g.strokeStyle=f.color;g.lineWidth=3;g.stroke();g.font='bold 20px sans-serif';g.textAlign='center';g.fillText(f.text,f.x*40+20,f.y*40-20-age*28)}g.globalAlpha=1;if(dodgeUntil>clock||guardUntil>clock||shield>0){g.strokeStyle=dodgeUntil>clock?'#c4ffff':'#b9daff';g.lineWidth=3;g.beginPath();g.ellipse(heroPosition().x*40+20,heroPosition().y*40+12,30,37,0,0,7);g.stroke()}g.restore()};
 // All chapters share this world-space overlay. Visual timing uses the combat clock,
 // not elapsed real time, so slow mobile frames cannot swallow an entire swing.
 function drawSwordAnimation(g){
  if(!active()||templeWeapon!=='sword'){swordVisual=null;return;}
  let v=swordVisual,progress;
  if(v&&v.area===area&&clock-v.at<=410){progress=Math.min(.999,Math.max(0,(clock-v.at)/340));}
  else {swordVisual=null;const p=templePose();if(p.attack===null)return;const d=aim();v={angle:Math.atan2(d[1],d[0])};progress=p.attack;}
  const p=templePose();g.save();g.setTransform(1,0,0,1,-templeCameraX(),-Math.max(0,Math.min(180,p.y*40-250)));
  g.translate(p.x*40+20,p.y*40+17);g.scale(.82,.82);
  TempleSwordFX.drawSword(g,{x:0,y:0},{x:Math.cos(v.angle),y:Math.sin(v.angle)},progress);g.restore();
 }
 const combatDraw=draw;draw=function(){combatDraw();drawSwordAnimation(ctx);const b=boss();if(!active()||!b?.story||!b.open)return;const g=ctx,x=b.x*40+20,y=b.y*40+20;g.save();g.setTransform(1,0,0,1,-templeCameraX(),-Math.max(0,Math.min(180,templePose().y*40-250)));g.strokeStyle='#ffe998';g.shadowColor='#f8c95a';g.shadowBlur=13;g.lineWidth=4;g.beginPath();g.arc(x,y,28+3*Math.sin(clock/100),0,Math.PI*2);g.stroke();g.restore();};
 const oldFinish=TemplePresentation.finish;TemplePresentation.finish=function(){oldFinish();const usable=active();$('combatControls').hidden=!usable;const b=boss();document.body.classList.toggle('bossRoom',!!b);$('combatBoss').hidden=!usable||!b;if(b){const current=life(b);$('combatBossName').textContent=b.name+' '+(b.story?'残り '+current.hp+'/'+b.max:current.hp+'/'+b.max);$('combatBossLife').style.width=(100*current.hp/b.max)+'%';$('combatBoss').querySelector('small').textContent=b.story?(b.open?'反撃の隙！　':'')+b.hint:(b.hint||'予兆を回避し、弱点を攻撃！');$('combatBossLife').style.background=b.open?'#f8dc80':'#69a6ba'}$('combatEnergy').querySelector('i').style.width=energy+'%';if(usable){$('act').innerHTML='調べる';$('act').setAttribute('aria-label','調べる')}};
 $('equipmentPanel').querySelector('section').appendChild($('equipmentClose'));
 syncEquipment();
 function rangedHit(x,y,power,seen){let hit=false;for(const e of [...actors()])if(e.x===x&&e.y===y&&!seen.has(e)){seen.add(e);const a=stateFor(e,actors().indexOf(e));a.phase='stunned';a.due=clock+1000+power*300;e.hp-=1+Math.floor(power/2);fx(e.x,e.y,'風で足止め！','#a3ffff');if(e.hp<=0){actors().splice(actors().indexOf(e),1);award(2,e.x,e.y)}hit=true;}const b=boss();if(b&&b.x===x&&b.y===y&&!seen.has('boss:'+b.id)){seen.add('boss:'+b.id);if(b.story){if(['guardian','shadow'].includes(b.id)&&storyStrike(b,1))hit=true;else if(!['guardian','shadow'].includes(b.id))fx(b.x,b.y,b.hint,'#b8cfe7');if(hit)saveGame(true);return hit;}if(b.strict&&!b.open){fx(b.x,b.y,'防壁！','#b8cfe7');if(hit)saveGame(true);return hit;}const state=life(b);bossLife[b.id]=state;state.hp=Math.max(0,state.hp-1-power);state.until=Math.max(state.until,clock+450);fx(x,y,'風の一撃 −'+(1+power),'#a3ffff');if(state.hp===0)defeat(b);else{const phase=state.hp>b.max*2/3?1:state.hp>b.max/3?2:3;if(b.id==='guardian')ruinBossHP=Math.max(1,Math.ceil(5*state.hp/b.max));if(b.id==='shadow')chapter1Story.bossHP=Math.max(1,Math.ceil(9*state.hp/b.max));b.api?.combatPhase?.(phase);}hit=true;}if(hit){tone('hit');saveGame(true)}return hit;}
 function spendShards(cost){if(!Number.isInteger(cost)||cost<0||shards<cost)return false;shards-=cost;syncEquipment();return true}
 return {cancelInput(){attackPointer=null;bufferUntil=-Infinity;bufferArea='';},storyReward(){award(6,player.x,player.y);player.hp=Math.min(maxHealth(),player.hp+1);updateHud();saveGame(true)},remaining:()=>Object.hasOwn(mobs,area)?actors().length:(seeds[area]||[]).length,actorPose,swingFacing:()=>swordSwing?[Math.cos(swordSwing.angle),Math.sin(swordSwing.angle)]:aim(),isHitStop:()=>hitStop>0,grantShards(amount,quiet=false){if(!Number.isInteger(amount)||amount<1||amount>100)return false;if(quiet){shards+=amount;syncEquipment()}else award(amount,player.x,player.y);return true},rangedHit,spendShards,stunned:()=>{const b=boss();return !!b&&life(b).until>clock},attack,dodge:evade,guard,hurt,upgrade,equipArmor,finishAt,boss,getState:()=>({armor,shards,levels:{...levels},energy,shield,combo,projectiles:projectiles.map(p=>({...p})),enemies:actors().map(e=>({...e,phase:actorStates.get(e)?.phase})),bossLife:JSON.parse(JSON.stringify(bossLife))})};
})();

