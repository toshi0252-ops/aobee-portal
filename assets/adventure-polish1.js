/* Portal-only polish for Adventure v6.4.1 (game-polish-audit, 2026-12-17).
   Injected by the portal wrapper like adventure-guide.js / adventure-recap.js.
   Wraps existing globals only; game logic and spec values are unchanged.
   F1: applyState had no structural validation — a malformed save value threw
       mid-assignment and left the game globals corrupted.
   F2: the transient input lock (dead=true during boss dialogue / story, and
       the death state itself) was baked into saves; reloading showed
       "冒険を再開した！" while the player could not move at all.
   F3: keyboard input leaked into the game while the story overlay was open.
   F4: the how-to text pointed to a "右上" MAP button (it is at the bottom
       right), and the settings map toggle neither applied to the minimap
       nor persisted as an initial-display setting. */
(() => {
  'use strict';
  if (typeof applyState !== 'function' || typeof showModal !== 'function' ||
      document.getElementById('adventurePolish1')) return;
  const marker = document.createElement('span');
  marker.id = 'adventurePolish1';
  marker.hidden = true;
  document.body.append(marker);

  /* ---- F1 + F2: save-load robustness ---- */
  const isGrid = g => Array.isArray(g) && g.length === 27 && g.every(r => Array.isArray(r));
  const originalApplyState = applyState;
  applyState = function (q) {
    const ok = !!q && typeof q === 'object' && !Array.isArray(q)
      && isGrid(q.M) && isGrid(q.seen)
      && Array.isArray(q.bag) && Array.isArray(q.E) && Array.isArray(q.items) && Array.isArray(q.traps) && Array.isArray(q.rooms)
      && !!q.P && Number.isFinite(q.P.x) && Number.isFinite(q.P.y)
      && !!q.stairs && Number.isFinite(q.stairs.x) && Number.isFinite(q.stairs.y)
      && Number.isFinite(q.HP) && Number.isFinite(q.maxHP) && q.maxHP > 0
      && Number.isFinite(q.F) && q.F >= 1 && q.F <= 50;
    if (!ok) {
      try { say('セーブデータが壊れているみたい…'); } catch (e) {}
      return false;
    }
    const value = originalApplyState.apply(this, arguments);
    // A living player is never restored into the transient dialogue lock.
    if (value && HP > 0 && dead) { dead = false; draw(); ui(); }
    return value;
  };

  /* ---- F3: do not let keys reach the game while reading the story ---- */
  window.addEventListener('keydown', e => {
    const so = document.getElementById('storyOverlay');
    if (so && !so.hidden) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---- F4a: how-to text — the MAP button is at the bottom right ---- */
  const originalShowModal = showModal;
  showModal = function (html, kls) {
    if (typeof html === 'string' && html.includes('右上のMAPボタン')) {
      html = html.split('右上のMAPボタン').join('右下のMAPボタン');
    }
    const value = originalShowModal.call(this, html, kls);
    enhanceMapSetting();
    return value;
  };

  /* ---- F4b: settings map toggle applies immediately and persists ---- */
  function syncMapUi() {
    const mini = document.querySelector('#mini');
    if (mini) mini.style.display = mapOn ? 'block' : 'none';
    const mb = document.querySelector('#mapBtn');
    if (mb) mb.textContent = 'MAP ' + (mapOn ? 'ON' : 'OFF');
  }
  function enhanceMapSetting() {
    const rows = document.querySelectorAll('#modalPanel .settingRow');
    for (const row of rows) {
      if (!row.textContent.includes('全体マップ')) continue;
      const btn = row.querySelector('button');
      if (!btn || btn.dataset.polishMap) return;
      btn.dataset.polishMap = '1';
      // The button's own inline handler flips mapOn first; this listener
      // runs after it and syncs the actual minimap / MAP button / storage.
      btn.addEventListener('click', () => {
        syncMapUi();
        try { localStorage.setItem('aobeeAdventureMapOn', mapOn ? '1' : '0'); } catch (e) {}
      });
    }
  }
  try {
    if (localStorage.getItem('aobeeAdventureMapOn') === '0' && mapOn) {
      mapOn = false;
      syncMapUi();
    }
  } catch (e) {}
})();
