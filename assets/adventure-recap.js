/* Portal-only recap for Adventure v6.41. Observe the existing turn without changing it. */
(() => {
  if (typeof afterTurn !== 'function' || typeof trapCheck !== 'function' ||
      typeof enemyTurn !== 'function' || typeof bossTurn !== 'function' ||
      typeof die !== 'function' || document.getElementById('adventureRecap')) return;

  const modal = document.createElement('dialog');
  if (typeof modal.showModal !== 'function') return;
  modal.id = 'adventureRecap';
  modal.setAttribute('aria-labelledby', 'adventureRecapHeading');
  modal.setAttribute('aria-describedby', 'adventureRecapCause');
  modal.innerHTML = `
    <h2 id="adventureRecapHeading">冒険終了</h2>
    <p class="recap-floor">到達階 <strong></strong></p>
    <p id="adventureRecapCause"></p>
    <p class="recap-tip"></p>
    <div class="recap-actions">
      <button type="button" data-close autofocus>閉じる</button>
      <button type="button" data-retry>もう一度挑戦</button>
    </div>`;
  const style = document.createElement('style');
  style.textContent = `
    #adventureRecap{box-sizing:border-box;width:min(24rem,calc(100% - 24px));
      max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:18px;
      border:2px solid #86dcff;border-radius:18px;background:#112b46;color:#fff;
      box-shadow:0 12px 36px #001225b3;font:700 1rem/1.45 system-ui,sans-serif;
      text-align:center;overscroll-behavior:contain}
    #adventureRecap::backdrop{background:#001125a8}
    #adventureRecap h2{margin:0 0 8px;font-size:1.45rem;color:#fff}
    #adventureRecap p{margin:6px 0}
    #adventureRecap .recap-floor strong{color:#ffd87c;font-size:1.4rem}
    #adventureRecap .recap-tip{color:#cce8f8;font-size:.86rem}
    #adventureRecap .recap-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
    #adventureRecap button{flex:1 1 auto;min-height:44px;padding:6px 10px;
      border:1px solid #8ed7f4;border-radius:10px;background:#264b67;color:#fff;font:inherit}
    #adventureRecap button[data-retry]{background:#ffe199;color:#172a45;border-color:#ffe199}
    #adventureRecap button:focus-visible{outline:3px solid #80e7ff;outline-offset:2px}
  `;
  document.head.append(style);
  document.body.append(modal);
  modal.querySelector('[data-close]').onclick = () => modal.close();
  modal.querySelector('[data-retry]').onclick = () => {
    modal.close();
    document.getElementById('restart')?.click();
  };
  // Don't let the older game's global keyboard bindings handle keys from the dialog.
  modal.addEventListener('keydown', event => event.stopPropagation());

  const descriptions = {
    hunger: ['空腹で力尽きた', '満腹度が減ったら、持ち物から早めにパンを使おう。'],
    enemy: ['敵の攻撃で力尽きた', '敵に囲まれそうなら、狭い通路で一体ずつ相手をしよう。'],
    boss: ['ボスの攻撃で力尽きた', '大技の予告が出たら、まず攻撃範囲から離れよう。'],
    trap: ['トゲの罠で力尽きた', 'HPが少ないときは、先へ進む前に回復しよう。']
  };
  const original = { afterTurn, trapCheck, enemyTurn, bossTurn, die };
  let turn = null;
  let fatalTrapTick = null;

  trapCheck = function (...args) {
    const wasAlive = HP > 0;
    const value = original.trapCheck.apply(this, args);
    if (wasAlive && HP <= 0) fatalTrapTick = tick;
    return value;
  };
  afterTurn = function (...args) {
    const trapKilled = fatalTrapTick === tick && HP <= 0;
    fatalTrapTick = null;
    const previous = turn;
    turn = { wasAlive: HP > 0 || trapKilled, cause: trapKilled ? 'trap' : null };
    try {
      return original.afterTurn.apply(this, args);
    } finally {
      turn = previous;
    }
  };
  enemyTurn = function (...args) {
    // In the existing turn, starvation is applied immediately before enemies act.
    if (turn?.wasAlive && !turn.cause && HP <= 0 && hunger === 0) turn.cause = 'hunger';
    const wasAlive = HP > 0;
    const value = original.enemyTurn.apply(this, args);
    if (turn && !turn.cause && wasAlive && HP <= 0) turn.cause = 'enemy';
    return value;
  };
  bossTurn = function (...args) {
    const wasAlive = HP > 0;
    const value = original.bossTurn.apply(this, args);
    if (turn && !turn.cause && wasAlive && HP <= 0) turn.cause = 'boss';
    return value;
  };
  die = function (...args) {
    const value = original.die.apply(this, args);
    if (!turn?.wasAlive || modal.open) return value;
    const [cause, tip] = descriptions[turn.cause] || ['力尽きた', ''];
    modal.querySelector('.recap-floor strong').textContent = F + 'F';
    modal.querySelector('#adventureRecapCause').textContent = cause;
    modal.querySelector('.recap-tip').textContent = tip;
    modal.showModal();
    return value;
  };
})();
