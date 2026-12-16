(() => {
  const root = document.documentElement;
  const originalCamera = templeCameraX;
  const landscape = () => innerWidth >= innerHeight;
  const portrait = () => !landscape() && templePreviewPortraitAllowed();
  const canvas = $('game');
  const wrapper = $('wrap');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const fromProduction = $('start').querySelector('p:nth-of-type(2)');
  if (fromProduction) {
    fromProduction.id = 'portraitPreviewInfo';
    fromProduction.textContent = '第1章 縦持ち試遊版 · 通常版とセーブは別';
  }
  // Keep all existing world draw coordinates, combat and hitboxes. Crop only the rendered view.
  templeCameraX = function () {
    return portrait() ? clamp((templePose().x - 12) * 40, 0, 320) : originalCamera();
  };
  let viewKey = '';
  const originalDraw = draw;
  draw = function (...args) {
    const blocked = !landscape() && !templePreviewPortraitAllowed();
    if (landscapeBlocked !== blocked) {
      landscapeBlocked = blocked;
      clearStick();
    }
    if (document.body.dataset.previewBlocked !== (blocked ? 'yes' : 'no'))
      document.body.dataset.previewBlocked = blocked ? 'yes' : 'no';
    const result = originalDraw.apply(this, args);
    if (!portrait() || !document.body.classList.contains('playing')) {
      if (viewKey) { canvas.style.width = canvas.style.height = canvas.style.transform = ''; viewKey = ''; }
      return result;
    }
    const w = wrapper.clientWidth, h = wrapper.clientHeight;
    if (w < 1 || h < 1) return result;
    const p = templePose();
    const scale = Math.max(w / 960, h / 540, .76);
    const cameraY = clamp(p.y * 40 - 250, 0, 180);
    const x = Math.round(clamp((p.x * 40 + 20 - templeCameraX()) * scale - w / 2, 0, 960 * scale - w));
    const y = Math.round(clamp((p.y * 40 + 20 - cameraY) * scale - h / 2, 0, 540 * scale - h));
    const key = [scale, x, y].join(',');
    if (key !== viewKey) {
      viewKey = key;
      canvas.style.width = 960 * scale + 'px';
      canvas.style.height = 540 * scale + 'px';
      canvas.style.transform = 'translate3d(' + -x + 'px,' + -y + 'px,0)';
    }
    return result;
  };
  const reorient = () => {
    const movement = stickPointer;
    for (const zone of [leftZone, rightZone])
      if (movement !== null && zone.hasPointerCapture(movement)) zone.releasePointerCapture(movement);
    clearStick();
    if (typeof TempleCombat === 'object') TempleCombat.cancelInput();
  };
  window.addEventListener('orientationchange', reorient);
  window.addEventListener('resize', reorient);
  $('rotateNote').textContent = '縦持ち試遊は第1章まで。ここから先は横向きにしてね。';
  // Recovery's original URL rewrite targets the inner document. Reload the preview instead.
  $('recoveryReload').onclick = () => {
    if ($('start').style.display === 'none' && $('dialog').style.display !== 'block' &&
        !pendingDialogues.length && !end && !saveGame(true)) {
      $('recoveryStatus').textContent = '保存できないため再読み込みを中止しました';
      return;
    }
    parent.location.reload();
  };
  root.dataset.previewReady = 'yes';
})();
