/* Both orientations share the same world, engine and save data. Portrait
   changes only the visible camera crop and the placement of touch controls. */
(() => {
  const portrait = matchMedia('(orientation: portrait)');
  const originalCamera = templeCameraX;
  const canvas = $('game');
  const wrapper = $('wrap');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  templeCameraX = function () {
    return portrait.matches ? clamp((templePose().x - 12) * 40, 0, 320) : originalCamera();
  };
  let viewKey = '';
  const originalDraw = draw;
  draw = function (...args) {
    const result = originalDraw.apply(this, args);
    if (!portrait.matches || !document.body.classList.contains('playing')) {
      if (viewKey) {
        canvas.style.width = canvas.style.height = canvas.style.transform = '';
        viewKey = '';
      }
      return result;
    }
    const w = wrapper.clientWidth, h = wrapper.clientHeight;
    if (w < 1 || h < 1) return result;
    const pose = templePose();
    const scale = Math.max(w / W, h / H, .76);
    const cameraY = clamp(pose.y * 40 - 250, 0, 180);
    const x = Math.round(clamp((pose.x * 40 + 20 - templeCameraX()) * scale - w / 2, 0, W * scale - w));
    const y = Math.round(clamp((pose.y * 40 + 20 - cameraY) * scale - h / 2, 0, H * scale - h));
    const key = [scale, x, y].join(',');
    if (key !== viewKey) {
      viewKey = key;
      canvas.style.width = W * scale + 'px';
      canvas.style.height = H * scale + 'px';
      canvas.style.transform = 'translate3d(' + -x + 'px,' + -y + 'px,0)';
    }
    return result;
  };
  portrait.addEventListener('change', () => {
    const movement = stickPointer;
    for (const zone of [leftZone, rightZone])
      if (movement !== null && zone.hasPointerCapture(movement)) zone.releasePointerCapture(movement);
    clearStick();
    TempleCombat.cancelInput();
  });
})();
requestAnimationFrame(loop);
