/* The title has no save/audio side effects: callbacks belong to the game shell. */
(function(global){
  function mount(container,{start,continueGame,training,canContinue=false,toggleSound,muted=false}={}){
    const doc=container.ownerDocument;
    function el(tag,cls,text){
      const item=doc.createElement(tag);
      if(cls)item.className=cls;
      if(text)item.textContent=text;
      return item;
    }
    const frame=el('section','nw-title-frame');
    frame.setAttribute('aria-label','わるびーの夜の工房 タイトル');
    const top=el('div','nw-title-top');
    const back=el('a','nw-title-home','‹ あおびーゲームス');
    back.href='../../#games';
    const edition=el('span','nw-title-edition','わるびー、初主演');
    top.append(back,edition);
    const showcase=el('div','nw-title-showcase');
    const keyArt=el('div','nw-title-art');
    const warubee=el('img','nw-title-mascot');
    warubee.src='../grand/assets/warubee-front-v1.png';warubee.alt='わるびー';
    warubee.width=1664;warubee.height=1536;
    keyArt.append(warubee);
    const panel=el('div','nw-title-panel');
    const motif=el('div','nw-title-motif','✦　　　✦　　　✦');motif.setAttribute('aria-hidden','true');
    const heading=el('h1','nw-title-heading');
    heading.append(el('span','nw-title-lead','わるびーの'),el('span','nw-title-name','夜の工房'));
    heading.setAttribute('aria-label','わるびーの夜の工房');
    const subheading=el('span','nw-title-subheading','WARUBEE’S NIGHT WORKSHOP');
    subheading.lang='en';
    const slogan=el('p','nw-title-slogan','今夜は、ぼくに任せて。'); 
    const genre=el('p','nw-title-genre','音で見張りをかわす潜入アクション');
    const actions=el('div','nw-title-actions');
    function action(text,primary,callback){
      if(typeof callback!=='function')return;
      const button=el('button',primary?'nw-title-btn nw-title-btn--main':'nw-title-btn',text);
      button.type='button';button.addEventListener('click',callback);
      actions.append(button);
    }
    if(canContinue)action('つづきから',true,continueGame);
    action(canContinue?'はじめから':'潜入をはじめる',!canContinue,start);
    action('入門をあそぶ',false,training);
    const guideButton=el('button','nw-title-btn','遊び方');
    guideButton.type='button';
    guideButton.setAttribute('aria-haspopup','dialog');
    actions.append(guideButton);
    if(canContinue)actions.classList.add('nw-title-actions--resume');

    const guide=el('dialog','nw-guide');
    guide.setAttribute('aria-labelledby','nw-guide-heading');
    const guideHead=el('div','nw-guide-head');
    guideHead.append(el('p','nw-guide-kicker','MIDNIGHT FIELD GUIDE'));
    const guideHeading=el('h2','nw-guide-heading','遊び方');
    guideHeading.id='nw-guide-heading';
    guideHead.append(guideHeading,el('p','nw-guide-summary','星の歯車をすべて取り、緑に変わった出口へ。見張りとは戦わずに進もう。'));
    const list=el('ol','nw-guide-list');
    for(const [icon,tint,label,detail] of [
      ['↔','move','移動','方向ボタンをタップ。長押しで連続移動。PCは矢印キーかWASD。'],
      ['!','watch','赤い光をよける','赤い範囲は見張りの視界。中にいると見つかり度が上がるので、壁の陰へ。'],
      ['≋','steel','鉄板はしのび足','青い鉄板を普通に歩くと、足音で見張りを呼んでしまう。「しのび足」をオンにすると静かに通れる。PCはShiftを押しながら移動。'],
      ['◎','lure','音コマで別の方向へ','「音コマ」を押して、水色の輪が出た床をタップ。音が見張りに届き、そちらへ誘える。残り回数はボタンに表示。PCはEで構えて床をクリック。']
    ]){
      const item=el('li','nw-guide-row');
      const badge=el('span','nw-guide-icon nw-guide-icon--'+tint,icon);
      badge.setAttribute('aria-hidden','true');
      const copy=el('div','nw-guide-copy');
      copy.append(el('strong','',label),el('p','',detail));
      item.append(badge,copy);
      list.append(item);
    }
    const guideActions=el('div','nw-guide-actions');
    const close=el('button','nw-title-btn','閉じる');
    close.type='button';
    close.autofocus=true;
    close.addEventListener('click',()=>{guide.close();guideButton.focus({preventScroll:true});});
    guide.addEventListener('cancel',event=>{event.preventDefault();guide.close();guideButton.focus({preventScroll:true});});
    guideActions.append(close);
    if(typeof training==='function'){
      const lesson=el('button','nw-title-btn nw-title-btn--main','入門をあそぶ');
      lesson.type='button';
      lesson.addEventListener('click',()=>{guide.close();training();});
      guideActions.append(lesson);
    }
    guide.append(guideHead,list,guideActions);
    guideButton.addEventListener('click',()=>{guide.showModal();guide.scrollTop=0;close.focus({preventScroll:true});});
    panel.append(motif,heading,subheading,slogan,genre,actions);
    showcase.append(keyArt,panel);
    const bottom=el('div','nw-title-bottom');
    bottom.append(el('span','nw-title-stats','全5章・30ステージ'),el('span','nw-title-credit','AOBEE GAMES'));
    if(typeof toggleSound==='function'){
      const sound=el('button','nw-title-sound');sound.type='button';
      const render=()=>{
        sound.textContent=muted?'音 OFF':'音 ON';
        sound.setAttribute('aria-pressed',String(!muted));
        sound.setAttribute('aria-label','サウンド');
      };
      sound.addEventListener('click',()=>{
        const result=toggleSound();
        muted=typeof result==='boolean'?result:!muted;render();
      });
      render();bottom.append(sound);
    }
    frame.append(top,showcase,bottom,guide);
    container.classList.add('nw-title');
    container.replaceChildren(frame);
    return frame;
  }
  global.WorkshopTitle={mount};
})(window);
