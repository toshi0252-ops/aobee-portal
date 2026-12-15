(() => {
  const screen = document.querySelector('#gameScreen');
  const board = document.querySelector('#board');
  let frame;
  function fit() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!screen.classList.contains('on')) return;
      const css = getComputedStyle(screen);
      let used = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
      const children = [...screen.children].filter(el => getComputedStyle(el).display !== 'none');
      for (const child of children) {
        if (child === board) continue;
        const style = getComputedStyle(child);
        used += child.getBoundingClientRect().height + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
      }
      used += Math.max(0, children.length - 1) * parseFloat(css.rowGap) + 4;
      const size = Math.floor(Math.min(520, screen.clientWidth - 20, screen.clientHeight - used));
      board.style.setProperty('--fit-board', Math.max(100, size) + 'px');
    });
  }
  const observer = new ResizeObserver(fit);
  for (const child of screen.children) if (child !== board) observer.observe(child);
  observer.observe(screen);
  new MutationObserver(fit).observe(screen, {attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('resize',fit);
  document.querySelector('#msg').setAttribute('role','status');
  document.querySelector('#msg').setAttribute('aria-live','polite');
  fit();
})();

// Optional expert route: reuse the existing board, input, hints, and save format.
(() => {
  const classicCount = LEVELS.length;
  const workshop = [
    {name:'押し戻しの間', rows:['#######','## . .#','#     #','#$# . #','#.$$$ #','#@  # #','#######']},
    {name:'回り道の工房', rows:['#######','#@   .#','# #$# #','##  $$#','#.  $.#','##  . #','#######']},
    {name:'星の横一列', rows:['#######','#... .#','# $  ##','## $  #','# $$  #','#@  ###','#######']},
    {name:'すれちがい歯車', rows:['#######','#  # .#','#  #$@#','#   $.#','#  $$ #','#. # .#','#######']},
    {name:'最後の歯車', rows:['#######','# $ .@#','# .$  #','##  $##','###$. #','#.    #','#######']},
  ];
  const rounds = workshop.map(({rows}) => rows);
  const pars = rounds.map(solveLevel);
  if (pars.some(p => p >= 99)) return; // Never advertise an unsolvable challenge.
  DIFF.push('あおびーの挑戦状');
  LEVELS.push(rounds);
  optimalPushes.push(pars);
  progress.unlocked[classicCount] ??= 1;

  const title = document.querySelector('#stageHeading');
  const recap = document.querySelector('#stageProgress');
  const grid = document.querySelector('#stageGrid');
  const stageBack = document.querySelector('#stageBack');
  const gate = document.createElement('button');
  gate.type = 'button';
  gate.id = 'aobeeWorkshop';
  gate.className = 'secondary';
  gate.textContent = '★ あおびーの挑戦状 · 全5面';
  gate.onclick = () => openStages(classicCount);
  grid.before(gate);

  const previousRender = renderStages, previousWin = win, previousStart = startStage;
  const previousBack = stageBack.onclick;
  const previousDeadlock = isDeadlocked;
  allComplete = () => LEVELS.slice(0, classicCount).every((group,d) =>
    group.every((_,i) => progress.records[recordKey(d,i)]));
  stageBack.onclick = () => diff === classicCount ? openStages(classicCount - 1) : previousBack();
  isDeadlocked = key => {
    if (diff !== classicCount) return previousDeadlock(key);
    if (goals.has(key)) return false;
    const [x,y] = key.split(',').map(Number);
    const wall = (x,y) => map[y]?.[x] === undefined || isBlockedTile(map[y][x]);
    // An adjacent movable gear is not a wall.
    return (wall(x-1,y) || wall(x+1,y)) && (wall(x,y-1) || wall(x,y+1));
  };
  renderStages = () => {
    gate.hidden = diff !== classicCount - 1;
    stageBack.textContent = diff === classicCount ? '← 超むず' : '← タイトル';
    stageBack.setAttribute('aria-label',diff === classicCount ? '超むずのステージ選択へ戻る' : 'タイトルへ戻る');
    if (diff !== classicCount) return previousRender();
    const records = workshop.map((_,i) => progress.records[recordKey(diff,i)]);
    const unlocked = progress.unlocked[diff] ?? 1;
    title.textContent = DIFF[diff];
    recap.textContent = 'クリア '+records.filter(Boolean).length+' / '+workshop.length+
      '　　獲得★ '+records.reduce((n,r)=>n+(r?.stars??0),0)+' / '+workshop.length*3;
    grid.replaceChildren();
    workshop.forEach(({name},i) => {
      const rec = records[i], locked = i >= unlocked, card = document.createElement('button');
      card.type = 'button';
      card.className = 'stageBtn'+(locked?' locked':'')+(rec?' cleared':'');
      card.disabled = locked;
      card.innerHTML = '<b>'+ (i+1) +'. '+name+'</b><span class="stars">'+
        (rec?starText(rec.stars):locked?'🔒':'☆☆☆')+'</span>'+
        (rec?'<small>BEST '+rec.pushes+' PUSH / '+rec.moves+' 手</small>':'');
      card.onclick = () => startStage(i);
      grid.appendChild(card);
    });
  };
  startStage = i => {
    if (diff === classicCount && (!workshop[i] || i >= (progress.unlocked[diff] ?? 1))) return;
    previousStart(i);
    if (diff === classicCount) {
      [...sel.options].forEach((option,n) => {
        option.textContent = (n+1)+'. '+workshop[n].name;
        option.disabled = n >= (progress.unlocked[diff] ?? 1);
      });
      msg.textContent = '先に置いた歯車が道をふさぐかも。押す順番がカギだよ！';
    }
  };
  win = () => {
    if (diff !== classicCount) return previousWin();
    if (!progressDirty) progress = loadProgress();
    cleared = true;
    msg.textContent = 'クリア！';
    sfx.clear();
    const par = pars[L], stars = starsFor(pushes,par), last = L === workshop.length-1;
    const k = recordKey(diff,L), old = progress.records[k];
    if (!old || pushes < old.pushes || (pushes === old.pushes && moves < old.moves))
      progress.records[k] = {moves,pushes,stars};
    progress.unlocked[diff] = Math.max(progress.unlocked[diff] ?? 1, Math.min(workshop.length,L+2));
    saveProgress();
    document.querySelector('#clearTitle').textContent = last ? '挑戦状クリア！' : workshop[L].name+' クリア！';
    document.querySelector('#clearRating').innerHTML = '<span class="ratingLabel">CLEAR RATING</span>'+starText(stars);
    document.querySelector('#clearText').innerHTML = '<b>'+pushes+' PUSH / 最少 '+par+
      '</b><br>移動 '+moves+' 手'+(last?'<br>やったね！ ぼくの挑戦状、全5面クリアだよ！':'')+
      (progressDirty?'<br><strong>記録を保存できません。この画面内でのみクリアを表示しています。</strong>':'');
    document.querySelector('#nextStage').style.display = last?'none':'block';
    clearTimer = setTimeout(()=>{
      document.querySelector('#clearModal').classList.add('show');
      launchCelebration(); clearTimer = null;
    },180);
  };
})();

// ===== 2026-12-15 初見向け磨き: かんたん入口の是正 =====
// 監査 (first3-polish/puzzle-AUDIT.md) の #1 / #3 / #4 への対応。
// 本編HTMLは巨大なため、既存の polish レイヤーで実行時に当てる。
(() => {
  const EASY = 0, FIRST = 0, SEVENTH = 6;
  const MIGRATION_KEY = 'oshite-aobee-polish-migration-v1';

  // --- #1a かんたん 1面(5 PUSH/15手・9x9で最難) と 7面(2 PUSH/3手・直線) を入れ替え ---
  // 最少PUSH表も一緒に付け替えないと、★評価と「最少○PUSH」表示が面とずれる。
  if (LEVELS[EASY] && LEVELS[EASY][FIRST] && LEVELS[EASY][SEVENTH]) {
    const t = LEVELS[EASY][FIRST];
    LEVELS[EASY][FIRST] = LEVELS[EASY][SEVENTH];
    LEVELS[EASY][SEVENTH] = t;
    if (optimalPushes[EASY]) {
      const p = optimalPushes[EASY][FIRST];
      optimalPushes[EASY][FIRST] = optimalPushes[EASY][SEVENTH];
      optimalPushes[EASY][SEVENTH] = p;
    }
  }

  // --- #1b 保存記録の移行 (1回だけ) ---
  // records は "難易度-面番号" キーで面番号に紐づくため、入れ替えた2面分の
  // ★/ベストを付け替えて「記録は面の中身に追随」させる。
  // unlocked は「解放済み面数」なので値そのものは変えない。
  try {
    if (!localStorage.getItem(MIGRATION_KEY)) {
      const p = loadProgress();
      const k1 = recordKey(EASY, FIRST), k7 = recordKey(EASY, SEVENTH);
      const r1 = p.records[k1], r7 = p.records[k7];
      if (r7) p.records[k1] = r7; else delete p.records[k1];
      if (r1) p.records[k7] = r1; else delete p.records[k7];
      localStorage.setItem(SAVE_KEY, JSON.stringify(p));
      localStorage.setItem(MIGRATION_KEY, 'easy-stage-1-7-swapped');
      progress = p;
    }
  } catch (e) {
    console.warn('押して！あおびー: 記録の移行に失敗しました', e);
  }

  // --- #3 詰み検出の拡張 (角判定は従来判定をそのまま土台にする) ---
  // 追加するのは「壁際デッドライン」と「2x2固着」。どちらも誤検出しない
  // (検出=確実に詰み) 形にしてある。警告文とアンドゥ誘導は本編の move() が
  // isDeadlocked の戻り値で出すため、判定を差し替えるだけで流用できる。
  const previousDeadlocked = isDeadlocked;
  isDeadlocked = key => {
    // 挑戦状 (最後の難易度) は polish 本体の改良版判定をそのまま使う。
    if (diff === LEVELS.length - 1) return previousDeadlocked(key);
    if (previousDeadlocked(key)) return true;
    if (goals.has(key)) return false;
    const [x, y] = key.split(',').map(Number);
    const solid = (cx, cy) => map[cy]?.[cx] === undefined || isBlockedTile(map[cy][cx]);
    const boxAt = (cx, cy) => boxes.has(cx + ',' + cy);

    // 2x2固着: 壁と箱だけで埋まった2x2の中の箱は、どの箱も押し出せない。
    for (const ox of [x - 1, x]) for (const oy of [y - 1, y]) {
      let full = true, offGoal = false;
      for (let cx = ox; cx < ox + 2 && full; cx++) for (let cy = oy; cy < oy + 2; cy++) {
        if (solid(cx, cy)) continue;
        if (boxAt(cx, cy)) { if (!goals.has(cx + ',' + cy)) offGoal = true; continue; }
        full = false; break;
      }
      if (full && offGoal) return true;
    }

    // 壁際デッドライン: 壁に沿ってしか動けない区間の両端が壁で閉じ、
    // 区間内にゴールが1つも無ければ、その箱は二度と壁から離れられない。
    // 壁に切れ目 (押し出せる場所) や別の箱があれば「詰み」とは言い切らない。
    const rowDead = dy => {
      let lx = x, rx = x;
      for (;;) {
        const nx = lx - 1;
        if (solid(nx, y)) break;
        if (boxAt(nx, y) || !solid(nx, y + dy)) return false;
        lx = nx;
      }
      for (;;) {
        const nx = rx + 1;
        if (solid(nx, y)) break;
        if (boxAt(nx, y) || !solid(nx, y + dy)) return false;
        rx = nx;
      }
      for (let cx = lx; cx <= rx; cx++) if (goals.has(cx + ',' + y)) return false;
      return true;
    };
    const colDead = dx => {
      let ty = y, by = y;
      for (;;) {
        const ny = ty - 1;
        if (solid(x, ny)) break;
        if (boxAt(x, ny) || !solid(x + dx, ny)) return false;
        ty = ny;
      }
      for (;;) {
        const ny = by + 1;
        if (solid(x, ny)) break;
        if (boxAt(x, ny) || !solid(x + dx, ny)) return false;
        by = ny;
      }
      for (let cy = ty; cy <= by; cy++) if (goals.has(x + ',' + cy)) return false;
      return true;
    };
    if (solid(x, y - 1) && rowDead(-1)) return true;
    if (solid(x, y + 1) && rowDead(1)) return true;
    if (solid(x - 1, y) && colDead(-1)) return true;
    if (solid(x + 1, y) && colDead(1)) return true;
    return false;
  };

  // --- #4a 遊び方モーダルに水・茂みの凡例を追加 ---
  const howCard = document.querySelector('#howModal .card');
  if (howCard && !howCard.querySelector('.polish-legend')) {
    const note = document.createElement('p');
    note.className = 'polish-legend';
    note.innerHTML = '<b>水（青いマス）と茂み（緑のマス）は通れない障害物。</b>あおびーも歯車ブロックも入ることはできないよ。';
    howCard.insertBefore(note, document.querySelector('#closeHow'));
  }

  // --- #4b かんたん1〜2面では盤面下のルール1行を表示し、1面の案内文の色を実物に合わせる ---
  // .hint は polish.css で常時 display:none。本編の load() を包み、対象面の間だけ
  // html のクラスで表示を切り替える (CSS側に上書きルールを用意)。
  const previousLoad = load;
  load = i => {
    previousLoad(i);
    const showRule = diff === EASY && (L === 0 || L === 1);
    document.documentElement.classList.toggle('polish-show-hint', showRule);
    if (showRule) window.dispatchEvent(new Event('resize')); // 盤面フィット再計算
    if (diff === EASY && L === 0 && msg.textContent.includes('ピンクの星')) {
      msg.textContent = msg.textContent.replace('ピンクの星', '黄色い星');
    }
  };
})();
