"use strict";
/* 人気ランキングページ。
   作品データは portal.js の GAMES を正とし、読み込んで流用する
   （作品が増えてもランキング側の追随は ranking-data.js の集計だけ）。
   集計値は ranking-data.js の RANKING_DATA（play/<id> イベントの集計）。 */

/* 文字サイズ切替（ポータルと同じ作法） */
(function(){
const KEY="aobee-fontsize";
function applyFs(v){
  if(v==="large"||v==="xlarge"){document.documentElement.dataset.fontsize=v;}
  else{document.documentElement.removeAttribute("data-fontsize");v="normal";}
  document.querySelectorAll("[data-fs]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.fs===v)));
}
let saved="normal";
try{saved=localStorage.getItem(KEY)||"normal";}catch(e){}
applyFs(saved);
document.querySelectorAll("[data-fs]").forEach(b=>b.addEventListener("click",()=>{applyFs(b.dataset.fs);try{localStorage.setItem(KEY,b.dataset.fs);}catch(e){}}));
})();

let rankPeriod="total";
let rankGames=null;

function rankCount(g){
  const r=(typeof RANKING_DATA!=="undefined"&&RANKING_DATA.rows)?RANKING_DATA.rows[g.id]:null;
  if(!r)return 0;
  const v=r[rankPeriod];
  return (typeof v==="number"&&v>0)?v:0;
}

function renderRanking(){
  const list=document.getElementById("rankList");
  const status=document.getElementById("rankStatus");
  if(!list||!rankGames)return;
  const updated=(typeof RANKING_DATA!=="undefined")?RANKING_DATA.updatedAt:null;
  const sorted=rankGames.slice().sort((a,b)=>{
    const d=rankCount(b)-rankCount(a);
    if(d!==0)return d;
    return rankGames.indexOf(a)-rankGames.indexOf(b);
  });
  list.textContent="";
  let rank=0,prevCount=-1;
  sorted.forEach((g,i)=>{
    const c=rankCount(g);
    if(c>0&&c!==prevCount){rank=i+1;prevCount=c;}
    const a=document.createElement("a");
    a.className="rank-row";a.href=g.url;a.target="_blank";a.rel="noopener";
    a.setAttribute("aria-label",g.name+"を遊ぶ（別タブで開きます）");
    const no=document.createElement("span");
    no.className="rank-no"+(c>0&&rank<=3?" top"+rank:"");
    no.textContent=c>0?String(rank):"―";
    const cover=document.createElement("span");cover.className="rank-cover";
    const img=document.createElement("img");img.src=g.img;img.alt="";img.loading="lazy";
    cover.append(img);
    const body=document.createElement("span");body.className="rank-body";
    const name=document.createElement("span");name.className="rank-name";name.textContent=g.name;
    const feat=document.createElement("span");feat.className="rank-feat";feat.textContent=g.feat;
    body.append(name,document.createElement("br"),feat);
    const cnt=document.createElement("span");cnt.className="rank-count";
    if(c>0){
      const b=document.createElement("b");b.textContent=c.toLocaleString("ja-JP");
      const s=document.createElement("span");s.textContent="回 あそばれた";
      cnt.append(b,s);
    }else{
      const s=document.createElement("span");s.className="pending";s.textContent="集計中";
      cnt.append(s);
    }
    a.append(no,cover,body,cnt);
    list.append(a);
  });
  if(status){
    status.textContent=updated
      ? ("最終集計："+updated+"／計測開始：2026年12月12日")
      : "計測をはじめたばかりです。最初の集計が出るまで、しばらくお待ちください。";
  }
}

document.querySelectorAll("[data-period]").forEach(b=>b.addEventListener("click",()=>{
  rankPeriod=b.dataset.period;
  document.querySelectorAll("[data-period]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  renderRanking();
}));

/* portal.js から GAMES 配列だけを取り出して使う */
fetch("portal.js")
  .then(r=>{if(!r.ok)throw new Error("portal.js "+r.status);return r.text();})
  .then(text=>{
    const start=text.indexOf("const GAMES=");
    const end=text.indexOf("];",start);
    if(start<0||end<0)throw new Error("GAMES not found");
    const literal=text.slice(start+"const GAMES=".length,end+1);
    const games=Function('"use strict";return ('+literal+");")();
    if(!Array.isArray(games)||!games.length)throw new Error("GAMES empty");
    rankGames=games;
    /* ランキングページからの「あそぶ」クリックも計測する（ポータルと同じ作法） */
    const byUrl={};
    games.forEach(g=>{byUrl[g.url.split("?")[0].split("#")[0]]=g.id;});
    document.addEventListener("click",function(ev){
      const a=ev.target&&ev.target.closest?ev.target.closest("a"):null;
      if(!a)return;
      const href=(a.getAttribute("href")||"").split("?")[0].split("#")[0];
      const id=byUrl[href];
      if(!id)return;
      try{
        if(window.goatcounter&&typeof window.goatcounter.count==="function"){
          window.goatcounter.count({event:true,path:"play/"+id});
        }
      }catch(e){/* 計測失敗は無視し、遷移を妨げない */}
    });
    renderRanking();
  })
  .catch(()=>{
    const status=document.getElementById("rankStatus");
    if(status)status.textContent="ランキングを読み込めませんでした。ポータルトップから各作品を遊べます。";
  });
