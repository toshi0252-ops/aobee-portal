/* AOBEE CITY — atomic landmark footprints, city effects and original vector art. */
(function(root) {
  "use strict";
  const data = {
    stadium:      ["星空スタジアム", 3800, 3, 2, 650, "🏟", "#4d9e85", 42, 12, 5, .12, 6, 2, 2],
    mall:         ["ショッピングモール", 2800, 2, 2, 300, "▤", "#ceaa83", 26, 18, 4, .07, 4, 1, 2],
    airport:      ["あおびー空港", 8200, 5, 3, 1800, "✈", "#72889e", 88, 30, 9, .18, 0, 0, 5],
    aobee_statue: ["あおびー像", 380, 1, 1, 0, "★", "#62bbdd", 5, 0, 0, .035, 4, 1, 0],
    aobee_tower:  ["あおびータワー", 4400, 2, 2, 900, "♜", "#6c82b5", 48, 9, 4, .14, 5, 2, 0],
    star_park:    ["星の公園", 650, 2, 2, 0, "☆", "#7cb867", 8, 0, 0, .02, 5, 1, -3],
  };
  const catalog=Object.freeze(Object.fromEntries(Object.entries(data).map(([key,v])=>{
    const [name,price,w,h,pop,icon,color,cost,jobs,power,tourism,radius,services,pollution]=v;
    return [key,Object.freeze({name,price,w,h,pop,icon,color,cost,jobs,power,tourism,radius,services,pollution})];
  })));
  const keys=Object.freeze(Object.keys(catalog));
  const lookup=k=>Object.hasOwn(catalog,k)?catalog[k]:null;
  const terrain=new Set(["grass","tree"]);
  function footprint(N,origin,kind) {
    const f=lookup(kind),x=origin%N,y=Math.floor(origin/N);
    if(!f||!Number.isInteger(origin)||origin<0||origin>=N*N||x+f.w>N||y+f.h>N)return [];
    return Array.from({length:f.w*f.h},(_,i)=>origin+Math.floor(i/f.w)*N+i%f.w);
  }
  function plan(grid,N,tool,indices) {
    if(!indices.length)return null;
    const f=lookup(tool);
    if(f) {
      const origin=indices[0],cells=footprint(N,origin,tool);
      return {origin,cells:cells.length?cells:[origin],price:f.price,valid:!!cells.length&&cells.every(i=>terrain.has(grid[i]?.t)),
        reason:!cells.length?"敷地がマップの端を越えています":f.w+"×"+f.h+"マスの空いた平地が必要です"};
    }
    if(tool!=="clear"||!indices.some(i=>lookup(grid[i]?.t)))return null;
    const expanded=new Set();
    for(const i of indices) {
      const tile=grid[i];
      if(!tile||["grass","sea","hill"].includes(tile.t))continue;
      if(!lookup(tile.t))expanded.add(i);
      else for(const j of footprint(N,tile.landmarkOrigin,tile.t))expanded.add(j);
    }
    return {cells:[...expanded],price:expanded.size*10,valid:expanded.size>0,reason:"撤去できる区画がありません"};
  }
  function apply(grid,N,tool,p) {
    if(!p?.valid)return false;
    for(const i of p.cells)grid[i]=tool==="clear"?{t:"grass",l:0}:{t:tool,l:0,landmarkOrigin:p.origin};
    return true;
  }
  function valid(grid,N) {
    const verified=new Set();
    for(let i=0;i<grid.length;i++) {
      const tile=grid[i];
      if(!lookup(tile?.t)) {if(tile?.landmarkOrigin!==undefined)return false;continue;}
      const a=tile.landmarkOrigin, cells=footprint(N,a,tile.t);
      if(!cells.includes(i)||tile.l!==0)return false;
      if(verified.has(a))continue;
      if(cells.some(j=>grid[j]?.t!==tile.t||grid[j]?.landmarkOrigin!==a||grid[j]?.l!==0))return false;
      verified.add(a);
    }
    return true;
  }
  function effect(grid,N,i,road) {
    const tile=grid[i],f=lookup(tile?.t);
    if(!f||tile.landmarkOrigin!==i)return null;
    const x=i%N,y=Math.floor(i/N),center=i+Math.floor((f.h-1)/2)*N+Math.floor((f.w-1)/2);
    let active=false;
    for(let u=0;u<f.w&&!active;u++)active=(y>0&&road(i+u-N))||(y+f.h<N&&road(i+f.h*N+u));
    for(let v=0;v<f.h&&!active;v++)active=(x>0&&road(i+v*N-1))||(x+f.w<N&&road(i+v*N+f.w));
    return {facility:f,active,center};
  }
  const loop=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]);
  const star=Array.from({length:10},(_,i)=>{const a=(i/5-.5)*Math.PI,r=i%2?.43:1;return [Math.cos(a)*r,Math.sin(a)*r];});
  const gear=Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,r=i%3===0?.74:1;return[Math.cos(a)*r,Math.sin(a)*r];});
  function model(ctx,kind,project,flatView,dusk) {
    const f=lookup(kind);
    function face(points,color) {
      ctx.beginPath(); points.forEach((p,i)=>{const [x,y]=project(...p);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function ground(x,y,w,h,c,z=0){face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c);}
    function box(x,y,w,h,z,colors,base=0) {
      const X=x+w,Y=y+h,Z=base+z;
      if(!flatView){
        face([[x,Y,base],[X,Y,base],[X,Y,Z],[x,Y,Z]],colors[1]);
        face([[X,y,base],[X,Y,base],[X,Y,Z],[X,y,Z]],colors[2]);
      }
      ground(x,y,w,h,colors[0],Z);
    }
    function polyAt(x,y,s,z,poly,c) {face(poly.map(([u,v])=>[x+s*u,y+s*v,z]),c);}
    function disk(x,y,r,z,c){polyAt(x,y,r,z,loop,c);}
    function eyes(x,y,z,type){
      polyAt(x,y,.11,z,star,"#ffdc64");
      if(type)polyAt(x+.24,y,.098,z,gear,"#ffdc64");
    }
    const light=dusk?"#ffe28a":"#e7f5e8";
    const concrete=["#e3d8bd","#b19c83","#7f766e"],glass=["#86c8d6","#44829a","#375d7e"],blue=["#7ccdef","#4394ce","#244b83"],brass=["#ffe17a","#c58548","#9b5d48"];
    ground(0,0,f.w,f.h,["star_park","stadium"].includes(kind)?"#5e9c62":"#9ba39b");
    ground(.045,.045,f.w-.09,f.h-.09,["star_park","stadium"].includes(kind)?"#87b971":"#d5c9af");
    switch(kind){
      case "stadium": {
        const edge=["#d9dfd6","#8ab3bb","#557989"];
        box(.12,.11,2.76,.17,.23,edge); box(.12,.28,.4,1.39,.38,edge);
        box(2.48,.28,.4,1.39,.38,edge);
        ground(.52,.28,1.96,1.39,"#437e55");
        for(let x=.56;x<2.4;x+=.4)ground(x,.32,.20,1.32,"#61a271");
        ground(.62,.40,1.75,.037,"#e4f3d9");
        ground(.62,1.54,1.75,.037,"#e4f3d9");
        ground(.62,.40,.035,1.16,"#e4f3d9");
        ground(2.34,.4,.035,1.16,"#e4f3d9");
        ground(1.475,.4,.047,1.16,"#e4f3d9");
        disk(1.5,.98,.246,.001,"#d8f2d9");disk(1.5,.98,.206,.002,"#62a574");
        for(let u=.2;u<2.8;u+=.17)ground(u,1.64,.09,.13,"#799bb8",.31);
        box(.12,1.70,2.76,.16,.29,edge);
        for(const [x,y] of [[.25,.23],[2.64,1.6]]){
          box(x,y,.054,.054,.83,glass);box(x-.1,y,.24,.1,.10,[light,"#9aa9af","#6d8293"],.76);
        }
        break;
      }
      case "mall":
        box(.17,.16,1.65,1.42,.41,concrete);
        box(.30,.19,1.35,.21,.16,glass,.41);
        ground(.38,.55,1.19,.65,"#bb9d86",.413);
        box(.78,.60,.39,.44,.16,glass,.414);
        for(let x=.23;x<1.76;x+=.22)box(x,1.48,.14,.18,.08,[light,"#f0be79","#b9755f"],.18);
        box(.58,1.59,.79,.20,.16,["#e78c7b","#b1565e","#903f5c"],.29);
        for(let x=.17;x<1.78;x+=.4)ground(x,1.78,.22,.045,"#fbefcc");
        break;
      case "airport":{
        ground(.12,.39,4.76,1.13,"#495565");
        ground(.15,.47,4.70,.03,light);
        ground(.15,1.41,4.70,.03,light);
        for(let x=.22;x<4.8;x+=.42)ground(x,.915,.24,.042,light);
        for(let k=0;k<4;k++) {
          ground(.24,.58+k*.22,.25,.052,"#eaf3da");
          ground(4.54,.58+k*.22,.25,.052,"#eaf3da");
        }
        ground(3.35,1.52,.44,1.25,"#697c88");
        ground(2.18,1.86,2.3,.91,"#697c88");
        box(.31,1.92,1.77,.71,.42,glass);
        for(let j=0;j<5;j++)box(.46+j*.30,1.86,.18,.12,.058,[light,"#cad1c8","#8ea2a6"],.41);
        box(4.42,1.91,.18,.18,.67,concrete);box(4.34,1.83,.34,.35,.13,blue,.67);
        const plane=[[0,-.43],[.09,-.15],[.38,.12],[.38,.20],[.10,.12],[.08,.31],[.18,.4],[.18,.45],[0,.40],[-.18,.45],[-.18,.4],[-.08,.31],[-.1,.12],[-.38,.20],[-.38,.12],[-.09,-.15]];
        polyAt(2.85,2.32,.88,.017,plane,"#243446");
        polyAt(2.80,2.26,.88,.063,plane,"#fff5d7");
        ground(2.77,2.16,.065,.31,"#68a5c2",.065);
        break;
      }
      case "aobee_statue":
        box(.13,.14,.74,.72,.11,concrete);
        disk(.5,.5,.34,.12,"#8bd2e8");
        if(flatView){
          disk(.5,.49,.31,.20,"#3c9dd8");disk(.51,.58,.21,.205,"#fff3da");
          disk(.38,.48,.085,.21,"#183e75");disk(.63,.48,.085,.21,"#183e75");eyes(.38,.48,.215,true);
          polyAt(.51,.27,.15,.22,star,"#ffdb69");
        }else{
          // A blue head, gold star and gear eyes, cream muzzle, and tiny bow are readable from close zoom.
          const p=(u,z)=>[.5+u,.76,z];
          face([p(-.31,.23),p(-.34,.49),p(-.27,.62),p(-.16,.55),p(.20,.55),p(.31,.64),p(.36,.55),p(.32,.21)],"#398ed3");
          face([p(-.23,.25),p(-.24,.41),p(.20,.41),p(.24,.25),p(.13,.22),p(-.14,.22)],"#fff2d2");
          for(const u of [-.13,.13])face([p(u-.053,.41),p(u-.05,.51),p(u+.052,.51),p(u+.05,.41)],"#21446d");
          face(star.map(([u,v])=>p(u*.15,.61-v*.145)),"#ffe073");
          face(star.map(([u,v])=>p(u*.046-.13,.46-v*.048)),"#ffe073");
          face(Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,r=i%3===0?.7:1;return p(.13+Math.cos(a)*.046*r,.46+Math.sin(a)*.048*r);}),"#ffe073");
          face([p(-.12,.16),p(-.09,.22),p(0,.19),p(.10,.22),p(.13,.16),p(.03,.17)],"#60d3ef");
        }
        break;
      case "aobee_tower":
        box(.16,.16,1.68,1.67,.13,concrete);
        box(.62,.61,.77,.78,.21,blue,.13);
        box(.81,.81,.39,.41,1.08,glass,.34);
        if(!flatView)for(let z=.44;z<1.4;z+=.13)box(.79,.79,.43,.45,.035,blue,z);
        box(.55,.55,.91,.91,.28,blue,1.39);
        box(.62,.62,.76,.76,.11,glass,1.63);
        box(.95,.95,.1,.1,.21,brass,1.72);
        polyAt(1.0,1.0,.26,1.93,star,"#ffdb69");
        break;
      case "star_park":
        polyAt(1,1,.79,.007,star,"#f7db89");
        polyAt(1,1,.65,.010,star,"#3d885e");
        polyAt(1,1,.46,.013,star,"#7fc276");
        disk(1,1,.23,.018,"#bad6c2");disk(1,1,.171,.031,"#61c3ce");
        polyAt(1,1,.1,.050,star,light);
        for(const [x,y] of [[.26,.29],[1.73,.31],[.24,1.76],[1.74,1.72]]) {
          disk(x+.04,y+.05,.145,0,"#437756");
          box(x-.025,y-.025,.05,.05,.13,concrete);
          disk(x,y,.128,.13,"#3b8e64");disk(x-.018,y-.024,.090,.20,"#a6d187");
        }
        break;
    }
  }
  function drawIso(ctx,tile,x,y,q) {
    const f=lookup(tile?.t);
    if(!f)return false;
    const last=tile.landmarkOrigin+(f.h-1)*q.N+f.w-1;
    if(q.index===last) {
      const hw=q.halfW,hh=q.halfH;
      model(ctx,tile.t,(u,v,z=0)=>[Math.round(x+(u-v-f.w+f.h)*hw),Math.round(y+(u+v-f.w-f.h+1)*hh-z*hw)],false,q.dusk);
    }
    return true;
  }
  // Build one pixel-art plate per facility/lighting combination at a fixed density.
  // Reuse it for all plots of that facility, at any zoom, with no full-footprint repaint per tile.
  const plates=new Map(), plateSize=48;
  function drawClassic(ctx,tile,X,Y,s,index,N,dusk) {
    const f=lookup(tile?.t);
    if(!f)return false;
    const rel=index-tile.landmarkOrigin,dx=rel%N,dy=Math.floor(rel/N);
    if(root.document&&ctx.drawImage){
      const key=tile.t+":"+!!dusk;
      let plate=plates.get(key);
      if(!plate){
        plate=root.document.createElement("canvas");plate.width=f.w*plateSize;plate.height=f.h*plateSize;
        const c=plate.getContext("2d");
        if(c){
          model(c,tile.t,(u,v)=>[u*plateSize,v*plateSize],true,dusk);
          plates.set(key,plate);
        }else plate=null;
      }
      if(plate){
        ctx.drawImage(plate,dx*plateSize,dy*plateSize,plateSize,plateSize,X,Y,Math.ceil(s),Math.ceil(s));
        return true;
      }
    }
    ctx.save();ctx.beginPath();ctx.rect(X,Y,s,s);ctx.clip();
    model(ctx,tile.t,(u,v)=>[X+(u-dx)*s,Y+(v-dy)*s],true,dusk);
    ctx.restore();
    return true;
  }
  const defs=Object.freeze(Object.fromEntries(keys.map(k=>[k,Object.freeze([catalog[k].name,catalog[k].price])])));
  const icons=Object.freeze(Object.fromEntries(keys.map(k=>[k,catalog[k].icon])));
  const unlocks=Object.freeze(Object.fromEntries(keys.map(k=>[k,catalog[k].pop])));
  const api=Object.freeze({catalog,keys,defs,icons,unlocks,footprint,plan,apply,valid,effect,drawIso,drawClassic});
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.AobeeCityLandmarks=api;
})(typeof window!=="undefined"?window:globalThis);
