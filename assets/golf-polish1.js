// AOBEE GAMES golf polish patch (injected by games/aobee-golf.html, after golf-short-putt11.js).
// Reproduces the F1/F2/F3 polish fixes without touching the game file itself:
// no physics, hole data, or scoring values are changed.
(() => {
  if (window.__golfPolish1) return; // never wrap twice (launcher retry paths)
  window.__golfPolish1 = true;

  // ---- F2: sound ON/OFF ----
  // The game's three sound entry points (sound / impactSound / playCupSound)
  // are global functions that every call site reaches by name, so wrapping the
  // globals gates all sound output. The setting persists in localStorage
  // (key 'aobee-golf-sound-v1', default ON), matching the in-file fix.
  let golfSoundOn = true;
  try { golfSoundOn = localStorage.getItem('aobee-golf-sound-v1') !== 'off'; } catch (_) {}
  const gateSound = fn => function (...args) { if (!golfSoundOn) return; return fn.apply(this, args); };
  try {
    sound = gateSound(sound);
    impactSound = gateSound(impactSound);
    playCupSound = gateSound(playCupSound);
  } catch (_) {}

  // Add the "音：ON／OFF" button to the pause menu. showGameMenu rebuilds the
  // menu card on every open, so wrap it and insert the button each time.
  try {
    const originalShowGameMenu = showGameMenu;
    const wrappedShowGameMenu = function () {
      originalShowGameMenu();
      try {
        const cont = document.getElementById('menuContinue');
        if (!cont || document.getElementById('menuSound')) return;
        const btn = document.createElement('button');
        btn.id = 'menuSound';
        btn.type = 'button';
        const paint = () => { btn.textContent = '音：' + (golfSoundOn ? 'ON' : 'OFF'); };
        paint();
        btn.onclick = () => {
          golfSoundOn = !golfSoundOn;
          try { localStorage.setItem('aobee-golf-sound-v1', golfSoundOn ? 'on' : 'off'); } catch (_) {}
          paint();
        };
        cont.after(btn);
      } catch (_) {}
    };
    showGameMenu = wrappedShowGameMenu;
    // The reset button's onclick captured the original function during game
    // init (before this patch loaded); re-point it at the wrapper.
    const resetBtn = document.getElementById('reset');
    if (resetBtn) resetBtn.onclick = wrappedShowGameMenu;
  } catch (_) {}

  // ---- F1: background cleanup ----
  // Going hidden performs the same input cleanup as window blur (stop the aim
  // hold timer, clear held keys, cancel any aim drag), so the aim cannot keep
  // rotating while the game is in the background.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    try { stopAim(); } catch (_) {}
    try { keys.clear(); } catch (_) {}
    try { finishAimGesture(null, true); } catch (_) {}
  });

  // ---- F3: guidance banner visibility ----
  // The in-file fix changed the #msg condition inside draw(). draw() is
  // reached by name on every frame, so wrap it and apply the same condition
  // right after the original draw: while playing (started, no overlay, no cup
  // celebration) a message stays visible for 4 seconds after it is set.
  try {
    const originalDraw = draw;
    draw = function () {
      originalDraw();
      try {
        const m = document.getElementById('msg');
        if (m) m.hidden = !!cupMoment || !started || !document.getElementById('overlay').hidden || messageAge >= 4;
      } catch (_) {}
    };
  } catch (_) {}
})();
