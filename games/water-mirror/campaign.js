'use strict';
// A standalone five-chapter route. All mechanisms remain ordinary grid targets.
const campaign={
 gauge:{chapter:2,name:'第2章　水の行き先',description:'丘の量水所に着いた。左の水路は溜め池へ、右は村へ続いている。水は、どこかに残っている。',grid:[
  '#####D#####','#.........#','#......O..#','#.........#','#~~o~=~o~~#','#.........#','#....A....#','#.........#','#.........#','###########'
 ],portals:{D:['dock',5,8,'up']}},
 dock:{chapter:3,name:'第3章　戻らない渡し舟',description:'水番の赤い灯が光る。主水門の上には崩れた岩。向こう岸の点検小屋に足場がある。',grid:[
  '########D##','#.........#','#.......H.#','#.........#','#.#..#....#','#~=~~=~~=~#','#.1..2..3.#','#.........#','#.........#','###########'
 ],portals:{D:['junction',5,8,'up']}},
 junction:{chapter:4,name:'第4章　二つの逃がし水路',description:'水門の左右に逃がし水路がある。どっちから直してもよさそうだ。北の見張り窓にミナが来ている。',grid:[
  '#####D#####','#.........#','#....F....#','#..#...#..#','#.........#','W.........E','#.........#','#.........#','#.........#','###########'
 ],portals:{W:['drain',5,8,'up'],E:['split',5,8,'up'],D:['final',5,8,'up']}},
 drain:{chapter:4,name:'西の水路　岩をよける道',description:'水を抜くレバーがある。格子の奥に岩を持ち上げる古い巻き上げ器が見える。',grid:[
  '###########','#.........#','#.........#','#....*....#','#####:#####','#~~~~=~~~~#','#.........#','#...V.....#','#.........#','#####S#####'
 ],portals:{S:['junction',1,5,'right']}},
 split:{chapter:4,name:'東の水路　浮き板の道',description:'外れた仕切り板が流されてきた。浮き板を真ん中の筋に乗せれば、北の留め具まで届きそうだ。',grid:[
  '###########','#.........#','#.........#','#.....*...#','######:####','#~~~~~=~~~#','#...A.....#','#.........#','#.........#','#####S#####'
 ],portals:{S:['junction',9,5,'left']}},
 final:{chapter:5,name:'第5章　舟が浮く日',description:'三つの装置が待っている。西へ逃がす、東へ分ける、それから村へ。水番の灯を見ながら進めよう。',grid:[
  '########D##','#.........#','#.........#','#.......*.#','########:##','#.V..A....#','#.........#','#.........#','#.........#','###########'
 ],portals:{D:['home',5,6,'down']}},
 home:{chapter:5,name:'ミナモ村　いつもの高さ',description:'水の音が戻った。水路でミナが手を振っている。朝の舟がどうなったか、見に行こう。',portals:{}}
};
const chapterNames=['水の消えた村','水の行き先','戻らない渡し舟','二つの逃がし水路','舟が浮く日'];
const flowText=['溜め池側','村側','両方へ'];
const storyStatus={
 gauge:()=>state.flow===2?'北へ進んで量水所を調べよう':'水を二手に分けられるか試そう',
 dock:()=>state.dockTruth?'北の門から水門へ':'投げ輪で舟を奥へ送ろう　'+state.tow+'/3',
 junction:()=>state.drained&&state.diverted?(state.mark?'北の主水門へ':'ミナに村の水位を聞こう'):'西と東の水路を直そう　'+(Number(state.drained)+Number(state.diverted))+'/2',
 drain:()=>state.drained?'南の出口から戻ろう':state.drainOpen?'格子の向こうの巻き上げ器を回そう':'レバーで水位を下げよう',
 split:()=>state.diverted?'南の出口から戻ろう':state.eastFlow===2?'格子越しに仕切り板の留め具を押そう':'分流器で浮き板を真ん中に',
 final:()=>state.restoreVillage?'水が戻った村へ':!state.finalDrain?'① 西の逃がし口を開こう':!state.finalSplit?'② 東の水路に流れを分けよう':'③ 主水門を開いて村へ戻ろう',
 home:()=>'舟と井戸を見に行こう'
};
const campaignHints={
 gauge:['量水所の台座には、水が片側へ向く絵と、二手に分かれる絵が刻まれている。','近くで台座を調べるたびに水の向きが変わる。左右の浮きが両方上がったら渡ろう。'],
 dock:['舟を留める輪に、岸沿いに一つ、二つ、三つと刻みがある。降りられるのは三番目だけ。','岸から二番目の輪に向けて投げ、それから三番目へ。同じ段の横から投げると当てやすいよ。'],
 junction:['西の岩と、東の仕切り板。どっちを先に直してもいいよ。','二つ直ったら、北の窓にいるミナの白い水位の目印を確かめよう。'],
 drain:['西の水路は水位が高いと、格子の手前まで歩けない。','レバーを調べて水を抜いたら、水路の中央から北の格子へ投げよう。'],
 split:['浮き板は左右にも流れる。でも留め具へ続く筋は真ん中だけ。','台座を「両方へ」にして水路の中央へ。格子を狙って投げよう。'],
 final:['水番は「水位を下げる→分ける→開ける」の順にしか進めてくれない。','左のレバー、中央の分流器、右奥の格子の順。最後だけ格子越しに投げ輪を投げるよ。'],
 home:['ミナの近くを通って、朝と同じ舟を調べよう。','舟は村の左下。井戸は右下にあるよ。']
};
function campaignGate(c){
 const r=state.room;
 if(r==='gauge')return state.gaugeRead;
 if(r==='dock')return state.dockTruth;
 if(r==='junction')return c!=='D'||state.drained&&state.diverted&&state.mark;
 if(r==='final')return state.restoreVillage;
 return c==='S';
}
function campaignFloor(c,x,y){
 if(state.room==='dock'&&/^[123]$/.test(c))return Number(c)===state.tow;
 if(c!=='=')return false;
 return ({gauge:state.flow===2,dock:x===[2,5,8][state.tow-1],drain:state.drainOpen,split:state.eastFlow===2})[state.room]||false;
}
function campaignBlocked(dir,c,x,y){
 if(state.room==='dock'&&y===4&&[2,5].includes(x)){setStatus('舟を下りる桟橋は一番右の浮き石の先だけだ。');return true;}
 return false;
}
function campaignNoGate(){
 const message={gauge:'量水所の古い記録を先に読んでみよう。',dock:'点検小屋の記録を確かめよう。',junction:'左右の逃がし水路と、村の水位の目印が必要だ。',final:'まだ村に水を戻せない。三つの装置を順番に動かそう。'};
 setStatus(message[state.room]||'先に水路を確かめよう。');
}
function campaignInspect(c,x,y){
 const r=state.room;
 let speech;
 if(r==='gauge'&&c==='A'){
  state.flow=(state.flow+1)%3;
  if(state.flow===2)placePulse(5,4,'#a4ecde');
  speech='分流器：'+flowText[state.flow]+'。'+(state.flow===2?'両岸の浮きが上がり、真ん中の足場が水面に出た。':'片側だけに水が流れ、まだ足場が傾いている。');
 }else if(r==='gauge'&&c==='O'){
  state.gaugeRead=true;
  speech='量水所の記録「水鏡に残るのは、ここに最後に無事に水が通った時の姿」 村の水は消えたんじゃない。溜め池に回されている。';
 }else if(r==='dock'&&/[123]/.test(c)){
  speech='綱を留める輪に「'+c+'」の印。隣の輪に投げ輪を当てると、曳き舟を引き寄せられそうだ。';
 }else if(r==='dock'&&c==='H'){
  state.dockTruth=true;
  speech='「星を映さぬ港」の修理札だ。点検記録には、岩が崩れた夜、村を鉄砲水から守るため水番が閉門した、とある。逃がし水路を直せば開けられる。';
 }else if(r==='junction'&&c==='F'){
  state.mark=true;placePulse(x,y,'#f6f3d2');
  speech='ミナ「井戸に白い目印をつけたよ。いつもの水はこの高さ。いっぱいにするんじゃなくて、あそこまででいいの」';
 }else if(r==='drain'&&c==='V'){
  state.drainOpen=true;placePulse(5,5,'#a4ecde');
  speech='逃がし口を開けた。水位が下がり、格子の手前まで歩ける。';
 }else if(r==='split'&&c==='A'){
  state.eastFlow=(state.eastFlow+1)%3;
  if(state.eastFlow===2)placePulse(6,5,'#9fe8de');
  speech='分流器：'+flowText[state.eastFlow]+'。'+(state.eastFlow===2?'浮き板が中央に流れ、仕切り板の留め具に届いた。':'浮き板が岸に寄ってしまう。');
 }else if(r==='final'&&c==='V'){
  state.finalDrain=true;placePulse(x,y,'#a0eedc');
  speech='西の逃がし口が開き、主水門の赤い灯が消えた。次は東で水の行き先を分けよう。';
 }else if(r==='final'&&c==='A'){
  if(!state.finalDrain){setStatus('水位が高すぎる。まず西へ逃がそう。');return true;}
  state.finalSplit=true;placePulse(x,y,'#a0eedc');
  speech='村へ行く水と、海へ抜ける水が分かれた。白い水位線で流れが落ち着く。右奥の格子から主水門を動かそう。';
 }else if(r==='home'&&c==='U'){
  state.homeWell=true;placePulse(x,y,'#abf5ec');
  speech='釣瓶を下ろすと、今度は水の音がした。ミナのつけた白い線まで、水が戻っている。';
 }else if(r==='home'&&c==='F'){
  speech='ミナ「村まで見えてたよ。ほら、あの舟、もう地面についてないよ」';
 }else if(r==='home'&&c==='J'){
  state.homeBoat=true;state.endingDue=now()+1550;placePulse(x,y,'#e8f6b4');
  speech='ミナの弟がそっと綱をほどく。朝は地面にいた舟が、水に浮いてゆっくり岸を離れた。';
 }else if(rooms[r].portals[c]){
  if(campaignGate(c))setStatus('門は開いている。矢印の方へ歩いて進もう。');
  else campaignNoGate();
  return true;
 }else if(c===':'){
  setStatus(r==='final'?'格子の向こうが主水門。投げ輪なら奥の装置に届きそう。':'細い格子の向こうに、投げ輪で動かせそうな装置がある。');
  return true;
 }else if(c==='*'){
  setStatus('投げ輪が掛かりそうな輪と、動く羽根がついている。');
  return true;
 }else return false;
 setStatus(speech);sync();saveCampaign();return true;
}
function campaignImpact(c,x,y){
 const r=state.room;
 if(r==='dock'&&/[123]/.test(c)){
  const next=Number(c);
  // A rope catches the ring; one throw can move the ferry only one mooring.
  if(flight)flight.returning=true;
  if(next===state.tow+1){
   state.tow=next;placePulse(x,5,'#f6d99b');
   setStatus(next===3?'曳き舟が右の桟橋に着いた。舟を足場にして向こう岸へ。':'曳き舟が二番目へ。次は右の三番目の輪に投げよう。');
   sync();saveCampaign();
  } else if(next!==state.tow)setStatus('その輪まで綱が届かない。左から順に舟を寄せよう。');
  return true;
 }
 if(c!=='*')return false;
 if(r==='drain'){
  if(!state.drainOpen){setStatus('水位が高く、巻き上げ器が動かない。');return true;}
  state.drained=true;placePulse(x,y,'#a4ecde');setStatus('巻き上げ器が岩避けの通り道を開いた！ 西の水路が流れ始めた。');
 }else if(r==='split'){
  if(state.eastFlow!==2){setStatus('浮き板が届いていない。水を真ん中に通そう。');return true;}
  state.diverted=true;placePulse(x,y,'#c0ecc0');setStatus('留め具が仕切り板を受け止めた。東の水路も通ったよ。');
 }else if(r==='final'){
  if(!state.finalDrain||!state.finalSplit){setStatus('水番が安全のため主水門を止めている。西の水位と、東の分流を確かめよう。');return true;}
  state.restoreVillage=true;placePulse(x,y,'#ebffd2');placePulse(8,0,'#c5f8da');
  setStatus('主水門が開いた。村へ向かう水が、白い高さで落ち着いた。北の出口から戻ろう。');
 }else return false;
 sync();saveCampaign();return true;
}
