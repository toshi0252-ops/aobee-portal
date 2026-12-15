(() => {
  'use strict';
  // 磨き込み第3弾・釣り編（2026-12-16、監査 Top3 対応）
  // 本体HTML（7.2MB）は無改造で、fishing-first-catch.js と同じ流儀
  // （ラッパー側スクリプト → iframe 内へ小さなスクリプトを注入）で実装する。
  //
  // 1) 4匹目以降の ReferenceError: streak is not defined を解消する。
  //    v2.1 のミッション処理が v2.0 の IIFE 内 `let streak` を参照するため、
  //    ミッションが「3連続で釣り上げよう」に進んだ成功のたびに例外が出て、
  //    図鑑登録（s05層）・HUNTボーナス（FUN層）・ボタン状態（polish層）が止まっていた。
  //    ここでは end を一番外側で包み、連続数を数えて window.streak に
  //    旧処理より先に公開する（v2.0 内の streak と同じ規則：成功で+1、失敗で0）。
  //    あわせて二重ミッション表示は v2.1 のタスク表示を正として、
  //    resetAim のたびに v2.0 の目標表示が上書きするのを防ぐ
  //    （resetAim 前後でチップ表示を保存・復元する）。
  // 2) クラシック操作で「立ち位置」が着水点に効くようにする。
  //    従来の着水点は ex = 48 + charge×0.40 のみで横位置が無関係だった。
  //    doCast を包み、見えているあおびー（v4.4 ハンドラが動かすスプライト）の
  //    中心位置％を読み、ex をその分だけずらしてから旧処理を呼ぶ
  //    （charge を一時的に換算し直す。HUNT モードはタップ照準が正なので素通し）。
  //    長押し移動も復活させる：ボタンを押し続けると v4.4 と同じ流儀で
  //    スプライトが進み続ける（タップ=32px は v4.4 の従来動作のまま）。
  // 3) 難易度カーブ：釣り場ボタンに ★ 表示を足し、出現抽選を後付けで調整する。
  //    難易度1.2以上の魚は、総釣果（図鑑の累計匹数と今回の釣果数の大きい方）が
  //    5匹未満の間は出現しない。解禁後も出現した大物は半分だけ残し、
  //    半分は重み付き抽選（小物×3／中堅×2／大物×1）で引き直す。
  //    spawn 本体は包まず、出現後の魚を差し替える方式（FUN層の特性付け後に
  //    差し替えた魚の特性は 'steady' に落とす）。
  if (window.__fishingTop3Fix) return;
  window.__fishingTop3Fix = '1';

  // ↓↓↓ この関数は iframe 内（ゲーム側の realm）で実行される自己完結コード。
  // ゲーム側のグローバル（end / resetAim / doCast / spawn / fish / catches /
  // catchSrc / catchCount / charge / state 等）だけを参照し、外側の変数は使わないこと。
  function top3Patch() {
    if (window.__fishingTop3) return;
    window.__fishingTop3 = '1';

    /* ---------- 1) streak 例外の解消＋ミッション表示の一本化 ---------- */
    var myStreak = 0;
    window.streak = 0;
    var prevEnd = end;
    end = function (ok, why) {
      myStreak = ok ? myStreak + 1 : 0;
      window.streak = myStreak;
      return prevEnd(ok, why);
    };

    // 表示の正は v2.1 のタスク表示。v2.0 の refreshMission は resetAim
    // ラッパー内からも呼ばれ、チップを v2.0 形式で上書きしてしまうので、
    // resetAim の前後でチップ（文言と背景）を保存・復元する。
    var chip = document.querySelector('.missionChip');
    if (chip) {
      var prevResetAim = resetAim;
      resetAim = function () {
        var text = chip.textContent;
        var bg = chip.style.background;
        var r = prevResetAim.apply(null, arguments);
        chip.textContent = text;
        chip.style.background = bg;
        return r;
      };
    }

    /* ---------- 2) クラシック：立ち位置を着水点へ＋長押し移動 ---------- */
    function isHunt() {
      try { return (localStorage.getItem('aobeeControlMode') || 'classic') === 'hunt'; }
      catch (e) { return false; }
    }
    // 見えているあおびーの中心位置（ゲーム幅に対する％、v4.4 と同じ換算・同じ範囲）
    function playerPct() {
      var vis = document.getElementById('aobeeGameSprite');
      var gameEl = document.getElementById('game');
      if (!vis || !gameEl) return 19;
      var gr = gameEl.getBoundingClientRect();
      var vr = vis.getBoundingClientRect();
      if (!gr.width) return 19;
      var pct = ((vr.left - gr.left + vr.width / 2) / gr.width) * 100;
      return Math.max(8, Math.min(40, pct));
    }
    var prevDoCast = doCast;
    doCast = function () {
      if (isHunt()) return prevDoCast();
      var origCharge = charge;
      // 基準 ex = 48 + charge×0.40（本体）。立ち位置 19% を中立として
      // 1% あたり 0.9pt ずらす：全左（8%）で -9.9pt、全右（40%）で +18.9pt。
      var want = 48 + origCharge * 0.40 + (playerPct() - 19) * 0.9;
      want = Math.max(46, Math.min(91, want));
      charge = (want - 48) / 0.40;
      try { return prevDoCast(); }
      finally { charge = origCharge; }
    };

    // 長押し移動：v4.4 のタップ移動（32px）と同じ流儀でスプライトを進め続ける。
    // ボタンの複製はしない（FUN層のいなし用 capture ハンドラを壊さないため）。
    function shiftSprite(dir) {
      var vis = document.getElementById('aobeeGameSprite');
      var gameEl = document.getElementById('game');
      if (!vis || !gameEl) return;
      var gr = gameEl.getBoundingClientRect();
      var vr = vis.getBoundingClientRect();
      var w = gameEl.clientWidth || gr.width;
      if (!w) return;
      var now = vr.left - gr.left;
      var max = w - vr.width - 8;
      var next = Math.max(8, Math.min(max, now + dir * Math.max(2, w * 0.01)));
      vis.style.setProperty('left', next + 'px', 'important');
      var legacy = document.getElementById('aobee');
      if (legacy) legacy.style.setProperty('left', Math.max(8, Math.min(40, ((next + vr.width / 2) / w) * 100)) + '%', 'important');
    }
    function bindHoldMove(id, dir) {
      var btn = document.getElementById(id);
      if (!btn || btn.dataset.top3Hold) return;
      btn.dataset.top3Hold = '1';
      var timer = null;
      var active = null;
      function stop() {
        if (timer) { clearInterval(timer); timer = null; }
        active = null;
      }
      btn.addEventListener('pointerdown', function (e) {
        if (active !== null || isHunt()) return;
        if (state !== 'aim') return;
        active = e.pointerId;
        // 最初の1歩は v4.4 のタップ移動が担う。ここでは押し続け分だけ進める。
        timer = setInterval(function () { if (state === 'aim') shiftSprite(dir); }, 70);
      });
      btn.addEventListener('pointerup', function (e) { if (e.pointerId === active) stop(); });
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('lostpointercapture', stop);
      window.addEventListener('blur', stop);
      document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
    }
    bindHoldMove('left', -1);
    bindHoldMove('right', 1);

    /* ---------- 3) 難易度表示＋出現の重み付け ---------- */
    // 釣り場の出現リストは s05（ステージ層）の定義と同一の静的データ。
    var STAGE_FISH = {
      port: ['アジ', 'サバ', 'イワシ', 'マダイ', 'チヌ', 'グレ', 'ハマチ', 'スズキ', 'アオリイカ', 'カワハギ', 'ベラ', 'カサゴ', 'メバル', 'アイゴ', 'アイナメ', 'ヒラメ', 'マゴチ', 'ヤリイカ', 'スルメイカ', 'ケンサキイカ', 'タコ', '真ダコ'],
      night: ['アジ', 'サバ', 'マダイ', 'チヌ', 'グレ', 'スズキ', 'アオリイカ', 'メバル', 'アイナメ', 'タチウオ', '金目鯛', 'クエ', 'ヤリイカ', 'スルメイカ', 'ケンサキイカ', 'タコ', '真ダコ'],
      awaji: ['アジ', 'サバ', 'イワシ', 'マダイ', 'チヌ', 'グレ', 'ハマチ', 'スズキ', 'ブリ', 'アオリイカ', 'カワハギ', 'ベラ', 'カサゴ', 'アイゴ', 'タチウオ', 'ヒラメ', 'マゴチ', 'シイラ', '金目鯛', 'クエ', 'ヤリイカ', 'スルメイカ', 'ケンサキイカ', 'タコ', '真ダコ']
    };
    // 実測の平均難易度：港 0.98（最大1.24）／夜の堤防 1.12（最大1.85）／淡路 1.10（最大1.85・大物の種類最多）
    var STAGE_STARS = { port: '★☆☆', night: '★★☆', awaji: '★★★' };
    var HARD_DIFF = 1.2;
    var GATE_CATCHES = 5;

    var starStyle = document.createElement('style');
    starStyle.textContent = '.stageBtn .top3Stars{display:block;font-size:11px;line-height:1.2;color:#ffe45b;letter-spacing:2px;text-shadow:1px 1px #063a70}';
    document.head.appendChild(starStyle);
    document.querySelectorAll('.stageBtn').forEach(function (b) {
      if (b.dataset.top3Stars) return;
      var s = STAGE_STARS[b.dataset.stage];
      if (!s) return;
      b.dataset.top3Stars = '1';
      var span = document.createElement('span');
      span.className = 'top3Stars';
      span.textContent = s;
      b.appendChild(span);
    });

    function currentStageId() {
      var b = document.querySelector('.stageBtn.active');
      return (b && b.dataset.stage) || 'port';
    }
    function totalCatches() {
      var n = catchCount || 0;
      try {
        var dex = JSON.parse(localStorage.getItem('aobee_fishing_dex_v1') || '{}');
        var sum = 0;
        for (var k in dex) sum += (dex[k] && dex[k].count) || 0;
        if (sum > n) n = sum;
      } catch (e) { /* 図鑑が読めない時は今回の釣果数で判定 */ }
      return n;
    }
    function byName(name) {
      for (var i = 0; i < catches.length; i++) if (catches[i].name === name) return catches[i];
      return null;
    }
    function weightOf(c) { return c.diff < 0.9 ? 3 : c.diff < HARD_DIFF ? 2 : 1; }
    function weightedPick(pool) {
      var total = 0, i;
      for (i = 0; i < pool.length; i++) total += weightOf(pool[i]);
      var r = Math.random() * total;
      for (i = 0; i < pool.length; i++) { r -= weightOf(pool[i]); if (r < 0) return pool[i]; }
      return pool[pool.length - 1];
    }

    var prevSpawn = spawn;
    spawn = function () {
      var r = prevSpawn.apply(null, arguments);
      try {
        var names = STAGE_FISH[currentStageId()] || [];
        var allowed = [];
        for (var i = 0; i < names.length; i++) { var c0 = byName(names[i]); if (c0) allowed.push(c0); }
        if (allowed.length) {
          var gated = totalCatches() < GATE_CATCHES;
          var easyPool = allowed.filter(function (a) { return a.diff < HARD_DIFF; });
          for (var j = 0; j < fish.length; j++) {
            var f = fish[j];
            var c = f && f.c;
            if (!c || c.name === '宝箱' || c.name === '長靴') continue;
            if (c.diff < HARD_DIFF) continue;
            if (!gated && Math.random() >= 0.5) continue; // 解禁後は半分そのまま残す
            var pool = gated ? easyPool : allowed;
            if (!pool.length) continue;
            var nc = weightedPick(pool);
            if (!nc || nc === c) continue;
            f.c = nc;
            if ('funTrait' in f) f.funTrait = 'steady';
            if ('funBoss' in f) f.funBoss = false;
            if (f.el) {
              f.el.dataset.catch = nc.name;
              if (f.el.classList) f.el.classList.remove('funBoss');
              var img = f.el.querySelector ? f.el.querySelector('img') : null;
              if (img && typeof catchSrc === 'function') {
                var src = catchSrc(nc, 'swim');
                if (src) img.src = src;
                img.alt = nc.name;
              }
            }
          }
        }
      } catch (e) { /* 調整に失敗したら出現は元のまま */ }
      return r;
    };
  }
  // ↑↑↑ ここまで iframe 内実行コード

  function install(win) {
    let doc;
    try { doc = win.document; } catch (e) { return; }
    if (!doc || !doc.documentElement) return;
    if (doc.documentElement.dataset.fishingTop3Fix === '1') return;

    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (tries > 600) { clearInterval(timer); return; } // 約30秒で諦める（無介入＝従来動作）
      let ready = false;
      try {
        // 本体側の全レイヤー（FUN層・polish層まで）が読み終わってから包む。
        // AOBEE_BUILD は FUN層の最終行、fishing-menu クラスは polish層が付ける。
        ready = typeof win.updateFish === 'function'
          && typeof win.end === 'function'
          && typeof win.spawn === 'function'
          && typeof win.doCast === 'function'
          && win.AOBEE_BUILD === 'v6.8-dual-controls-guide'
          && !!doc.querySelector('#menuScreen.fishing-menu');
      } catch (e) { clearInterval(timer); return; }
      if (!ready) return;
      clearInterval(timer);
      doc.documentElement.dataset.fishingTop3Fix = '1';
      try {
        const sc = doc.createElement('script');
        sc.textContent = '(' + top3Patch.toString() + ')();';
        doc.documentElement.appendChild(sc);
        sc.remove();
      } catch (e) { /* 無介入 */ }
    }, 50);
  }

  function bind() {
    const frame = document.getElementById('gameFrame');
    if (!frame) return;
    const attach = () => { try { install(frame.contentWindow); } catch (e) { /* 無介入 */ } };
    frame.addEventListener('load', attach);
    attach();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
