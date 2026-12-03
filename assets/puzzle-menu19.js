(() => {
  const screen = document.querySelector('#stageScreen');
  const grid = document.querySelector('#stageGrid');
  const gate = document.querySelector('#aobeeWorkshop');
  if (!screen || !grid || !gate) return;
  const ns='http://www.w3.org/2000/svg';
  const themes=['garden','river','dusk','purple','gold'];
  const names={
    garden:['ギア工房','はじめてのひと押し'],
    river:['せせらぎ工房','ひとつ先を考えよう'],
    dusk:['夕星工房','通り道を残して押そう'],
    purple:['星の工房','押す順番で道が変わるよ'],
    gold:['星の奥の間','置いた歯車も、もう一度動かす勇気！']
  };
  const header=document.createElement('div');
  header.className='workshop-banner';
  header.innerHTML='<span class="workshop-kicker" aria-hidden="true">AOBEE GEAR WORKSHOP</span><strong></strong><span class="workshop-tagline"></span><span class="workshop-mascot" aria-hidden="true"></span><span class="workshop-sky" aria-hidden="true">✦</span>';
  const progressBar=document.createElement('div');
  progressBar.className='workshop-meter';
  progressBar.setAttribute('aria-hidden','true');
  document.querySelector('#stageHeading').parentElement.after(header);
  document.querySelector('#stageProgress').after(progressBar);
  gate.innerHTML='<span class="workshop-coin" aria-hidden="true">⚙</span><span class="workshop-action"><b>あおびーの挑戦状</b><small>超むずの先へ · 全5面</small></span><span class="workshop-arrow" aria-hidden="true">›</span>';
  gate.setAttribute('aria-label','あおびーの挑戦状 · 全5面');

  function miniature(rows) {
    const svg=document.createElementNS(ns,'svg');
    const h=rows.length, w=rows[0].length;
    svg.setAttribute('viewBox','0 0 '+w*8+' '+h*8);
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('workshop-map');
    const palette={'#':'wall','b':'plant','~':'water','.':'goal','$':'gear','*':'gear-done','@':'start'};
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const c=rows[y][x], rect=document.createElementNS(ns,'rect');
      rect.setAttribute('x',x*8+.45); rect.setAttribute('y',y*8+.45);
      rect.setAttribute('width',7.1); rect.setAttribute('height',7.1);
      rect.setAttribute('rx',c==='#'?1:1.6);
      rect.setAttribute('class','map-'+(palette[c]||'floor'));
      svg.appendChild(rect);
      if(c==='$'||c==='*'||c==='.'){
        const mark=document.createElementNS(ns,'circle');
        mark.setAttribute('cx',x*8+4);mark.setAttribute('cy',y*8+4);
        mark.setAttribute('r',c==='.'?'1.15':'1.55');
        mark.setAttribute('class',c==='.'?'map-goal-dot':'map-gear-dot');
        svg.appendChild(mark);
      }
    }
    return svg;
  }
  const oldRender=renderStages;
  renderStages=()=>{
    oldRender();
    const theme=themes[diff]||themes[0], [name,tagline]=names[theme], stages=LEVELS[diff];
    screen.dataset.menuTheme=theme;
    header.querySelector('strong').textContent=name;
    header.querySelector('.workshop-tagline').textContent=tagline;
    if (!header.style.getPropertyValue('--menu-mascot')) {
      const art=getComputedStyle(document.querySelector('.clearMascot')).backgroundImage;
      if(art!=='none')header.style.setProperty('--menu-mascot',art);
    }
    const clearedCount=stages.filter((_,i)=>progress.records[recordKey(diff,i)]).length;
    progressBar.style.setProperty('--workshop-fill',100*clearedCount/stages.length+'%');
    [...grid.children].forEach((card,i)=>{
      const cover=document.createElement('span');
      cover.className='workshop-cover';
      cover.setAttribute('aria-hidden','true');
      cover.append(miniature(stages[i]));
      const badge=document.createElement('span');
      badge.className='workshop-card-state';
      badge.textContent=card.disabled?'🔒':card.classList.contains('cleared')?'✓':'›';
      cover.append(badge);
      card.prepend(cover);
    });
  };
})();
