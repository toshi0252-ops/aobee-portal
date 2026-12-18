"use strict";
/* あおびー大戦 序盤縦切り: 画面遷移と入力の glue */
const E = window.SRPGEngine;
let DATA = null, run = null, st = null, stageIdx = 0;
let sel = null; // {unit, mode, preMove, weaponIdx, hoshiCmd}
let busy = false;
const settings = { anim: localStorage.getItem("aobee-taisen-anim") !== "off", sound: localStorage.getItem("aobee-taisen-sound") !== "off", bgm: localStorage.getItem("aobee-taisen-bgm") !== "off" };
window.SRPG_SFX_ON = settings.sound; // battle.js の効果音（爆発音）の ON/OFF
const $ = id => document.getElementById(id);
/* ============ BGM（WebAudio合成・外部音源なし／全曲オリジナル） ============
   試作版（1マップ）の AudioSys からBGM部（4曲＋クリアファンファーレ）を移植。
   効果音は従来どおり common/v1/battle.js 側が担う。ON/OFF は settings.bgm と連動 */
const BgmSys=(function(){
  var ctx=null, master=null, bgmBus=null, noiseBuf=null;
  var muted=!settings.bgm, currentTrack=null, desiredTrack=null, switchingTo=null;
  var step=0, nextStepTime=0, switchToken=0, fanfareActive=false;

  function freq(m){ return 440*Math.pow(2,(m-69)/12); }
  function tone(dest,f,t,dur,type,vol,attack,slideTo){
    var o=ctx.createOscillator(), g=ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(f,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo), t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol, t+(attack||0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t+dur+0.05);
  }
  function noiseHit(dest,t,dur,vol,fFrom,fTo,type){
    var src=ctx.createBufferSource(); src.buffer=noiseBuf; src.loop=true;
    src.playbackRate.value=0.7+Math.random()*0.6;
    var fl=ctx.createBiquadFilter(); fl.type=type||"lowpass";
    fl.frequency.setValueAtTime(fFrom,t);
    if(fTo) fl.frequency.exponentialRampToValueAtTime(Math.max(30,fTo), t+dur);
    var g=ctx.createGain();
    g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    src.connect(fl); fl.connect(g); g.connect(dest);
    src.start(t); src.stop(t+dur+0.05);
  }

  var TRACKS={
    /* タイトル：星のテーマ（穏やかなCメジャー） */
    title:{ bpm:96, len:64, gain:0.95, melType:"triangle", melVol:0.20, bassVol:0.15, padVol:0.045,
      mel:[[0,72,4],[4,76,4],[8,79,6],[14,76,2],[16,81,6],[22,79,2],[24,76,4],[28,74,4],[32,72,8],[40,69,4],[44,71,4],[48,72,6],[54,74,2],[56,76,8]],
      bass:[[0,48,14],[16,53,14],[32,45,14],[48,43,14]],
      pads:[[0,[60,64,67],16],[16,[57,60,65],16],[32,[57,60,64],16],[48,[55,59,62],16]] },
    /* 会話：静かで物語調（オルゴール風サイン波＋薄いパッド） */
    story:{ bpm:74, len:64, gain:0.8, melType:"sine", melVol:0.20, bassVol:0.13, padVol:0.04,
      mel:[[0,76,10],[16,74,10],[32,72,14],[48,69,8],[56,71,6]],
      bass:[[0,45,16],[16,41,16],[32,48,16],[48,43,16]],
      pads:[[0,[57,60,64],16],[16,[53,57,60],16],[32,[55,60,64],16],[48,[55,59,62],16]] },
    /* 自軍フェイズ：勇ましい行進曲（スクエア波メロディ＋バスドラム／スネア） */
    march:{ bpm:132, len:64, gain:1.0, melType:"square", melVol:0.075, bassType:"triangle", bassVol:0.22,
      mel:[[0,72,2],[2,72,2],[4,76,2],[6,79,2],[8,79,4],[12,76,2],[14,74,2],[16,72,2],[18,74,2],[20,76,2],[22,79,2],[24,81,4],[28,79,2],[30,76,2],[32,74,2],[34,74,2],[36,77,2],[38,81,2],[40,79,4],[44,76,2],[46,74,2],[48,72,2],[50,76,2],[52,79,2],[54,84,2],[56,81,6],[62,79,2]],
      bass:[[0,48,2],[2,55,2],[4,48,2],[6,55,2],[8,48,2],[10,55,2],[12,48,2],[14,55,2],[16,43,2],[18,50,2],[20,43,2],[22,50,2],[24,43,2],[26,50,2],[28,43,2],[30,50,2],[32,41,2],[34,48,2],[36,41,2],[38,48,2],[40,41,2],[42,48,2],[44,41,2],[46,48,2],[48,43,2],[50,50,2],[52,43,2],[54,50,2],[56,43,2],[58,50,2],[60,43,2],[62,50,2]],
      drums:function(s,t){
        if(s%8===0) tone(bgmBus,130,t,0.12,"sine",0.30,0.002,45);
        if(s%16===4||s%16===12) noiseHit(bgmBus,t,0.12,0.15,1800,600,"bandpass");
        if(s%2===1) noiseHit(bgmBus,t,0.03,0.04,6500,null,"highpass");
      } },
    /* 敵フェイズ：少し不穏（Dマイナー、低音パルス＋半音の緊張） */
    enemy:{ bpm:96, len:64, gain:0.9, melType:"sine", melVol:0.16, melAttack:0.08, bassType:"triangle", bassVol:0.20, padVol:0.05,
      mel:[[0,62,8],[10,63,6],[20,62,4],[28,58,8],[40,61,10],[56,57,6]],
      bass:[[0,38,3],[4,38,3],[8,38,3],[12,38,3],[16,38,3],[20,38,3],[24,39,3],[28,38,3],[32,38,3],[36,38,3],[40,38,3],[44,38,3],[48,36,3],[52,38,3],[56,39,3],[60,41,3]],
      pads:[[0,[50,53,57],32],[32,[51,55,58],32]],
      drums:function(s,t){
        if(s===0||s===32) tone(bgmBus,98,t,0.35,"sine",0.22,0.005,49);
      } }
  };

  function scheduleStep(tr,s,t,sd){
    var i,ev,j;
    for(i=0;i<tr.mel.length;i++){ ev=tr.mel[i]; if(ev[0]===s) tone(bgmBus,freq(ev[1]),t,ev[2]*sd*0.92,tr.melType||"triangle",tr.melVol||0.18,tr.melAttack||0.01); }
    if(tr.bass) for(i=0;i<tr.bass.length;i++){ ev=tr.bass[i]; if(ev[0]===s) tone(bgmBus,freq(ev[1]),t,ev[2]*sd*0.95,tr.bassType||"sine",tr.bassVol||0.16); }
    if(tr.pads) for(i=0;i<tr.pads.length;i++){ ev=tr.pads[i]; if(ev[0]===s){ for(j=0;j<ev[1].length;j++) tone(bgmBus,freq(ev[1][j]),t,ev[2]*sd,"sine",tr.padVol||0.04,0.4); } }
    if(tr.drums) tr.drums(s,t);
  }
  function tick(){
    if(!ctx||!currentTrack||fanfareActive) return;
    var tr=TRACKS[currentTrack]; if(!tr) return;
    var sd=60/tr.bpm/4;
    if(nextStepTime<ctx.currentTime-0.2) nextStepTime=ctx.currentTime+0.05;
    while(nextStepTime<ctx.currentTime+0.15){
      scheduleStep(tr,step,nextStepTime,sd);
      step=(step+1)%tr.len;
      nextStepTime+=sd;
    }
  }
  function startTrack(name){
    currentTrack=name; switchingTo=null; step=0;
    nextStepTime=ctx.currentTime+0.06;
    var g=0.5*(TRACKS[name].gain||1), now=ctx.currentTime;
    bgmBus.gain.cancelScheduledValues(now);
    bgmBus.gain.setValueAtTime(Math.max(0.0001,bgmBus.gain.value),now);
    bgmBus.gain.linearRampToValueAtTime(g,now+0.6);
  }
  function fadeTo(name){
    if(!ctx||fanfareActive||name===currentTrack||name===switchingTo) return;
    switchingTo=name;
    var tok=++switchToken, now=ctx.currentTime;
    bgmBus.gain.cancelScheduledValues(now);
    bgmBus.gain.setValueAtTime(Math.max(0.0001,bgmBus.gain.value),now);
    bgmBus.gain.linearRampToValueAtTime(0.0001,now+0.4);
    currentTrack=null;
    setTimeout(function(){ if(tok===switchToken&&ctx) startTrack(name); },430);
  }
  function ensure(){
    if(ctx){ if(ctx.state==="suspended") ctx.resume(); return true; }
    try{
      var AC=window.AudioContext||window.webkitAudioContext;
      if(!AC) return false;
      ctx=new AC();
      master=ctx.createGain(); master.gain.value=muted?0:0.9; master.connect(ctx.destination);
      bgmBus=ctx.createGain(); bgmBus.gain.value=0.0001; bgmBus.connect(master);
      noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      var d=noiseBuf.getChannelData(0);
      for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      setInterval(tick,40);
      if(desiredTrack) startTrack(desiredTrack);
      return true;
    }catch(e){ return false; }
  }
  function setDesired(name){
    if(name===desiredTrack) return;
    desiredTrack=name;
    if(ctx&&!fanfareActive) fadeTo(name);
  }
  /* クリア時：短い勝利ファンファーレ（ワンショット）→ 終了後にタイトル曲へ */
  function fanfare(){
    if(!ensure()) return;
    fanfareActive=true; currentTrack=null; switchingTo=null; switchToken++;
    var now=ctx.currentTime, t0=now+0.06;
    bgmBus.gain.cancelScheduledValues(now);
    bgmBus.gain.setValueAtTime(Math.max(0.0001,bgmBus.gain.value),now);
    bgmBus.gain.linearRampToValueAtTime(0.5,now+0.12);
    var seq=[[0,72,0.15],[0.16,76,0.15],[0.32,79,0.15],[0.48,84,0.55],[1.05,79,0.15],[1.21,84,1.0]];
    seq.forEach(function(n){
      tone(bgmBus,freq(n[1]),t0+n[0],n[2],"sawtooth",0.10,0.01);
      tone(bgmBus,freq(n[1]),t0+n[0],n[2],"square",0.05,0.01);
    });
    [72,76,79].forEach(function(m){ tone(bgmBus,freq(m),t0+1.21,1.0,"triangle",0.08,0.01); });
    tone(bgmBus,freq(48),t0,0.5,"triangle",0.18);
    tone(bgmBus,freq(48),t0+1.21,1.0,"triangle",0.18);
    setTimeout(function(){
      fanfareActive=false;
      if(desiredTrack) fadeTo(desiredTrack);
    },2500);
  }
  function setEnabled(on){
    muted=!on;
    if(ctx&&master){
      var now=ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value,now);
      master.gain.linearRampToValueAtTime(muted?0:0.9,now+0.15);
    }
  }
  return {
    ensure:ensure, setDesired:setDesired, fanfare:fanfare, setEnabled:setEnabled,
    debug:function(){ return { hasCtx:!!ctx, state:ctx?ctx.state:"none", track:currentTrack, desired:desiredTrack, muted:muted, fanfare:fanfareActive }; }
  };
})();

/* ============ BGMの場面判定と配線 ============
   会話・一枚絵・各種オーバーレイ表示中は物語調、結果画面はタイトル曲、敵フェイズは敵曲、それ以外は自軍行進曲 */
let bgmDialogDepth = 0;
const _showDialogForBgm = window.showDialog;
window.showDialog = function (lines) {
  bgmDialogDepth++;
  return _showDialogForBgm(lines).finally(() => { bgmDialogDepth--; });
};
let bgmArtOpen = false;
function bgmDesiredTrack() {
  if (!$("title-screen").classList.contains("hidden")) return "title";
  if (bgmDialogDepth > 0 || bgmArtOpen) return "story";
  if (!$("deploy").classList.contains("hidden")) return "story";
  if (!$("intermission").classList.contains("hidden")) return "story";
  if (!$("route-overlay").classList.contains("hidden")) return "story";
  if (document.querySelector(".core-ov")) return "story";
  if (st && st.result) return "title";
  if (st && st.phase === "enemy") return "enemy";
  if (st) return "march";
  return "title";
}
/* 再生開始は最初のユーザー操作を起点にする（自動再生制限対策） */
window.addEventListener("pointerdown", () => { BgmSys.ensure(); }, { passive: true });
setInterval(() => { BgmSys.setDesired(bgmDesiredTrack()); }, 400);

/* 中断セーブ（面の途中の戦況）の保存キー。run のセーブ（E.saveRun）とは別に持つ */
const BKEY = "aobee-srpg-battle-v1";
function saveAll() {
  if (run) E.saveRun(localStorage, run);
  if (st && !st.result) {
    try { localStorage.setItem(BKEY, JSON.stringify(E.serializeState(st))); } catch (e) { /* 保存失敗時は中断セーブなしで続行 */ }
  } else if (st) {
    localStorage.removeItem(BKEY); // 勝敗が確定した戦況は再開対象にしない
  }
}
function loadBattleSave() {
  if (!DATA) return null;
  try {
    const raw = localStorage.getItem(BKEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || typeof s !== "object") return null;
    if (!Number.isInteger(s.stageIdx) || s.stageIdx < 0 || s.stageIdx >= DATA.stages.stages.length) return null;
    if (!Array.isArray(s.units) || !s.units.length) return null;
    if (!Number.isInteger(s.turn) || s.turn < 1) return null;
    return s;
  } catch (e) { return null; } // 壊れた保存内容では再開ボタンを出さない
}
/* 素材マップ: 会話顔グラと戦闘シーンのユニット絵（プレビュー単一ファイル版では __IMG のデータURIを優先） */
window.FACE_MAP = { aobee: "faces/aobee.jpg", warubee: "faces/warubee.jpg", galdo: "faces/galdo.jpg", marmi: "faces/marmi.jpg", poco: "faces/poco.jpg", minori: "faces/minori.jpg", mio: "faces/mio.jpg", teru: "faces/teru.jpg", hayate: "faces/hayate.jpg", tia: "faces/tia.jpg", seira: "faces/seira.jpg", rocco: "faces/rocco.jpg", mist: "faces/mist.jpg", ganzou: "chars/ganzou.jpg", granz: "chars/granz.jpg" };
/* 表情バリエーション: 会話行の第3要素（smile/serious/sad）で差し替わる。無いキャラ・表情は通常顔にフォールバック */
window.FACE_EXPR = {
  aobee: { smile: "faces/aobee_smile.jpg", serious: "faces/aobee_serious.jpg", sad: "faces/aobee_sad.jpg" },
  warubee: { smile: "faces/warubee_smile.jpg", serious: "faces/warubee_serious.jpg", sad: "faces/warubee_sad.jpg" },
  galdo: { smile: "faces/galdo_smile.jpg", serious: "faces/galdo_serious.jpg", sad: "faces/galdo_sad.jpg" },
  marmi: { smile: "faces/marmi_smile.jpg", serious: "faces/marmi_serious.jpg", sad: "faces/marmi_sad.jpg" },
  poco: { smile: "faces/poco_smile.jpg", serious: "faces/poco_serious.jpg", sad: "faces/poco_sad.jpg" },
  minori: { smile: "faces/minori_smile.jpg", serious: "faces/minori_serious.jpg", sad: "faces/minori_sad.jpg" },
  mio: { smile: "faces/mio_smile.jpg", serious: "faces/mio_serious.jpg", sad: "faces/mio_sad.jpg" },
  teru: { smile: "faces/teru_smile.jpg", serious: "faces/teru_serious.jpg", sad: "faces/teru_sad.jpg" },
  hayate: { smile: "faces/hayate_smile.jpg", serious: "faces/hayate_serious.jpg", sad: "faces/hayate_sad.jpg" },
  tia: { smile: "faces/tia_smile.jpg", serious: "faces/tia_serious.jpg", sad: "faces/tia_sad.jpg" },
  seira: { smile: "faces/seira_smile.jpg", serious: "faces/seira_serious.jpg", sad: "faces/seira_sad.jpg" },
  rocco: { smile: "faces/rocco_smile.jpg", serious: "faces/rocco_serious.jpg", sad: "faces/rocco_sad.jpg" },
  mist: { smile: "faces/mist_smile.jpg", serious: "faces/mist_serious.jpg", sad: "faces/mist_sad.jpg" }
};
window.POSE_STEMS = ["gearstar","gardon","oven-marmi","poco-dash","minori-unit","mio-unit","teru-carry","hayate-spin","tia-luster","seira-brig","rocco-works","warugia-custom","ganzou","mistral","lastgear"];
window.UNIT_ART = { gearstar: "units/gearstar.png", galdon: "units/gardon.png", ovenmarmi: "units/oven-marmi.png", pocodash: "units/poco-dash.png", moomoo: "units/minori-unit.png", hoshifune: "units/mio-unit.png", telcarry: "units/teru-carry.png", hayatespin: "units/hayate-spin.png", tialaster: "units/tia-luster.png", seirabrig: "units/seira-brig.png", rocco: "units/rocco-works.png", roccoworks_ally: "units/rocco-works.png", mistral: "units/mistral.png", warugear: "units/warugia-custom.png", warugear_ally: "units/warugia-custom.png", cog: "units/sabi-cog.png", bannin: "units/bannin-cog.png", karakuri: "units/karakuri-boss.png", karakurishin: "units/karakuri-boss.png" , banninkai: "units/banninkai.png", bousouboss: "units/bousouboss.png", cogair: "units/cogair.png", cogsea: "units/cogsea.png", fogdevice: "units/fogdevice.png", fortress: "units/fortress.png", fuusha: "units/fuusha.png", ganzou: "units/ganzou.png", kaizokuboss: "units/kaizokuboss.png", kuutei: "units/kuutei.png", kuuteiboss: "units/kuuteiboss.png", kuzokuboss: "units/kuzokuboss.png", lastgear: "units/lastgear.png", sabicore: "units/sabicore.png", sajou: "units/sajou.png", sajouboss: "units/sajouboss.png", shuei: "units/shuei.png", shueiboss: "units/shueiboss.png", sniper: "units/sniper.png", toride: "units/toride.png", toubatsuboss: "units/toubatsuboss.png", yuragi: "units/yuragi.png", yuragiboss: "units/yuragiboss.png", sniperboss: "units/sniperboss.png", tsuigekiboss: "units/tsuigekiboss.png"};
window.assetUrl = p => (window.__IMG && window.__IMG[p]) || ("assets/" + p);
window.TILE_ART = { ".": ["tiles/plain.jpg", "tiles/plain2.jpg", "tiles/plain3.jpg"], P: ["tiles/path.jpg", "tiles/path2.jpg"], G: ["tiles/gear.jpg", "tiles/gear2.jpg"], F: ["tiles/forest.jpg", "tiles/forest2.jpg", "tiles/forest3.jpg"], V: ["tiles/village.jpg", "tiles/village2.jpg", "tiles/village3.jpg"], R: ["tiles/river.jpg", "tiles/river2.jpg"], W: ["tiles/water.jpg", "tiles/water2.jpg"], S: ["tiles/sand.jpg", "tiles/sand2.jpg"], L: "tiles/lamp.jpg", D: "tiles/block.jpg", X: "tiles/block.jpg" };
/* マップ駒専用アイコン（顔・上半身を大きく切り出した視認性重視版） */
window.UNIT_ICON = { gearstar: "icons/gearstar.png", galdon: "icons/gardon.png", ovenmarmi: "icons/oven-marmi.png", pocodash: "icons/poco-dash.png", moomoo: "icons/minori-unit.png", hoshifune: "icons/mio-unit.png", telcarry: "icons/teru-carry.png", hayatespin: "icons/hayate-spin.png", tialaster: "icons/tia-luster.png", seirabrig: "icons/seira-brig.png", rocco: "icons/rocco-works.png", roccoworks_ally: "icons/rocco-works.png", mistral: "icons/mistral.png", warugear: "icons/warugia-custom.png", warugear_ally: "icons/warugia-custom.png", cog: "icons/sabi-cog.png", bannin: "icons/bannin-cog.png", karakuri: "icons/karakuri-boss.png", karakurishin: "icons/karakuri-boss.png" , banninkai: "icons/banninkai.png", bousouboss: "icons/bousouboss.png", cogair: "icons/cogair.png", cogsea: "icons/cogsea.png", fogdevice: "icons/fogdevice.png", fortress: "icons/fortress.png", fuusha: "icons/fuusha.png", ganzou: "icons/ganzou.png", kaizokuboss: "icons/kaizokuboss.png", kuutei: "icons/kuutei.png", kuuteiboss: "icons/kuuteiboss.png", kuzokuboss: "icons/kuzokuboss.png", lastgear: "icons/lastgear.png", sabicore: "icons/sabicore.png", sajou: "icons/sajou.png", sajouboss: "icons/sajouboss.png", shuei: "icons/shuei.png", shueiboss: "icons/shueiboss.png", sniper: "icons/sniper.png", toride: "icons/toride.png", toubatsuboss: "icons/toubatsuboss.png", yuragi: "icons/yuragi.png", yuragiboss: "icons/yuragiboss.png", animal: "icons/animal.png", citizen: "icons/citizen.png", ship: "icons/ship.png", mistworker: "faces/mist.jpg", sniperboss: "icons/sniperboss.png", tsuigekiboss: "icons/tsuigekiboss.png"};
const panel = new Panel($("panel"));
const grid = new GridMap($("grid"), onTapCell);

async function boot() {
  const [pilots, units, stages, parts] = await Promise.all([
    fetch("data/pilots.json").then(r => r.json()),
    fetch("data/units.json").then(r => r.json()),
    fetch("data/stages.json").then(r => r.json()),
    fetch("data/parts.json").then(r => r.json())
  ]);
  DATA = { pilots, units, stages, parts };
  refreshTitle();
}
function fmtDate(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, "0");
  return (d.getMonth() + 1) + "/" + d.getDate() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
function refreshTitle() {
  // タイトルの絵は index.html 側のキービジュアル1枚に統一（旧: JSで opening.jpg を挿していたが二重表示になったため撤去）
  const saved = E.loadRun(localStorage, DATA);
  // 面の挿入・改番でクリア記録の写し替えが起きた場合、旧インデックス前提の中断セーブ（戦況）は
  // 別の面を指してしまうため破棄する（育成・クリア記録そのものはキー方式で引き継がれる）
  if (saved && saved._remapped) { localStorage.removeItem(BKEY); delete saved._remapped; }
  $("btn-continue").disabled = !saved;
  const bs = loadBattleSave();
  const rb = $("btn-resume");
  if (bs && saved) {
    rb.classList.remove("hidden");
    const bsStage = DATA.stages.stages[bs.stageIdx];
    rb.textContent = "つづきから（" + (bsStage.ex ? "EX面" : "第" + bsStage.id + "面") + " ターン" + bs.turn + "）";
  } else rb.classList.add("hidden");
  $("btn-anim").textContent = "戦闘アニメ（横画面）: " + (settings.anim ? "ON" : "OFF");
  $("btn-sound").textContent = "効果音: " + (settings.sound ? "ON" : "OFF");
  $("btn-bgm").textContent = "BGM: " + (settings.bgm ? "ON" : "OFF");
  // 本編クリア済み表示（EX面の解放通知）
  let banner = $("clear-banner");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "clear-banner";
    banner.style.cssText = "color:#fde68a;font-size:13px;font-weight:700";
    $("title-screen").insertBefore(banner, $("stage-select"));
  }
  const gameCleared = !!(saved && saved.gameCleared);
  banner.textContent = gameCleared ? "★ 本編クリア済み ★ 隠しEX面（後日談・全3面）が解放されています" : "";
  banner.classList.toggle("hidden", !gameCleared);
  // 手動セーブスロットからの再開（スロットがある時だけ出す）
  let slotBox = $("slot-loads");
  if (!slotBox) {
    slotBox = document.createElement("div");
    slotBox.id = "slot-loads";
    $("title-screen").insertBefore(slotBox, $("stage-select"));
  }
  slotBox.innerHTML = "";
  for (let slot = 1; slot <= E.SAVE_SLOTS; slot++) {
    const info = E.saveSlotInfo(localStorage, slot);
    if (!info) continue;
    const b = document.createElement("button");
    b.className = "sub";
    b.style.marginTop = "6px";
    b.textContent = "スロット" + slot + "からつづける（" + (info.gameCleared ? "本編クリア済み" : info.clearedCount + "面クリア") + (info.savedAt ? "／" + fmtDate(info.savedAt) : "") + "）";
    b.addEventListener("click", () => {
      const loaded = E.loadRunFromSlot(localStorage, DATA, slot);
      if (!loaded) { refreshTitle(); return; }
      run = loaded;
      E.saveRun(localStorage, run);
      localStorage.removeItem(BKEY);
      const path = E.stagePath(DATA, run);
      let idx = path.find(i => !(run.clearedStages || []).includes(i));
      if (idx === undefined) idx = path[path.length - 1];
      startStage(idx);
    });
    slotBox.appendChild(b);
  }
  const ss = $("stage-select");
  if (saved && saved.cleared > 0) {
    ss.classList.remove("hidden"); ss.innerHTML = "";
    const label = document.createElement("div");
    label.style.cssText = "color:#94a3b8;font-size:12px;margin-top:6px";
    label.textContent = "面を選んで始める（育成は引き継ぎます）";
    ss.appendChild(label);
    const unlockedSet = new Set([0, ...(saved.clearedStages || [])]);
    for (const i of (saved.clearedStages || [])) {
      const n = E.nextStageIndex(DATA, saved, i);
      if (n >= 0) unlockedSet.add(n);
      const s = DATA.stages.stages[i];
      if (s && s.nextByRoute) { unlockedSet.add(s.nextByRoute.A); unlockedSet.add(s.nextByRoute.B); }
    }
    if (saved.gameCleared) { // 本編クリアで EX 面（後日談・全EX面）を解放
      DATA.stages.stages.forEach((s, i) => { if (s.ex) unlockedSet.add(i); });
    }
    [...unlockedSet].sort((a, b) => a - b).forEach(i => {
      const s = DATA.stages.stages[i];
      if (!s) return;
      const b = document.createElement("button"); b.className = "sub";
      b.textContent = s.ex ? "EX面 " + s.title + "（後日談）" : "第" + s.id + "面 " + s.title + (s.route ? "（" + s.route + "ルート）" : "");
      b.style.marginTop = "6px";
      b.addEventListener("click", () => {
        run = saved;
        if (s.route && !run.route) { run.route = s.route; E.saveRun(localStorage, run); }
        startStage(i);
      });
      ss.appendChild(b);
    });
  } else ss.classList.add("hidden");
}
$("btn-new").addEventListener("click", () => { localStorage.removeItem(BKEY); run = E.createRun(DATA); startStage(0); });
$("btn-resume").addEventListener("click", () => {
  const savedRun = E.loadRun(localStorage, DATA);
  const bs = loadBattleSave();
  if (!savedRun || !bs) { refreshTitle(); return; }
  run = savedRun;
  st = E.restoreState(DATA, run, bs);
  stageIdx = st.stageIdx; sel = null; busy = false;
  $("title-screen").classList.add("hidden"); $("app").classList.remove("hidden");
  setOrientation();
  render(); // 再開直後は味方フェイズ（restoreState が phase を味方側に固定）
});
$("btn-continue").addEventListener("click", () => {
  const saved = E.loadRun(localStorage, DATA);
  if (saved) {
    run = saved;
    const path = E.stagePath(DATA, run);
    let idx = path.find(i => !(run.clearedStages || []).includes(i));
    if (idx === undefined) idx = path[path.length - 1];
    startStage(idx);
  }
});
$("btn-anim").addEventListener("click", () => {
  settings.anim = !settings.anim;
  localStorage.setItem("aobee-taisen-anim", settings.anim ? "on" : "off");
  refreshTitle();
});
$("btn-sound").addEventListener("click", () => {
  settings.sound = !settings.sound;
  localStorage.setItem("aobee-taisen-sound", settings.sound ? "on" : "off");
  window.SRPG_SFX_ON = settings.sound;
  refreshTitle();
});
$("btn-bgm").addEventListener("click", () => {
  settings.bgm = !settings.bgm;
  localStorage.setItem("aobee-taisen-bgm", settings.bgm ? "on" : "off");
  BgmSys.setEnabled(settings.bgm);
  refreshTitle();
});
$("btn-panel").addEventListener("click", () => document.body.classList.toggle("panel-hidden"));
$("btn-title").addEventListener("click", () => {
  if (run) E.saveRun(localStorage, run);
  $("app").classList.add("hidden"); $("title-screen").classList.remove("hidden"); refreshTitle();
});
$("btn-phase").addEventListener("click", () => { if (!busy && st && !st.result) enemyTurn(); });

function isLandscape() { return window.innerWidth > window.innerHeight; }
function setOrientation() { document.body.classList.toggle("landscape", isLandscape()); }
window.addEventListener("resize", setOrientation);

/* イベント一枚絵を全画面で見せて、タップで進む */
const artsShown = new Set(); // 面開始前の一枚絵は1セッションに1回だけ（再挑戦で繰り返さない）
/* 戦闘シーンの背景は防御側の立っている地形で決める（市販SRPGの作法） */
const BG_MAP = { ".": "bgs/bg_plain.jpg", P: "bgs/bg_plain.jpg", L: "bgs/bg_night.jpg", G: "bgs/bg_gear.jpg", D: "bgs/bg_gear.jpg", X: "bgs/bg_gear.jpg", F: "bgs/bg_forest.jpg", V: "bgs/bg_village.jpg", R: "bgs/bg_water.jpg", W: "bgs/bg_water.jpg", S: "bgs/bg_sand.jpg" };
/* 幹部・総帥・ライバルは面ごとに初戦闘でカットインを出す */
const BOSS_CUTIN = { warubee: { img: "faces/warubee.jpg", label: "ライバル" }, ganzou: { img: "chars/ganzou.jpg", label: "ラストワークス幹部" }, mist: { img: "chars/mist.jpg", label: "ラストワークス幹部" }, granz: { img: "chars/granz.jpg", label: "ラストワークス総帥" } };
/* 敵ユニットは pilotId を持たない（常に null）ため、カットインの照合は unitId で行う */
const BOSS_CUTIN_UNIT = { warugear: "warubee", ganzou: "ganzou", mistral: "mist", lastgear: "granz" };
const cutinsShown = new Set();
function sceneOpts(atkU, defU) {
  const opts = { bg: BG_MAP[E.terrainChar(st.stage, defU.x, defU.y)] || "bgs/bg_plain.jpg" };
  const boss = [defU, atkU].find(u => u.side === "enemy" && BOSS_CUTIN_UNIT[u.unitId]);
  if (boss && !cutinsShown.has(E.stageKey(st.stage) + "|" + boss.unitId)) {
    cutinsShown.add(E.stageKey(st.stage) + "|" + boss.unitId);
    const c = BOSS_CUTIN[BOSS_CUTIN_UNIT[boss.unitId]];
    opts.cutin = { img: c.img, label: c.label, name: boss.name };
  }
  return opts;
}
async function showStageArt(art, stage) {
  if (!art) return;
  const head = stage.ex ? "EX面「" + stage.title + "」" : "第" + stage.id + "面「" + stage.title + "」";
  await showEventArt("events/" + art.file, head + " ― " + art.caption);
}
function showEventArt(path, caption) {
  return new Promise(res => {
    bgmArtOpen = true;
    const ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;background:#020617;z-index:70;display:flex;align-items:center;justify-content:center;cursor:pointer";
    ov.innerHTML = "<img src='" + assetUrl(path) + "' alt='' style='max-width:100%;max-height:100%;object-fit:contain'><div style='position:absolute;left:0;right:0;bottom:0;padding:26px 14px 10px;background:linear-gradient(transparent,rgba(2,6,23,.88));color:#e2e8f0'><div style='font-weight:700'>" + caption + "</div><div style='text-align:right;color:#94a3b8;font-size:11px'>タップで進む ▼</div></div>";
    ov.addEventListener("click", () => { bgmArtOpen = false; document.body.removeChild(ov); res(); });
    document.body.appendChild(ov);
  });
}

/* ===== 出撃メンバー選択（面開始前） =====
   既定選択は従来の allies どおり。固定メンバーは外せず、枠数を超えて選べない。
   選ばなかったメンバーはその面に出撃しない（配置は allies のスロット順に割り当てる）。 */
let deployIdx = 0, deploySel = new Set();
function startStage(idx) {
  // 戦闘背景7点を先読みしておく（初回戦闘で背景だけ表示が間に合わない事故の対策）
  Object.values(BG_MAP).forEach(p => { const im = new Image(); im.src = assetUrl(p); });
  openDeploy(idx);
}
function openDeploy(idx) {
  const info = E.deployInfo(DATA, run, idx);
  // 全員出撃しかありえない面（第1面など）は選択画面を出さず、そのまま出撃する
  if (!info.needsChoice) { beginStage(idx, info.defaultSelection); return; }
  deployIdx = idx;
  deploySel = new Set(info.defaultSelection);
  renderDeploy();
  $("deploy").classList.remove("hidden");
}
function closeDeploy() { $("deploy").classList.add("hidden"); }
function renderDeploy() {
  const info = E.deployInfo(DATA, run, deployIdx);
  const stage = DATA.stages.stages[deployIdx];
  let h = "<div class='im-inner'>";
  h += "<div class='im-head'><h2>出撃メンバー選択</h2><div class='im-funds'>出撃枠 " + deploySel.size + " / " + info.limit + "</div></div>";
  h += "<div class='stat'>" + (stage.ex ? "EX面" : "第" + stage.id + "面") + "「" + stage.title + "」へ出撃するメンバーを選んでください。タップで選択／解除、固定メンバーは外せません。</div>";
  if (info.unavailable.length) {
    h += "<div class='stat' style='color:#fca5a5'>参加不可: " + info.unavailable.map(pid => DATA.pilots.pilots[pid].name + "（負傷療養中）").join("、") + "</div>";
  }
  h += "<div class='im-tabs'>";
  for (const pid of info.roster) {
    const p = DATA.pilots.pilots[pid], u = DATA.units.units[p.unit], g = run.pilots[pid];
    const face = window.FACE_MAP[pid];
    const fixed = info.fixed.includes(pid);
    const on = deploySel.has(pid);
    h += "<button class='im-tab" + (on ? " active" : "") + "' data-pilot='" + pid + "'" + (fixed ? " disabled" : "") + ">" +
      (face ? "<img src='" + assetUrl(face) + "' alt=''>" : "") + p.name + "／" + u.name + " Lv" + g.level + (fixed ? "（固定）" : "") + "</button>";
  }
  h += "</div>";
  h += "<div class='im-topbtns'><button data-act='go' class='primary'" + (deploySel.size === 0 ? " disabled" : "") + ">このメンバーで出撃</button><button data-act='cancel'>やめる</button></div>";
  h += "</div>";
  const el = $("deploy");
  el.innerHTML = h;
  el.querySelectorAll("button[data-pilot]").forEach(b => b.addEventListener("click", () => {
    const pid = b.dataset.pilot;
    if (info.fixed.includes(pid)) return;
    if (deploySel.has(pid)) deploySel.delete(pid);
    else { if (deploySel.size >= info.limit) return; deploySel.add(pid); }
    renderDeploy();
  }));
  el.querySelector("[data-act='go']").addEventListener("click", () => { closeDeploy(); beginStage(deployIdx, [...deploySel]); });
  el.querySelector("[data-act='cancel']").addEventListener("click", () => { closeDeploy(); $("btn-title").click(); });
}

async function beginStage(idx, selection) {
  stageIdx = idx; sel = null;
  st = E.startStage(DATA, run, idx, selection);
  $("title-screen").classList.add("hidden"); $("app").classList.remove("hidden");
  setOrientation();
  saveAll(); // 面開始時点の戦況も中断セーブに残す
  render();
  if (st.stage.artBefore && !artsShown.has(idx)) { artsShown.add(idx); await showStageArt(st.stage.artBefore, st.stage); }
  const introLines = E.stageIntroLines(st.stage, run); // 第14面はルート別台詞を差し込んだ実効行列
  if (introLines.length) await showDialog(introLines);
  if (st.pendingChoice) await presentCoreChoice(); // コア面（atStart）: 開始直後にコア選択を提示
  await maybeForesightDialog(); // ティアの予見: 開始時点で既に致命的な危険があれば警告台詞
  render();
}
function objectiveText() {
  let t = st.stage.winType === "boss" ? "目的: ボスの撃破" : st.stage.winType === "bosses" ? "目的: ボス全員の撃破" : "目的: 敵の全滅";
  if (st.stage.coreChoice) { // 第24面: コア選択の状態に応じて目的を出し分ける
    const spec = st.stage.coreChoice;
    const trig = st.units.find(u => u.side === "enemy" && u.unitId === spec.triggerUnit);
    if (st.coreChoice === "stop") t = "目的: コアに隣接して制御の書き換え（作業 " + (st.sealProgress || 0) + "/" + (spec.sealTurns || 2) + "）";
    else if (st.coreChoice === "destroy") t = "目的: サビのコアを破壊する";
    else if (trig && trig.hp > 0) t = "目的: ラストギアを倒し、コアへの道を開く（コアはバリアで守られている）";
  }
  if (st.stage.gate) t += st.gateOpen ? "／砦の門は開いた" : "／砦の門は閉じている（ボスを倒すと開く）";
  if (st.stage.loseNpc) t += "／" + (st.stage.protectLabel || "動物") + "を守る";
  if (st.stage.turnLimit) t += "／" + st.stage.turnLimit + "ターン以内";
  if (st.fogActive) t += "／霧: 灯りの近く以外は命中-30";
  if (st.rustStorm) t += "／錆嵐: 敵攻撃+10%";
  return t;
}
function render() {
  if (!st) return;
  $("hd-stage").textContent = st.stage.ex ? "EX面 " + st.stage.title : "第" + st.stage.id + "面 " + st.stage.title;
  $("hd-turn").textContent = "TURN " + st.turn;
  $("hd-obj").textContent = objectiveText();
  $("hd-funds").textContent = "歯車コイン " + run.funds;
  let moveTiles = [], attackTiles = [];
  if (sel && sel.mode === "select") moveTiles = E.computeMoveRange(st, sel.unit);
  if (sel && sel.mode === "target") attackTiles = targetTiles();
  if (sel && sel.mode === "healTarget") attackTiles = healTargetTiles();
  if (sel && sel.mode === "hoshiTarget") attackTiles = E.living(st, "ally").map(u => ({ x: u.x, y: u.y }));
  // ティアの予見（味方フェイズ中だけ、次の敵フェイズの危険を先読みして警告を出す）
  st.foresight = (st.phase === "player" && !st.result) ? E.foreseeThreats(st) : null;
  grid.setHighlights(moveTiles, attackTiles);
  grid.render(st);
  if (sel?.mode === "inspectEnemy" && st.phase === "player" && !st.result) {
    const width = st.stage.terrain[0].length;
    const cells = $("grid").children;
    const enemy = sel.unit;
    const tiles = E.enemyThreatTiles(st, enemy);
    for (const { x, y } of tiles) cells[y * width + x].classList.add("hl-enemy-reach");
    cells[enemy.y * width + enemy.x].classList.add("hl-enemy-source");
    sel.hasThreatTiles = tiles.length > 0;
  }
  renderPanel();
}
function targetTiles() {
  const u = sel.unit, w = u.weapons[sel.weaponIdx];
  return E.living(st, "enemy").filter(e => { const d = E.dist(u, e); return d >= w.min && d <= w.max; }).map(e => ({ x: e.x, y: e.y }));
}
function healWeapons(u) { return u.weapons.map((w, i) => ({ w, i })).filter(x => x.w.heal || x.w.supply); }
function healTargetTiles() {
  const u = sel.unit, w = u.weapons[sel.weaponIdx];
  return E.living(st, "ally").filter(a => { const d = E.dist(u, a); return d >= w.min && d <= w.max; }).map(a => ({ x: a.x, y: a.y }));
}
function attackWeaponsVsAny(u) {
  return u.weapons.map((w, i) => ({ w, i })).filter(x => !x.w.heal && !x.w.supply && u.en >= (x.w.en || 0) && u.morale >= (x.w.morale || 0) && E.comboPartnerOk(st, u, x.w) &&
    E.living(st, "enemy").some(e => { const d = E.dist(u, e); return d >= x.w.min && d <= x.w.max; }));
}
/* 武器が今使えない理由（武器リストで選択不可表示に添える）。使える場合は null */
function weaponBlockReason(u, w) {
  if (w.combo && !E.comboPartnerOk(st, u, w)) {
    const partner = DATA.units.units[w.combo.partner];
    return (partner ? partner.name : "相方") + "が近くにいないと使えない";
  }
  if (u.en < (w.en || 0)) return "EN不足";
  if (u.morale < (w.morale || 0)) return "気力不足（要" + w.morale + "）";
  if (!E.living(st, "enemy").some(e => { const d = E.dist(u, e); return d >= w.min && d <= w.max; })) return "射程内に敵がいない";
  return null;
}
function renderPanel() {
  if (st.result) return renderResultPanel();
  if (!sel) {
    let html = "<h3>味方フェイズ (TURN " + st.turn + ")</h3><div class='stat'>味方ユニットをタップして選択。移動→武器→予測→攻撃の順に進みます。ほしコマンドはSPを消費します。敵をタップすると攻撃範囲が見られます。</div>";
    const fw = st.foresight ? Object.values(st.foresight) : [];
    if (fw.length) html += "<div class='stat' style='color:#fca5a5'>⚠ ティアの予見: " + fw.length + "人が次の敵フェイズで危険" + (fw.some(t => t.lethal) ? "（撃墜の恐れあり！）" : "") + "</div>";
    panel.show(html + "<div class='row'><button id='btn-suspend'>中断してタイトルへ</button></div>");
    $("btn-suspend").addEventListener("click", suspendToTitle);
    return;
  }
  const u = sel.unit;
  let html = panel.unitCard(u);
  if (sel.mode === "inspectEnemy") {
    const note = u.passive ? "この敵は行動しません。" : !sel.hasThreatTiles
      ? "今の配置・武器では攻撃できるマスがありません。"
      : "しま模様：今の配置で、次の敵フェイズにこの敵が移動して攻撃できるマス。実際の狙い先は味方の配置などで変わります。";
    panel.show(html + "<div class='stat enemy-range-info' role='status'>" + note +
      "</div><div class='row'><button id='btn-hide-enemy-range'>範囲を閉じる</button></div>");
    $("btn-hide-enemy-range").addEventListener("click", () => { sel = null; render(); });
    return;
  }
  if (sel.mode === "select") {
    html += "<div class='stat'>青いマスをタップで移動。その場に留まる場合は自分のマスをタップ。</div>";
    panel.show(html);
    addHoshiButtons(u, "select");
    panel.buttons([{ label: "待機する", onClick: () => endUnitAction() }]);
  } else if (sel.mode === "moved") {
    panel.show(html + "<div class='stat'>コマンドを選んでください。</div>");
    const items = [];
    if (attackWeaponsVsAny(u).length) items.push({ label: "攻撃", cls: "primary", onClick: () => { sel.mode = "weapon"; render(); } });
    const supWs = healWeapons(u);
    if (supWs.length && healTargetTilesFor(u).length) {
      const supLabel = supWs.every(x => x.w.supply) ? "補給" : (supWs.some(x => x.w.supply) ? "回復・修理・補給" : "回復・修理");
      items.push({ label: supLabel, onClick: () => { sel.mode = "healWeapon"; render(); } });
    }
    items.push({ label: "移動をキャンセル", onClick: cancelMove });
    items.push({ label: "待機する", onClick: () => endUnitAction() });
    panel.buttons(items);
    addHoshiButtons(u, "moved");
  } else if (sel.mode === "weapon") {
    panel.show(html + "<div class='stat'>武器を選んでください。</div>");
    const items = u.weapons.map((w, i) => ({ w, i })).filter(x => !x.w.heal && !x.w.supply).map(x => {
      const reason = weaponBlockReason(u, x.w);
      return {
        label: x.w.name + " (威力" + x.w.power + " 命中" + x.w.hit + " 射程" + x.w.min + "-" + x.w.max + (x.w.en ? " EN" + x.w.en : "") + ")" + (reason ? " ※" + reason : ""),
        disabled: !!reason,
        onClick: () => { sel.weaponIdx = x.i; sel.mode = "target"; render(); }
      };
    });
    items.push({ label: "もどる", onClick: () => { sel.mode = "moved"; render(); } });
    panel.buttons(items);
  } else if (sel.mode === "target") {
    panel.show(html + "<div class='stat'>赤いマスの敵をタップすると戦闘予測が出ます。</div>");
    panel.buttons([{ label: "もどる", onClick: () => { sel.mode = "weapon"; render(); } }]);
  } else if (sel.mode === "forecast") {
    const f = sel.forecast, d = sel.target;
    let tbl = "<h3>戦闘予測</h3><table><tr><th></th><th>" + u.name + "</th><th>" + d.name + "</th></tr>" +
      "<tr><td>武器</td><td>" + f.weapon.name + "</td><td>" + (f.counter ? f.counter.weapon.name : "―") + "</td></tr>" +
      "<tr><td>ダメージ</td><td>" + f.dmg + "</td><td>" + (f.counter ? f.counter.dmg : "―") + "</td></tr>" +
      "<tr><td>命中</td><td>" + f.hit + "%</td><td>" + (f.counter ? f.counter.hit + "%" : "―") + "</td></tr></table>" +
      "<div class='stat'>敵の対応: " + ({ counter: "反撃", defend: "防御（ダメージ半減）", evade: "回避（命中-30）" })[f.stance] + " ／ 撃墜で歯車コイン+" + Math.round(d.maxHp / 8) + "</div>";
    panel.show(tbl);
    panel.buttons([
      { label: "たたかう", cls: "primary", onClick: doPlayerAttack },
      { label: "もどる", onClick: () => { sel.mode = "target"; render(); } }
    ]);
  } else if (sel.mode === "healWeapon") {
    panel.show(html + "<div class='stat'>回復・修理・補給の方法を選んでください。</div>");
    panel.buttons(healWeapons(u).map(x => ({
      label: x.w.supply ? x.w.name + " (EN全回復 射程" + x.w.min + "-" + x.w.max + ")" : x.w.name + " (回復" + x.w.power + " 射程" + x.w.min + "-" + x.w.max + ")",
      onClick: () => { sel.weaponIdx = x.i; sel.mode = "healTarget"; render(); }
    })).concat([{ label: "もどる", onClick: () => { sel.mode = "moved"; render(); } }]));
  } else if (sel.mode === "healTarget") {
    const isSupply = !!(u.weapons[sel.weaponIdx] && u.weapons[sel.weaponIdx].supply);
    panel.show(html + "<div class='stat'>赤いマスの味方をタップで" + (isSupply ? "補給します（EN全回復）" : "回復・修理します") + "。</div>");
    panel.buttons([{ label: "もどる", onClick: () => { sel.mode = "healWeapon"; render(); } }]);
  } else if (sel.mode === "hoshiTarget") {
    panel.show(html + "<div class='stat'>対象の味方をタップしてください。</div>");
    panel.buttons([{ label: "やめる", onClick: () => { sel.mode = sel.prevMode; render(); } }]);
  }
}
/* 戦況を中断セーブしてタイトルへ戻る（run は継続状態のまま） */
function suspendToTitle() {
  if (!st || st.result) return;
  saveAll();
  sel = null;
  $("app").classList.add("hidden"); $("title-screen").classList.remove("hidden"); refreshTitle();
}
function healTargetTilesFor(u) {
  return healWeapons(u).flatMap(x => {
    const w = x.w;
    return E.living(st, "ally").filter(a => { const d = E.dist(u, a); return d >= w.min && d <= w.max; });
  });
}
function addHoshiButtons(u, mode) {
  const cmds = (run.hoshiLearned[u.pilotId] || []).map(id => ({ id, m: DATA.pilots.hoshiCommands[id] })).filter(x => x.m);
  if (!cmds.length) return;
  panel.buttons(cmds.map(x => ({
    label: "ほし: " + x.m.name + " (SP" + x.m.sp + ") " + x.m.desc,
    disabled: u.sp < x.m.sp,
    onClick: () => {
      if (x.id === "ouen" || x.id === "gekirei") { sel.hoshiCmd = x.id; sel.prevMode = mode; sel.mode = "hoshiTarget"; render(); }
      else { E.applyHoshi(st, u, x.id, u); render(); }
    }
  })));
}
function onTapCell(x, y) {
  if (busy || !st || st.result || st.phase !== "player") return;
  const tapped = E.unitAt(st, x, y);
  const inspecting = sel?.mode === "inspectEnemy";
  if (tapped?.side === "enemy" && (!sel || inspecting || sel.mode === "select")) {
    sel = inspecting && sel.unit === tapped ? null : { unit: tapped, mode: "inspectEnemy" };
    render();
    return;
  }
  if (!sel || inspecting) {
    if (inspecting) { sel = null; render(); }
    if (tapped && tapped.side === "ally" && !tapped.acted) {
      sel = { unit: tapped, mode: "select", preMove: { x: tapped.x, y: tapped.y } };
      render();
    } else if (tapped) {
      panel.show(panel.unitCard(tapped) + "<div class='stat'>" + (tapped.side === "npc" ? "守る対象" : "行動済み") + "</div>");
    }
    return;
  }
  const u = sel.unit;
  if (sel.mode === "select") {
    const tiles = E.computeMoveRange(st, u);
    if (tiles.some(t => t.x === x && t.y === y)) {
      u.x = x; u.y = y; sel.mode = "moved"; render();
    } else if (tapped && tapped.side === "ally" && tapped !== u && !tapped.acted) {
      sel = { unit: tapped, mode: "select", preMove: { x: tapped.x, y: tapped.y } }; render();
    }
    return;
  }
  if (sel.mode === "target") {
    if (tapped && tapped.side === "enemy" && targetTiles().some(t => t.x === x && t.y === y)) {
      sel.target = tapped; sel.forecast = E.forecast(st, u, tapped, sel.weaponIdx); sel.mode = "forecast"; render();
    }
    return;
  }
  if (sel.mode === "healTarget") {
    if (tapped && tapped.side === "ally" && healTargetTiles().some(t => t.x === x && t.y === y)) doHeal(tapped);
    return;
  }
  if (sel.mode === "hoshiTarget") {
    if (tapped && tapped.side === "ally") {
      E.applyHoshi(st, u, sel.hoshiCmd, tapped);
      sel.mode = sel.prevMode; render();
    }
    return;
  }
}
function cancelMove() {
  sel.unit.x = sel.preMove.x; sel.unit.y = sel.preMove.y;
  sel.mode = "select"; render();
}
function endUnitAction() {
  sel.unit.acted = true; sel = null; render(); checkEnd();
  saveAll(); /* 待機・ほし等の行動終了でも中断セーブを更新する */
  maybeAutoEnemyPhase();
}
/* 全味方が行動済みなら、少し間を置いて自動で敵フェイズへ */
let autoPhasePending = false;
async function maybeAutoEnemyPhase() {
  if (autoPhasePending || busy || !st || st.result || st.phase !== "player") return;
  const allies = st.units.filter(u => u.side === "ally" && u.hp > 0);
  if (!allies.length || !allies.every(u => u.acted)) return;
  autoPhasePending = true;
  await new Promise(r => setTimeout(r, 550));
  autoPhasePending = false;
  if (!busy && st && !st.result && st.phase === "player") await enemyTurn();
}
async function doPlayerAttack() {
  busy = true;
  const u = sel.unit, d = sel.target;
  const events = E.resolveCombat(st, u, d, sel.weaponIdx, Math.random);
  const useScene = isLandscape() && settings.anim;
  if (useScene) await BattleView.playScene(u, d, events, sel.forecast, sceneOpts(u, d));
  else await BattleView.playSimplified($("grid"), st, events);
  sel = null; u.acted = true; busy = false;
  render();
  await afterAction();
}
async function doHeal(target) {
  busy = true;
  const u = sel.unit;
  const w = u.weapons[sel.weaponIdx];
  const events = w.supply ? E.supplyAction(st, u, target, sel.weaponIdx, Math.random) : E.healAction(st, u, target, sel.weaponIdx, Math.random);
  await BattleView.playSimplified($("grid"), st, events);
  sel = null; u.acted = true; busy = false;
  render();
  await afterAction();
}
async function afterAction() {
  if (st.pendingDialog) { const d = st.pendingDialog; st.pendingDialog = null; await showDialog(d); }
  if (st.pendingChoice) await presentCoreChoice(); // 第24面: グランツ決着後のコア選択
  checkEnd(); render();
  saveAll(); /* 育成・コイン＋戦況を行動ごとに自動セーブ */
  await maybeAutoEnemyPhase();
}
/* 第24面: サビのコアへの選択肢オーバーレイ（ルート選択と同じ流儀）。
   台詞→選択→分岐台詞の順に見せ、選択は run.coreChoice に保存される */
async function presentCoreChoice() {
  const spec = st.stage.coreChoice;
  if (!spec || !st.pendingChoice) return;
  st.pendingChoice = null;
  if (spec.lines) await showDialog(spec.lines);
  const choice = await new Promise(resolve => {
    const ov = document.createElement("div");
    ov.className = "core-ov";
    ov.innerHTML = "<div class='core-card'>" +
      "<img class='core-img' src='" + assetUrl("events/core.jpg") + "' alt='サビのコア'>" +
      "<h2>サビのコアをどうする？</h2>" +
      "<p>止めるなら、制御を書き換える間コアに張り付く必要がある。壊すなら早いが、コアの防衛反応で守護機が集まってくる。</p>" +
      "<div class='core-btns'>" +
      "<button data-c='stop' class='core-btn stop'>止める（制御を書き換える）<small>コアに隣接して2ターン作業 ― 傷つけずに終わらせる</small></button>" +
      "<button data-c='destroy' class='core-btn destroy'>壊す（動力系を破壊する）<small>守護機の増援が来る ― 決着は早い</small></button>" +
      "</div></div>";
    ov.querySelectorAll("button[data-c]").forEach(b => b.addEventListener("click", () => { document.body.removeChild(ov); resolve(b.dataset.c); }));
    document.body.appendChild(ov);
  });
  E.applyCoreChoice(st, run, choice);
  if (st.pendingDialog) { const d = st.pendingDialog; st.pendingDialog = null; await showDialog(d); }
  E.saveRun(localStorage, run);
  render();
}
/* ティアの予見: 味方フェイズ開始時、撃墜の恐れがある味方がいればティアが台詞で警告する。
   危険（大ダメージ）止まりならマップ上の⚠バッジだけにし、台詞は致命的な時だけに絞る */
async function maybeForesightDialog() {
  if (!st || st.result) return;
  const fw = E.foreseeThreats(st);
  if (!fw) return;
  const names = Object.keys(fw).filter(k => fw[k].lethal)
    .map(k => { const u = st.units.find(u => String(u.uid) === k); return u ? u.name : null; })
    .filter(Boolean);
  if (!names.length) return;
  await showDialog([["tia", "待って…！ " + names.join("と") + "が危ない。このままだと、やられちゃう…！"]]);
}
function checkEnd() { /* 結果は renderResultPanel が st.result を見て表示する */ }
async function enemyTurn() {
  busy = true; sel = null;
  st.phase = "enemy"; render();
  const events = E.enemyPhase(st, Math.random);
  await BattleView.playSimplified($("grid"), st, events);
  if (st.pendingDialog) { const d = st.pendingDialog; st.pendingDialog = null; await showDialog(d); }
  if (st.pendingChoice) await presentCoreChoice();
  if (!st.result) {
    E.npcPhase(st, Math.random);
    E.startPlayerPhase(st);
    if (st.pendingDialog) { const d = st.pendingDialog; st.pendingDialog = null; render(); await showDialog(d); }
    if (!st.result && st.pendingChoice) await presentCoreChoice();
    if (!st.result) await maybeForesightDialog(); // ティアの予見: 致命的な危険がある時だけ台詞で警告
  }
  busy = false;
  render();
  saveAll(); /* ターン境界でも自動セーブ（戦況つき） */
  if (st.result) await handleResult();
}
function renderResultPanel() {
  if (st.result === "win") {
    E.applyStageClear(run, stageIdx, st.stage); // 第24面なら run.gameCleared が立ち EX が解放される
    E.saveRun(localStorage, run);
    panel.show("<h3>" + (st.stage.final ? "最終決戦クリア！" : st.stage.ex ? "EX面クリア！" : "面クリア！") + "</h3><div class='stat'>" + st.turn + "ターンでクリア" +
      (st.medal ? " ／ ほし勲章 獲得！" : "（ほし勲章は" + st.stage.medalTurns + "ターン以内）") +
      "<br>歯車コイン: " + run.funds + (st.stage.final ? "<br>★ 本編クリア！ タイトルで隠しEX面（後日談・全3面）が解放されました" : "") + "</div>");
    const items = [];
    if (E.nextStageIndex(DATA, run, stageIdx) >= 0 || st.stage.nextByRoute) items.push({
      label: "次の面へ", cls: "primary", onClick: async () => {
        if (st.stage.after) await showDialog(E.stageAfterLines(st.stage, run)); // 面間の物語
        await showStageArt(st.stage.artAfter, st.stage); // クリア後の一枚絵（あれば）
        if (st.stage.nextByRoute && !run.route) { await showEventArt("events/war_council.jpg", "作戦会議 ― 行く先を決める"); await chooseRoute(); } // 第8面クリア後: ルート選択
        const next = E.nextStageIndex(DATA, run, stageIdx);
        if (next >= 0) openIntermission(next);                        // 整備・改造・買い物
        else $("btn-title").click();
      }
    });
    if (st.stage.final) { // 最終面クリア後は EX 面へ直行できる導線も出す
      const exIdx = DATA.stages.stages.findIndex(s => s.ex);
      if (exIdx >= 0) items.push({ label: "EX面「祭りのあとで」へ", cls: "primary", onClick: () => startStage(exIdx) });
    }
    items.push({ label: "タイトルへ", onClick: () => $("btn-title").click() });
    panel.buttons(items);
    let clearP = null;
    if (!st._clearShown) { st._clearShown = true; BgmSys.fanfare(); if (st.stage.clear) clearP = showDialog(st.stage.clear); }
    // 最終面・EX面は「次の面へ」が無いので、エンディング／後日談の会話をここで見せる（決着台詞の後）
    if (!st._afterShown && E.nextStageIndex(DATA, run, stageIdx) < 0 && !st.stage.nextByRoute && st.stage.after) {
      st._afterShown = true;
      const lines = E.stageAfterLines(st.stage, run);
      const p = clearP ? clearP.then(() => showDialog(lines)) : showDialog(lines);
      p.then(async () => { // エンディング／後日談の締めに一枚絵（最終面はコア選択で出し分け）
        const endArt = st.stage.artEnding ? st.stage.artEnding[run.coreChoice === "destroy" ? "destroy" : "stop"] : null;
        await showStageArt(endArt || st.stage.artAfter, st.stage);
      });
    }
  } else {
    E.saveRun(localStorage, run);
    panel.show("<h3>敗北…</h3><div class='stat'>" + (st.loseReason || "") + "<br>獲得した経験値と歯車コインは引き継がれます。育成して再挑戦できます。</div>");
    panel.buttons([
      { label: "リトライ（育成引継ぎ）", cls: "primary", onClick: () => startStage(stageIdx) },
      { label: "タイトルへ", onClick: () => $("btn-title").click() }
    ]);
  }
}
async function handleResult() {
  localStorage.removeItem(BKEY); // 勝敗が確定したら中断セーブは破棄する
  if (run) E.saveRun(localStorage, run);
  render();
}

/* ===== ルート選択（第8面クリア後） ===== */
function chooseRoute() {
  return new Promise(resolve => {
    const ov = $("route-overlay");
    ov.classList.remove("hidden");
    const done = (r) => {
      run.route = r;
      E.saveRun(localStorage, run);
      ov.classList.add("hidden");
      resolve(r);
    };
    $("btn-route-a").onclick = () => done("A");
    $("btn-route-b").onclick = () => done("B");
  });
}

/* ===== インターミッション画面 ===== */
const MOD_LABEL = { hp: "HP", armor: "装甲", en: "EN", hit: "命中", power: "武器威力" };
let imNext = 0, imPilot = null;
function imPilots() {
  const seen = [];
  const idxs = new Set([...E.stagePath(DATA, run).filter(i => i <= imNext), ...(run.clearedStages || []), imNext]);
  for (const i of idxs) {
    const s = DATA.stages.stages[i];
    if (!s) continue;
    for (const a of s.allies) if (!seen.includes(a.pilot)) seen.push(a.pilot);
  }
  return Object.keys(DATA.pilots.pilots).filter(pid => seen.includes(pid));
}
function openIntermission(nextIdx) {
  imNext = nextIdx;
  const list = imPilots();
  if (!imPilot || !list.includes(imPilot)) imPilot = list[0];
  renderIntermission();
  $("intermission").classList.remove("hidden");
}
function closeIntermission() { $("intermission").classList.add("hidden"); }
function stageMarks(lv) { return "■".repeat(lv) + "□".repeat(E.MOD_MAX - lv); }
function renderIntermission() {
  const pid = imPilot, p = DATA.pilots.pilots[pid], u = DATA.units.units[p.unit], g = run.pilots[pid];
  const b = E.calcBonuses(DATA, run, p.unit);
  const mods = run.mods[p.unit] || {};
  const stock = run.partStock || {};
  const face = window.FACE_MAP[pid];
  let h = "<div class='im-inner'>";
  h += "<div class='im-head'><h2>インターミッション</h2><div class='im-funds'>歯車コイン: " + run.funds + "</div></div>";
  h += "<div class='im-topbtns'><button data-act='go' class='primary'>出撃（第" + DATA.stages.stages[imNext].id + "面「" + DATA.stages.stages[imNext].title + "」へ）</button><button data-act='title'>タイトルへ</button></div>";
  // 手動セーブスロット（3つ）。自動セーブとは別に、好きな時点を残せる
  h += "<div class='im-sec'><h3>セーブスロット（手動・3つ）</h3><table>";
  for (let slot = 1; slot <= E.SAVE_SLOTS; slot++) {
    const info = E.saveSlotInfo(localStorage, slot);
    const label = info ? (info.gameCleared ? "本編クリア済み" : info.clearedCount + "面クリア") + "／コイン " + info.funds + (info.savedAt ? "／" + fmtDate(info.savedAt) : "") : "（空）";
    h += "<tr><td>スロット" + slot + "</td><td>" + label + "</td><td><button data-act='slotsave' data-slot='" + slot + "'>ここにセーブ</button></td><td>" + (info ? "<button data-act='slotload' data-slot='" + slot + "'>ロード</button>" : "") + "</td></tr>";
  }
  h += "</table><div class='stat' style='color:#94a3b8'>セーブは自動でも行われます（改造・購入・習得のたび）。スロットは残しておきたい時点を手動で保存する用です。ロードすると今の進行はスロットの内容に置き換わります。</div></div>";
  // ユニット選択タブ
  h += "<div class='im-tabs'>";
  for (const tp of imPilots()) {
    const tPilot = DATA.pilots.pilots[tp];
    const tFace = window.FACE_MAP[tp];
    h += "<button class='im-tab" + (tp === pid ? " active" : "") + "' data-act='tab' data-pilot='" + tp + "'>" +
      (tFace ? "<img src='" + assetUrl(tFace) + "' alt=''>" : "") + tPilot.name + "／" + DATA.units.units[tPilot.unit].name + "</button>";
  }
  h += "</div>";
  // 選択中ユニット概要
  h += "<div class='im-unit'>" + (face ? "<img class='im-face' src='" + assetUrl(face) + "' alt=''>" : "") +
    "<div><h3>" + p.name + "／" + u.name + " Lv" + g.level + "（EXP " + g.exp + "/100）</h3>" +
    "<div class='stat'>HP " + (u.hp + g.hp + b.hp) + " ／ EN " + (u.en + b.en) + " ／ 装甲 " + (u.armor + b.armor) +
    " ／ 命中 " + (p.aim + g.aim + b.hit) + " ／ 移動 " + (u.move + b.move) + " ／ 撃墜数 " + g.kills + "</div></div></div>";
  // 改造
  h += "<div class='im-sec'><h3>改造（最大" + E.MOD_MAX + "段階）</h3><table>";
  for (const t of E.MOD_TRACKS) {
    const lv = mods[t] || 0, maxed = lv >= E.MOD_MAX, cost = maxed ? null : E.modCost(t, lv);
    h += "<tr><td>" + MOD_LABEL[t] + "（+" + E.MOD_PER[t] + "/段階）</td><td class='im-marks'>" + stageMarks(lv) + "</td><td>" +
      (maxed ? "MAX" : cost + "コイン") + "</td><td>" +
      (maxed ? "" : "<button data-act='mod' data-track='" + t + "'" + (run.funds < cost ? " disabled" : "") + ">改造</button>") + "</td></tr>";
  }
  h += "</table></div>";
  // 強化パーツ: 装備枠
  h += "<div class='im-sec'><h3>強化パーツ（2枠）</h3><table>";
  for (let s = 0; s < 2; s++) {
    const cur = (run.parts[p.unit] || [])[s];
    const m = cur ? DATA.parts.parts[cur] : null;
    h += "<tr><td>枠" + (s + 1) + "</td><td>" + (m ? m.name + "（" + m.desc + "）" : "（空）") + "</td><td>" +
      (cur ? "<button data-act='unequip' data-slot='" + s + "'>外す</button>" : "") + "</td></tr>";
  }
  h += "</table>";
  // 在庫から装備
  const stocked = Object.keys(DATA.parts.parts).filter(id => (stock[id] || 0) > 0);
  if (stocked.length) {
    h += "<div class='stat'>在庫から装備:</div><table>";
    for (const id of stocked) {
      const m = DATA.parts.parts[id];
      h += "<tr><td>" + m.name + "（" + m.desc + "）×" + stock[id] + "</td><td><button data-act='equip' data-slot='0' data-part='" + id + "'>枠1に装備</button></td><td><button data-act='equip' data-slot='1' data-part='" + id + "'>枠2に装備</button></td></tr>";
    }
    h += "</table>";
  }
  h += "</div>";
  // ショップ
  h += "<div class='im-sec'><h3>パーツショップ</h3><table>";
  for (const id of Object.keys(DATA.parts.parts)) {
    const m = DATA.parts.parts[id];
    h += "<tr><td>" + m.name + "</td><td>" + m.desc + "</td><td>" + m.cost + "コイン</td><td>在庫 " + (stock[id] || 0) + "</td><td><button data-act='buy' data-part='" + id + "'" + (run.funds < m.cost ? " disabled" : "") + ">購入</button></td></tr>";
  }
  h += "</table></div>";
  // ほし習得
  const learned = run.hoshiLearned[pid] || [];
  h += "<div class='im-sec'><h3>ほしコマンド習得（" + p.name + "）</h3><table>";
  for (const cid of Object.keys(DATA.pilots.hoshiCommands)) {
    const m = DATA.pilots.hoshiCommands[cid];
    if (learned.includes(cid)) h += "<tr><td>" + m.name + "</td><td>SP" + m.sp + "</td><td>" + m.desc + "</td><td>習得済み</td></tr>";
    else h += "<tr><td>" + m.name + "</td><td>SP" + m.sp + "</td><td>" + m.desc + "</td><td>" + E.HOSHI_COST + "コイン</td><td><button data-act='learn' data-cmd='" + cid + "'" + (run.funds < E.HOSHI_COST ? " disabled" : "") + ">習得</button></td></tr>";
  }
  h += "</table></div>";
  h += "<div class='im-topbtns'><button data-act='go' class='primary'>出撃（第" + DATA.stages.stages[imNext].id + "面へ）</button><button data-act='title'>タイトルへ</button></div>";
  h += "</div>";
  const el = $("intermission");
  el.innerHTML = h;
  el.querySelectorAll("button[data-act]").forEach(btn => btn.addEventListener("click", () => imAction(btn.dataset)));
}
function imAction(d) {
  const uid = DATA.pilots.pilots[imPilot].unit;
  if (d.act === "go") { closeIntermission(); startStage(imNext); return; }
  if (d.act === "title") { closeIntermission(); $("btn-title").click(); return; }
  if (d.act === "slotload") {
    const loaded = E.loadRunFromSlot(localStorage, DATA, Number(d.slot));
    if (!loaded) { renderIntermission(); return; }
    run = loaded;
    E.saveRun(localStorage, run); // 「つづきから」と足並みを揃える
    localStorage.removeItem(BKEY); // 別 run の戦況スナップショットは破棄する
    const path = E.stagePath(DATA, run);
    let idx = path.find(i => !(run.clearedStages || []).includes(i));
    if (idx === undefined) { // 全面クリア済みなら EX（後日談）、なければ最終面
      const exIdx = DATA.stages.stages.findIndex(s => s.ex);
      idx = (run.gameCleared && exIdx >= 0) ? exIdx : path[path.length - 1];
    }
    imPilot = null;
    openIntermission(idx);
    return;
  }
  if (d.act === "slotsave") E.saveRunToSlot(localStorage, run, Number(d.slot));
  if (d.act === "tab") imPilot = d.pilot;
  else if (d.act === "mod") E.buyMod(run, uid, d.track);
  else if (d.act === "buy") E.buyPart(run, DATA, d.part);
  else if (d.act === "equip") E.equipPart(run, uid, Number(d.slot), d.part);
  else if (d.act === "unequip") E.unequipPart(run, uid, Number(d.slot));
  else if (d.act === "learn") E.learnHoshi(run, imPilot, d.cmd, DATA);
  E.saveRun(localStorage, run);
  renderIntermission();
}
boot();
