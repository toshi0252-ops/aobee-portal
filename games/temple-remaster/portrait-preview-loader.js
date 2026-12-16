// Same-origin copy for this separate preview; no portal or production files are overwritten.
(async () => {
  const frame = document.getElementById('preview');
  const loading = document.getElementById('loading');
  const read = async path => {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Missing preview dependency: ' + path);
    return response.text();
  };
  const file = 'remaster.html?v=43.1';
  const gated = [
    'original-assets/temple-combat.js?v=remaster43',
    'src/free-move.js?v=38',
    'src/interaction.js?v=33',
    'src/collections.js?v=38',
    'original-assets/temple-adventure.js?v=remaster33',
    'original-assets/temple-expansion.js?v=remaster34'
  ];
  const openGates = code => code
    .replaceAll('innerWidth>=innerHeight', '(innerWidth>=innerHeight||templePreviewPortraitAllowed())')
    .replaceAll('innerWidth<innerHeight', '(innerWidth<innerHeight&&!templePreviewPortraitAllowed())');
  const inline = code => '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
  const replaceOne = (s, before, after) => {
    if (s.split(before).length !== 2) throw new Error('Preview source version changed');
    return s.replace(before, () => after);
  };
  try {
    const [source, ...scripts] = await Promise.all([read(file), ...gated.map(read)]);
    let html = replaceOne(source,
      'landscapeBlocked=(v?v.height:innerHeight)>(v?v.width:innerWidth);',
      'landscapeBlocked=(v?v.height:innerHeight)>(v?v.width:innerWidth)&&!templePreviewPortraitAllowed();');
    html = replaceOne(html, '@media(orientation:portrait){body>*{display:none!important}#rotateNote{display:flex!important;',
      '@media(orientation:portrait){body[data-preview-blocked="yes"]>*{display:none!important}body[data-preview-blocked="yes"] #rotateNote{display:flex!important;');
    // Start the original frame loop after all of its late-loading gameplay wrappers.
    html = replaceOne(html, 'updateHud();requestAnimationFrame(loop);',
      "updateHud();window.addEventListener('load',()=>requestAnimationFrame(loop),{once:true});");
    html = openGates(html).replaceAll('location.reload()', 'parent.location.reload()');
    for (const [i, path] of gated.entries()) {
      if (!scripts[i].includes('innerWidth>=innerHeight')) throw new Error('Preview script version changed: ' + path);
      html = replaceOne(html, '<script src="' + path + '"></script>', inline(openGates(scripts[i])));
    }
    html = replaceOne(html, '<head>', '<head><base href="./" target="_top"><script src="portrait-preview-boot.js?v=1"></script>');
    html = replaceOne(html, '</body>', '<link rel="stylesheet" href="portrait-preview.css?v=1"><script src="portrait-preview-ui.js?v=1"></script></body>');
    frame.addEventListener('load', () => {
      if (!frame.contentDocument?.documentElement.dataset.previewReady) {
        document.getElementById('message').textContent = '試遊版を読み込めなかったよ。通常版はそのまま遊べるよ。';
        return;
      }
      loading.hidden = true;
      frame.hidden = false;
    }, {once:true});
    frame.srcdoc = html;
  } catch (error) {
    console.error(error);
    document.getElementById('message').textContent = '試遊版を読み込めなかったよ。通常版はそのまま遊べるよ。';
  }
})();
