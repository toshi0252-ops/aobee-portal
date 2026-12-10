(() => {
"use strict";
const RailStory={
 prologue:{title:"星がともる前に",lines:[
  ["星見駅長","今夜から夜行便を任せるよ。右の星見駅から、峠と港までつながる路線だ。"],
  ["わるびー","ぼくが運転するの？"],
  ["星見駅長","運転は車掌にお任せ。きみは行き先を見て線路を選ぶんだ。まず青い01便を、右の星見駅へ。"],
  ["わるびー","わかった。星が見えるうちに、最初の一台を送り届けるよ。"]
 ]},
 chapters:[
  {title:"第1章　夜行便の見習い",lines:[
   ["わるびー","最初の便は星見駅へ。あとは向こうから来る列車もすれ違わせるんだね。"],
   ["星見駅長","二台が同じ線路に入ると止まってしまう。指定の線と締切を確認して、待たせる勇気も覚えよう。"]
  ]},
  {title:"第2章　風の峠と灯台",lines:[
   ["港の灯台守","峠の近道が強風で閉じた。灯台の予備灯は貨物便に積んだんだ。夜明け前に届けば、漁船を港へ案内できる。"],
   ["わるびー","運べる線路はまだある。曲がりくねった線路は通過に時間がかかるから、早い便から道を作るよ。"],
   ["星見駅長","途中で迎えにくる便もある。行き先と締切、二つとも見失わないようにね。"]
  ]},
  {title:"第3章　夜明けの連絡便",lines:[
   ["港の灯台守","灯りがついたよ。向こうに港の入口が見える！　朝一番の連絡便、こちらも出せそうだ。"],
   ["星見駅長","最後の仕事だ。麓と港に向かう便をつないでくれ。長い待避線を走る便は、先に送り出しておくといい。"],
   ["わるびー","ふたつの町が同じ朝を迎えられるように。最後の一本まで、ぼくが送るよ。"]
  ]}
 ],
 ending:{title:"朝の汽笛",lines:[
  ["港の灯台守","連絡便、ぜんぶ到着。最初の漁船も、いま灯台の下を通ったよ。"],
  ["星見駅長","おつかれさま。夜の運行表の最後に、きみの名前を書いておこう。"],
  ["わるびー","じゃあぼくは、朝の一番列車で帰ろうかな。今日は窓の外を見ていたいんだ。"]
 ]}
};
const lerp=(a,b,t)=>a+(b-a)*t;
function paintRailway(){
 let seed=14021;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const stars=Array.from({length:126},()=>{let x=Math.round(rand()*900),y=18+Math.round(rand()*260),r=(.55+rand()*1.35).toFixed(2);return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" opacity="'+(.28+rand()*.72).toFixed(2)+'"/>';}).join("");
 const lamps=[[-18,418,1.8],[145,427,1.14],[244,370,.77],[339,337,.57],[389,326,.39],[540,344,.63],[649,351,.62],[782,429,1.16],[850,492,1.48],[907,443,1.09]].map(([x,y,s])=>'<use href="#rt-lamp" transform="translate('+x+' '+y+') scale('+s+')"/>').join("");
 const woods=Array.from({length:52},(_,i)=>{let x=i*18,y=347+Math.round(rand()*77)+(i%2)*29,s=(.48+rand()*.83).toFixed(2);return '<use href="#rt-pine" transform="translate('+x+' '+y+') scale('+s+')"/>';}).join("");
 const water=Array.from({length:19},(_,i)=>{let y=375+i*7,x=430+(rand()-.43)*185,len=15+i*10+rand()*43;return '<path d="M'+x.toFixed(1)+' '+y+'h'+len.toFixed(1)+'" opacity="'+(.12+rand()*.34).toFixed(2)+'"/>';}).join("");
 const ties=Array.from({length:22},(_,i)=>{let b=i/21,t=b*b;return '<path d="M'+lerp(457,-21,t).toFixed(1)+' '+lerp(336,692,t).toFixed(1)+'L'+lerp(468,361,t).toFixed(1)+' '+lerp(338,692,t).toFixed(1)+'" stroke-width="'+lerp(1.5,17,t).toFixed(1)+'"/>';}).join("");
 const homes=[[235,343,.67],[264,341,.48],[283,348,.59],[317,348,.65],[576,350,.49],[596,354,.53],[628,352,.65],[659,359,.8]].map(([x,y,s])=>'<use href="#rt-house" transform="translate('+x+' '+y+') scale('+s+')"/>').join("");
 return `<svg class="rt-scene" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 900 620" preserveAspectRatio="xMidYMid slice">
 <defs>
  <linearGradient id="rt-sky" x2="0" y2="1"><stop stop-color="#10142e"/><stop offset=".45" stop-color="#403356"/><stop offset=".70" stop-color="#9b5c73"/><stop offset="1" stop-color="#efab7f"/></linearGradient>
  <linearGradient id="rt-lake" x2="0" y2="1"><stop stop-color="#5e496c"/><stop offset=".6" stop-color="#342d51"/><stop offset="1" stop-color="#211e3e"/></linearGradient>
  <linearGradient id="rt-train" x2="0" y2="1"><stop stop-color="#765276"/><stop offset=".36" stop-color="#493451"/><stop offset="1" stop-color="#25213b"/></linearGradient>
  <linearGradient id="rt-window" x2="0" y2="1"><stop stop-color="#fff7bf"/><stop offset="1" stop-color="#fbab64"/></linearGradient>
  <radialGradient id="rt-halo"><stop stop-color="#ffce97" stop-opacity=".78"/><stop offset="1" stop-color="#ffdaaa" stop-opacity="0"/></radialGradient>
  <radialGradient id="rt-moon"><stop stop-color="#fff0c0"/><stop offset=".81" stop-color="#ffe0aa"/><stop offset="1" stop-color="#f6b783"/></radialGradient>
  <path id="rt-pine" d="M-2 0v-13h-12l9-10H-9l7-10h-5L0-47l7 14H2l7 10H5l9 10H2V0z"/>
  <g id="rt-house"><path d="M-19 0v-16L0-28l19 12V0Z" fill="#332a44"/><path d="m-23-15 23-15 23 15" stroke="#8c5769" stroke-width="3" fill="none"/><path d="M-11-12h7v7h-7zm15 0h7v7H4z" fill="#ffc182"/></g>
  <g id="rt-lamp"><circle cx="0" cy="-35" r="27" fill="url(#rt-halo)"/><path d="M0 0v-35" stroke="#56405a" stroke-width="3"/><path d="m-5-38 5-5 5 5v6h-10z" fill="#ffd59d"/><path d="M-6-38h12m-4 6h-4" stroke="#b36c65"/></g>
 </defs>
 <rect width="900" height="620" fill="url(#rt-sky)"/>
 <g fill="#ffecdb">${stars}</g>
 <path d="M84 117l92-27m500 57 91-38M117 219l47-10" stroke="#fbdac1" stroke-opacity=".43" stroke-linecap="round" fill="none"/>
 <circle cx="588" cy="183" r="119" fill="url(#rt-halo)"/><circle cx="588" cy="183" r="47" fill="url(#rt-moon)"/>
 <g fill="#dfa279" opacity=".38"><ellipse cx="605" cy="172" rx="12" ry="8"/><circle cx="577" cy="200" r="9"/><circle cx="584" cy="158" r="4"/></g>
 <path d="M0 301 76 261l65 19 78-60 75 34 89-32 107 57 73-36 43 18 86-53 84 40 54-15 70 30v91H0Z" fill="#514363"/>
 <path d="m174 251 45-31 45 21-23-4-12 9-10-8-16 8Zm512-41 6-2 55 26-25-3-11 7-13-15-14 4Z" fill="#d58a89" opacity=".58"/>
 <path d="M0 298q85-12 137 30 52 18 115 17 97-2 164 11t143-13 126-9 215-22v86H0Z" fill="#36314e"/>
 <path d="M0 348q123 21 241 14 188-10 292 1 156 18 367-15v272H0Z" fill="url(#rt-lake)"/>
 <g fill="none" stroke="#f5af8a" stroke-width="2" stroke-linecap="round">${water}</g>
 <path d="M0 366q136 48 207 31 44-8 119-31L111 620H0Zm900-6q-67 14-135 51-26 22-133 35l202 174h66Z" fill="#23233b"/>
 <g fill="#29253e">${woods}</g>
 <g>${homes}${lamps}</g>
 <path d="M454 335 471 338 385 620H45Z" fill="#3a3046"/>
 <path d="M459 336 465 337 317 620H109Z" fill="#564258"/>
 <g stroke="#b88376" stroke-linecap="round">${ties}</g>
 <path d="M459 336Q341 423 94 620M466 338Q441 437 347 620" fill="none" stroke="#2a2237" stroke-width="12"/>
 <path d="M459 336Q341 423 94 620M466 338Q441 437 347 620" fill="none" stroke="#c78d77" stroke-width="5"/>
 <path d="M459 336Q341 423 94 620M466 338Q441 437 347 620" fill="none" stroke="#ffe0aa" stroke-width="1.8"/>
 <g transform="translate(338 411)">
  <path d="M-88 72 -123 154 121 154 90 72Z" fill="#ffce7d" opacity=".12"/>
  <path d="M-24-16 84-92l145-4 25 49L87 49 41 66Z" fill="#42344d" stroke="#342638" stroke-width="4"/>
  <path d="M17-15 105-74l104-8 9 14-113 14-72 55Z" fill="#ab6a78" opacity=".8"/>
  <path d="M62-38 82-50v18L62-18m41-43 20-10v16l-20 12m40-31 20-3v13l-20 4" fill="#ffc082"/>
  <ellipse cx="0" cy="77" rx="91" ry="18" fill="#100f23" opacity=".76"/>
  <path d="M-71 54v-69c0-23 21-40 49-45h44c31 3 50 21 50 45v69c0 19-15 28-33 29h-77c-20-2-33-11-33-29Z" fill="url(#rt-train)" stroke="#261b32" stroke-width="6"/>
  <path d="M-66 8h132M-65 54h130" stroke="#dd9d79" stroke-width="4"/>
  <path d="M-49-13q1-14 15-15h68q14 1 14 15v14h-97Z" fill="url(#rt-window)" stroke="#372c4a" stroke-width="4"/>
  <path d="M0-28V1m-38-8 12-12m41 14 12-13" stroke="#9e6570" stroke-width="3" opacity=".75"/>
  <path d="m0 14 5 9 10 1-7 7 2 10-10-5-10 5 2-10-7-7 10-1z" fill="#ffd496"/>
  <g><circle cx="-46" cy="45" r="44" fill="url(#rt-halo)"/><circle cx="46" cy="45" r="44" fill="url(#rt-halo)"/><circle cx="-46" cy="45" r="9" fill="#fff0ae"/><circle cx="46" cy="45" r="9" fill="#fff0ae"/></g>
 </g>
 <g fill="#201b35"><use href="#rt-pine" transform="translate(24 613) scale(4)"/><use href="#rt-pine" transform="translate(82 620) scale(2.4)"/><use href="#rt-pine" transform="translate(854 620) scale(3.4)"/><use href="#rt-pine" transform="translate(901 608) scale(4.3)"/></g>
 </svg>`;
}
const titleGraphic=paintRailway();
function mount(node,{start,continueGame,selectStage,howToPlay,sound,clearedCount=0,canContinue=false}={}){
 if(!node||typeof node.replaceChildren!=="function")throw new TypeError("RailTitle mount requires a host element");
 const screen=document.createElement("section");screen.className="rail-title";screen.setAttribute("aria-labelledby","rail-title-name");
 screen.innerHTML='<div class="rt-top"><a class="rt-back" href="../../index.html#games">‹ ゲーム一覧</a><button class="sound-switch" type="button" title="BGMと効果音 → 効果音のみ → オフ"></button><span class="rt-edition">AOBEE GAMES</span></div>'+
  '<div class="rt-showcase">'+titleGraphic+'<div class="rt-wordmark"><h1 id="rail-title-name"><span class="rt-prefix">わるびー</span>星空鉄道</h1><p class="rt-en" lang="en">WARUBEE&rsquo;S NIGHT RAILWAY</p></div><img class="rt-mascot" src="../grand/assets/warubee-front-v1.png" alt="夜行便の運行係、わるびー"></div>'+
  '<footer class="rt-footer"><p class="rt-tagline">夜明けまでに、ぜんぶの列車を届けよう。</p><p class="rt-route-count">全3章・21路線'+(clearedCount?' ／ クリア '+clearedCount+' / 21':'　夜行便の運行パズル')+'</p><div class="rt-actions" aria-label="メインメニュー"></div></footer>';
 sound?.(screen.querySelector(".sound-switch"));
 const buttons=screen.querySelector(".rt-actions");
 function add(key,label,cb,primary=false){
  if(typeof cb!=="function")return;
  const button=document.createElement("button");button.type="button";button.dataset.action=key;button.textContent=label;
  if(key==="help")button.setAttribute("aria-haspopup","dialog");
  if(primary)button.className="rt-primary";button.addEventListener("click",()=>cb());buttons.append(button);
 }
 if(canContinue&&typeof continueGame==="function"){
  add("continue","つづきから",continueGame,true);add("start","はじめから",start);
 }else add("start","夜行便をはじめる",start,true);
 add("select","路線を選ぶ",selectStage);
 add("help","遊び方",howToPlay);
 node.classList.add("rail-title-host");node.replaceChildren(screen);
 return screen;
}
window.RailTitle={mount};window.RailStory=RailStory;
})();