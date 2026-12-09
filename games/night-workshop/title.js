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
    frame.append(top,showcase,bottom);
    container.classList.add('nw-title');
    container.replaceChildren(frame);
    return frame;
  }
  global.WorkshopTitle={mount};
})(window);
