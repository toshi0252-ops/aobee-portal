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
