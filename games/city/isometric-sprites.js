/* AOBEE CITY — original dimetric pixel landmarks. This renderer never mutates tiles. */
(function(global){
'use strict';
const zones=new Set(['r','c','i']);
const services=new Set(['plant','park','water','police','fire','school','hospital','shelter','station','leisure','aquarium','museum','golf','tree','forest']);
const P={
 cement:['#d8c9af','#b49d86','#786d72'],
 terra:['#d37e60','#aa514b','#773d49'],
 brick:['#bd8266','#a45d55','#6d424b'],
 navy:['#8bafd2','#5b7c9e','#405675'],
 glass:['#aee4df','#5aa4ab','#3e6f8e'],
 blue:['#6994b4','#497491','#315567'],
 zinc:['#b9c2bd','#808f93','#535f6f'],
 sand:['#dfc586','#b3946f','#7c6870'],
 gold:['#ecca79','#c3995c','#806d60'],
 smoke:['#b6a2a0','#886b74','#5a5366'],
 forest:['#8cc071','#4b8e64','#306b5e'],
 spruce:['#68a678','#347e65','#285e5b'],
 stone:['#b6cac4','#7d9997','#5b7480'],
 pool:['#7cd6db','#4d9ca9','#36748e'],
 red:['#df846d','#ab514e','#784049'],
 cream:['#f6e2ba','#d7aa81','#97766c'],
 lilac:['#d7b6c8','#ac829e','#746388'],
 mint:['#b5d0ad','#86a98e','#587e7e'],
 petrol:['#83b3ba','#5d8995','#365c71'],
};
const industrialChimneys=[
 [[-.38,-.36,.61],[-.20,-.37,.84]],
 [[-.36,-.33,.73],[-.18,-.35,.96]],
 [[-.38,-.33,.57],[.27,-.33,.91]],
 [[-.37,-.36,.66],[-.19,-.37,1.02]]
];
function variant(seed,index=0){
 const n=Number.isFinite(seed)?seed|0:index|0;
 return (Math.imul(n^(n>>>7),0x45d9f3b)>>>16)&3;
}
function smokeSources(tile,seed,index){
 if(tile?.t==='plant')return [[-.39,-.37,.95],[-.21,-.35,.68]];
 return tile?.t==='i'&&tile.l>=2?industrialChimneys[variant(seed,index)].slice(0,tile.l>=3?2:1):[];
}
function drawTile(ctx,tile,x,y,view){
 const type=tile?.t;
 if(!zones.has(type)&&!services.has(type))return false;
 const hw=view.halfW,hh=view.halfH;
 if(!(hw>0&&hh>0))return false;
 const level=Math.max(0,Math.min(3,tile.l|0));
 const seed=Number.isFinite(view.seed)?Math.abs(view.seed|0):((view.index|0)*1597334677)>>>0;
 const v=variant(view.seed,view.index);
 const dark=!!view.dusk, lit=dark?'#fff2ae':'#d8f4ef';
 const tiny=hw<11, detail=!!view.detail&&hw>=17;
 const pt=(u,v,z=0)=>[Math.round(x+(u-v)*hw),Math.round(y+(u+v)*hh-z*hw)];
 function fill(points,color){
  ctx.fillStyle=color;ctx.beginPath();
  points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
  ctx.closePath();ctx.fill();
 }
 function face(points,color){fill(points.map(p=>pt(...p)),color)}
 function flat(u,v,w,d,c,z=0){face([[u,v,z],[u+w,v,z],[u+w,v+d,z],[u,v+d,z]],c)}
 function wire(u,v,z0,z1,color){
  const a=pt(u,v,z0), b=pt(u,v,z1);
  ctx.fillStyle=color;ctx.fillRect(a[0],Math.min(a[1],b[1]),Math.max(1,Math.round(hw*.045)),Math.max(1,Math.abs(a[1]-b[1])));
 }
 function box(u,v,w,d,h,p,z=0){
  const H=z+h,U=u+w,V=v+d;
  face([[u,V,z],[U,V,z],[U,V,H],[u,V,H]],p[1]);
  face([[U,v,z],[U,V,z],[U,V,H],[U,v,H]],p[2]);
  flat(u,v,w,d,p[0],H);
 }
 function trim(u,v,w,d,h,p,z=0){
  box(u,v,w,d,h,p,z);box(u-.025,v-.025,w+.05,d+.05,.045,p,z+h);
 }
 function shadow(u,v,w,d){
  if(detail&&!dark)flat(u+.14,v+.20,Math.min(w,.57),Math.min(d,.57),'#223b3e23');
  flat(u+.07,v+.12,w,d,'#27383e48');
 }
 function windows(u,v,w,d,h,cols,rows,style='two',z=0){
  if(tiny||rows===0)return;
  const W=w/(cols+.7),D=d/(cols+.7),H=(h-.13)/rows;
  for(let j=0;j<rows;j++){
   const lo=z+.105+j*H,hi=lo+H*.56;
   for(let k=0;k<cols;k++){
    const fx=u+W*(k+.38),fy=v+D*(k+.37);
    const on=(seed+j*5+k*7)%6<=2;
    const A=style==='dark'?(on&&dark?lit:detail&&!dark?'#579aa8':'#4e626e'):(on?lit:'#608ca1');
    const B=style==='dark'?(on&&dark?lit:detail&&!dark?'#3d7f93':'#314d63'):(on?dark?lit:'#a1d1cd':'#4c738c');
    face([[fx,v+d,lo],[fx+W*.54,v+d,lo],[fx+W*.54,v+d,hi],[fx,v+d,hi]],A);
    face([[u+w,fy,lo],[u+w,fy+D*.53,lo],[u+w,fy+D*.53,hi],[u+w,fy,hi]],B);
   }
  }
 }
 function grille(u,v,w,d,h){
  if(tiny)return;
  for(let j=0;j<3;j++){
   const a=u+.035+j*w/3,b=Math.min(a+w*.17,u+w);
   face([[a,v+d,.045],[b,v+d,.045],[b,v+d,h],[a,v+d,h]],'#46556b');
  }
 }
 function dia(u,v,r,color,z=0){face([[u-r,v,z],[u,v-r,z],[u+r,v,z],[u,v+r,z]],color)}
 function circleBed(u,v,r,p,z=0,h=.05){
  const points=[[u-r*.72,v-r],[u+r*.72,v-r],[u+r,v-r*.72],[u+r,v+r*.72],[u+r*.72,v+r],[u-r*.72,v+r],[u-r,v+r*.72],[u-r,v-r*.72]];
  for(let i=2;i<=6;i++){const a=points[i],b=points[(i+1)%8];
   face([[...a,z],[...b,z],[...b,z+h],[...a,z+h]],i>=5?p[1]:p[2]);
  }
  face(points.map(q=>[...q,z+h]),p[0]);
 }
 function conifer(u,v,s=1,deciduous=false){
  shadow(u-.07*s,v-.07*s,.15*s,.15*s);
  box(u-.026*s,v-.026*s,.052*s,.052*s,.21*s,['#a37b5f','#86634f','#5e5352']);
  if(deciduous){
   circleBed(u,v,.143*s,[P.forest[0],P.forest[1],P.forest[2]],.19*s,.14*s);
   dia(u-.04*s,v-.035*s,.112*s,'#a9cb73',.36*s);
  }else{
   for(let j=0;j<3;j++){
    const a=(.17-j*.035)*s,z=(.13+j*.095)*s;
    face([[u-a,v,z],[u,v+a,z],[u,v,z+.19*s]],j===2?'#80b68a':P.spruce[1]);
    face([[u,v+a,z],[u+a,v,z],[u,v,z+.19*s]],P.spruce[2]);
    face([[u+a,v,z],[u,v-a,z],[u,v,z+.19*s]],P.spruce[1]);
    face([[u,v-a,z],[u-a,v,z],[u,v,z+.19*s]],P.spruce[0]);
   }
  }
 }
 function hut(u,v,w,d,wall,roof,h=.23,roofType=0){
  shadow(u,v,w,d);box(u,v,w,d,h,wall);
  const a=u-.028,b=u+w+.028,c=v-.028,e=v+d+.028,V=(c+e)/2,U=(a+b)/2,H=h+.155;
  if(roofType===1){
   face([[a,c,h],[b,c,h],[U,c+.08,H]],roof[0]);
   face([[a,c,h],[a,e,h],[U,e-.08,H],[U,c+.08,H]],roof[1]);
   face([[a,e,h],[b,e,h],[U,e-.08,H]],roof[1]);
   face([[b,c,h],[b,e,h],[U,e-.08,H],[U,c+.08,H]],roof[2]);
  }else if(roofType===2){
   trim(a,c,b-a,e-c,.045,roof,h);
   box(a+.07,c+.07,.14,.13,.045,P.pool,h+.089);
  }else{
   face([[a,c,h],[b,c,h],[b,V,H],[a,V,H]],roof[0]);
   face([[a,V,H],[b,V,H],[b,e,h],[a,e,h]],roof[1]);
   face([[b,c,h],[b,V,H],[b,e,h]],roof[2]);
  }
  windows(u,v,w,d,h,2,1,'dark');
  if(detail){
   const door=u+w*.43;
   face([[door,e-.028,.012],[door+w*.22,e-.028,.012],[door+w*.22,e-.028,h*.52],[door,e-.028,h*.52]],dark?'#efb875':'#785b55');
   flat(door-.035,e-.027,w*.22+.065,.074,'#d9c7a4',.029);
   flat(u+w*.17,v+d*.44,.078,.106,'#f2d9a3',H+.012);
  }
 }
 function plaza(c='#a2a18a'){flat(-.44,-.44,.88,.88,c);flat(-.4,-.4,.80,.80,'#c6c3a3')}
 function path(u,v,w,d,c='#ccc19c'){flat(u,v,w,d,c)}
 function chimney(u,v,h,color=P.smoke){
  box(u,v,.102,.105,h,color);box(u-.015,v-.015,.13,.135,.035,color,h);
  flat(u+.015,v+.016,.073,.073,'#454f60',h+.035);
 }
 function badge(u,v,w,z,shape,color='#fff1d1'){
  // Badge is painted directly on the south face, not floating above the building.
  const a=u+w*.5,r=w*.17;
  if(shape==='cross'){
   face([[a-r,v,z],[a+r,v,z],[a+r,v,z+.052],[a-r,v,z+.052]],color);
   face([[a-r*.33,v,z-.048],[a+r*.33,v,z-.048],[a+r*.33,v,z+.1],[a-r*.33,v,z+.1]],color);
  }else if(shape==='shield'){
   face([[a-r,v,z+.12],[a+r,v,z+.12],[a+r*.86,v,z+.041],[a,v,z-.028],[a-r*.86,v,z+.041]],color);
   face([[a-r*.44,v,z+.09],[a+r*.44,v,z+.09],[a+r*.35,v,z+.043],[a,v,z+.008],[a-r*.35,v,z+.043]],'#48739b');
  }
 }
 function flagpole(u,v,h,z,color){
  wire(u,v,z,z+h,'#eef0d9');
  face([[u,v,z+h],[u+.185,v,z+h-.025],[u+.02,v,z+h-.105]],color);
 }
 function padmark(u,v,r,c){dia(u,v,r,c);dia(u,v,r*.43,'#789474')}
 function reserved(){
  // Reserved zones are kept muted so empty lots still read as unbuilt.
  const c=type==='r'?'#b8d083':type==='c'?'#83c2c4':'#d4b497';
  flat(-.35,-.35,.7,.7,c);flat(-.285,-.285,.57,.57,'#a2a989');
  for(let i=0;i<3;i++)flat(-.23+i*.17,-.14,.10,.30,c);
 }
 if(zones.has(type)&&!level){reserved();return true}

 function districtPlus(){
  // Wide facade bands and distinct roof silhouettes are readable at normal phone zoom.
  const boulevard='#d4c6aa', masonry='#e3bb96', garden='#76a775';
  const warm=['#dc9573','#b290c1','#74b9a5','#dfaf6e'][v];
  const light=dark?'#ffda84':'#bbeaf0', shade=dark?'#456783':'#62a4bb';
  function glassBlock(u,a,w,d,height,z=0){
   const end=a+d,U=u+w,H=z+height;
   box(u,a,w,d,height,['#abd9e0','#45829b','#235470'],z);
   face([[u+.03,end,z+.08],[U-.035,end,z+.08],[U-.035,end,H-.07],[u+.03,end,H-.07]],shade);
   face([[U,a+.04,z+.08],[U,end-.035,z+.08],[U,end-.035,H-.07],[U,a+.04,H-.07]],dark?'#375873':'#447e9c');
   const floors=Math.min(hw<10?3:5,Math.max(1,Math.floor(height/.17)));
   for(let k=0;k<floors;k++){
    const zz=z+.17+(height-.19)*k/floors;
    const ll=Math.min(zz+.06,H-.035);
    if(ll<=zz)continue;
    face([[u+.04,end,zz],[U-.04,end,zz],[U-.04,end,ll],[u+.04,end,ll]],dark&&((seed+k)%4===2)?'#547088':light);
    if(hw>=12)face([[U,a+.04,zz],[U,end-.04,zz],[U,end-.04,ll],[U,a+.04,ll]],dark?'#778d8e':'#76b4c4');
   }
   box(u-.018,a-.018,w+.036,d+.036,.068,['#dbede4','#91bbc3','#557d8e'],H);
  }
  if(type==='r'){
   const roofs=[['#f0ae79','#c97455','#935044'],['#db9ab0','#ae6789','#784a70'],['#97c1b1','#619d90','#407673'],['#f0c584','#c5905c','#966853']];
   flat(-.46,-.46,.92,.92,garden);
   flat(-.44,.15,.88,.14,boulevard);
   if(level===1){
    for(let n=0;n<2;n++){
     const u=n===0?-.39:.035, vv=n===0?-.32:-.16;
     hut(u,vv,.34,.36,n?P.cream:P.cement,roofs[(v+n)%4],.21+n*.09,1);
    }
    if(hw>=10)conifer(.31,.34,.57,true);
   }else{
    const h=level===3?1.17+v*.10:.53+v*.055;
    const walls=[masonry,'#c98265','#96625a'];
    shadow(-.41,-.31,.81,.66);box(-.4,-.33,.77,.61,.16,P.cement);
    const deck=level===3?.58:.69;
    box(-.37,-.31,deck,.48,h,walls,.16);
    for(let k=1;k<=(level===3?4:2);k++){
     const z=.19+(h-.15)*k/(level===3?5:3);
     box(-.38,.165,deck+.022,.105,.065,['#f8d29e','#f0b68c','#b27964'],z);
    }
    if(level===3){
     box(-.37,-.33,.40,.35,.19,roofs[v],h+.16);
     flat(-.32,-.28,.23,.20,'#81aa7c',h+.36);
     box(.216,-.24,.14,.41,.50,roofs[(v+1)%4],.16);
    }else box(-.39,-.335,deck+.04,.52,.11,roofs[v],h+.16);
   }
   return true;
  }
  if(type==='c'){
   flat(-.48,-.46,.96,.92,boulevard);
   shadow(-.38,-.34,.72,.68);
   if(level===1){
    glassBlock(-.37,-.28,.73,.46,.37);
    box(-.42,.135,.84,.22,.10,[warm,warm,'#4d637a'],.275);
    if(hw>=10)for(let i=0;i<4;i++)flat(-.38+.20*i,.143,.085,.198,'#fff2d4',.379);
    box(-.26,-.21,.28,.17,.075,['#b2d5a3','#83a47b','#5f8778'],.44);
   }else if(level===2){
    box(-.43,-.34,.84,.68,.22,[warm,'#b17d76','#766575']);
    glassBlock(-.35,-.32,.60,.53,.54+v*.055,.22);
    box(.19,-.28,.18,.44,.29,['#dcc68a','#b69c6f','#827569'],.22);
    flat(-.35,.29,.69,.11,'#fff0c6',.224);
   }else{
    box(-.44,-.37,.83,.72,.25,[warm,'#b08880','#785e70']);
    const low=.56+v*.07, mid=.48+(v%2)*.14, top=.47+(v===1?.13:0);
    glassBlock(-.39,-.34,.73,.62,low,.25);
    glassBlock(-.33,-.33,.56,.49,mid,.316+low);
    glassBlock(-.26,-.30,.39,.36,top,.382+low+mid);
    if(v===1||v===3)wire(-.069,-.11,.452+low+mid+top,.63+low+mid+top,'#d7edf2');
   }
   return true;
  }
  if(type==='i'){
   flat(-.47,-.47,.94,.94,'#a79c80');
   const h=.24+level*.067;
   box(-.4,-.29,.74,.56,h,['#c9a188','#a76455','#6c5557']);
   for(let row=0;row<(level===3?3:2);row++){
    const u=-.405+row*(level===3?.25:.375),w=level===3?.247:.37;
    face([[u,-.30,h],[u+w,-.30,h+.17],[u+w,.28,h+.17],[u,.28,h]],row%2?'#e0b58a':'#eed1a2');
    face([[u,.28,h],[u+w,.28,h],[u+w,.28,h+.17]],row%2?'#957567':'#b6876d');
   }
   for(const [u,a,height] of smokeSources(tile,view.seed,view.index))chimney(u,a,height,['#e9c5a6','#ad7562','#725666']);
   circleBed(.28,.32,level===3?.135:.092,['#bfd2d0','#869eaa','#526a7b'],.02,level===3?.30:.15);
   return true;
  }
  if(type==='park'){
   flat(-.49,-.49,.98,.98,'#5b976e');flat(-.16,-.48,.32,.96,boulevard);flat(-.48,-.16,.96,.32,boulevard);
   circleBed(0,0,.21,['#e0debb','#aeaa93','#708b89'],0,.09);
   circleBed(0,0,.151,['#8fe0e9','#5fbbc9','#427e9a'],.09,.032);
   if(hw>=9)wire(0,0,.13,.34,'#e6fcf6');
   for(const [u,a] of [[-.31,-.31],[.31,-.31],[-.31,.31]])conifer(u,a,.82,true);
   return true;
  }
  return false;
 }
 if(view.detail && districtPlus())return true;
 if(type==='r'){
  path(-.34,.18,.72,.16,'#c6bc91');
  const q=[P.cream,P.cement,P.mint,P.lilac][v];
  if(level===1){
   if(v===1){hut(-.37,-.28,.34,.32,q,P.terra,.22);hut(.05,-.07,.30,.30,P.sand,P.navy,.18,1)}
   else {const roofs=[P.terra,P.navy,P.spruce,P.petrol];hut(-.30,-.29,.55,.46,q,roofs[v],v===2?.29:.23,v===2?1:v===3?2:0);conifer(.31,.24,.62,v===0)}
  }else if(level===2){
   shadow(-.34,-.29,.64,.6);
   const h=[.61,.69,.53,.77][v], d=[.52,.51,.46,.55][v];
   trim(-.34,-.29,.38,d,h,q);windows(-.34,-.29,.38,d,h,2,3);
   trim(.09,-.22,.29,.45,v===3?.50:.39,v===1?P.sand:P.stone);windows(.09,-.22,.29,.45,v===3?.50:.39,1,2);
   if(v===2)box(-.27,-.25,.18,.29,.063,P.spruce,h+.058);
   else if(!tiny)box(-.28,-.24,.14,.19,.045,v===3?P.forest:P.zinc,h+.06);
   conifer(.31,.32,.5,v===1);
   if(detail){
    for(let i=0;i<2;i++)flat(-.31+i*.139,-.253,.096,.11,i?'#9fc482':'#cfd6b7',h+.06);
    for(let i=0;i<3;i++)flat(-.31+.19*i,.32,.10,.12,i%2?'#97b56c':'#c29288',.025);
   }
  }else{
   shadow(-.33,-.34,.72,.68);trim(-.34,-.29,.64,.60,.18,P.cement);
   const h=[1.19,1.43,1.27,1.59][v], w=[.48,.41,.46,.41][v];
   trim(-.28,-.27,w,.46,h,q,.18);windows(-.28,-.27,w,.46,h,3,6,'two',.18);
   if(v===3){trim(.13,-.21,.22,.36,.80,P.lilac,.18);windows(.13,-.21,.22,.36,.80,2,4,'two',.18)}
   else trim(-.18,-.21,.28,.26,.15,v===1?P.forest:P.zinc,h+.24);
   if(v===2)flagpole(-.03,-.09,.22,h+.39,'#f4a877');
   if(detail){
    face([[-.26,.192,.21],[-.03,.192,.21],[-.03,.192,.30],[-.26,.192,.30]],dark?'#ffdb9a':'#a7bbb6');
    flat(-.235,-.12,.095,.13,'#d8dfc4',h+.407);
   }
   if(!tiny)conifer(.30,.29,.5,true);
  }
 }else if(type==='c'){
  plaza('#829491');
  const awning=['#d76963','#b475a8','#54aaa0','#d7a354'][v];
  if(level===1){
   const h=[.33,.36,.29,.40][v],q=[P.stone,P.cream,P.mint,P.brick][v];
   shadow(-.32,-.26,.66,.50);trim(-.32,-.26,.66,.50,h,q);
   if(v===2){trim(-.28,-.22,.38,.19,.07,P.pool,h+.05);box(-.10,.19,.37,.11,.07,[awning,'#eee2bb','#758289'],.21);}
   else {
    box(-.33,.19,.67,.11,.07,[awning,'#eee2bb','#758289'],.21);
    if(!tiny)for(let j=0;j<4;j++)flat(-.32+j*.17,.19,.075,.11,'#fff1cf',.281);
   }
   windows(-.32,-.26,.66,.50,.24,3,1);
   if(detail){
    const sign=dark?'#ffd276':['#ffcfac','#fff4d9','#b7f1d4','#fff1b0'][v];
    face([[-.28,.261,.13],[.22,.261,.13],[.22,.261,.205],[-.28,.261,.205]],sign);
    for(let i=0;i<3;i++){
     box(-.24+i*.16,.28,.07,.06,.041,[sign,'#af806d','#786b69']);
    }
    flat(-.31,.37,.59,.05,'#e5d7b2',.014);
   }
  }else if(level===2){
   const h=[.59,.70,.64,.85][v],q=[P.navy,P.brick,P.petrol,P.lilac][v];
   shadow(-.36,-.34,.71,.64);trim(-.34,-.30,.68,.56,h,q);
   windows(-.34,-.30,.68,.56,h,3,v===3?4:3);
   trim(-.27,-.23,v===2?.52:.36,.24,.12,v===2?P.forest:P.stone,h+.05);
   box(.26,-.12,.09,.33,.16,P.gold,.19);
   if(detail){
    flat(-.22,.06,.30,.13,'#5f8b81',h+.049);
    for(let i=0;i<3;i++)flat(-.208+i*.091,.071,.071,.083,'#b2cdb8',h+.051);
    face([[-.26,.262,.063],[.20,.262,.063],[.20,.262,.20],[-.26,.262,.20]],dark?'#e6b971':'#83a9a6');
    face([[-.045,.263,.065],[-.01,.263,.065],[-.01,.263,.21],[-.045,.263,.21]],'#667c7c');
   }
  }else{
   shadow(-.36,-.34,.72,.66);trim(-.37,-.31,.7,.61,.23,P.stone);
   const h=[1.74,1.92,1.57,1.43][v], q=[P.glass,P.blue,P.petrol,P.lilac][v];
   const w=v===3?.41:.48,d=v===1?.41:.47;
   trim(-.29,-.29,w,d,h,q,.23);windows(-.29,-.29,w,d,h,3,8,'dark',.23);
   trim(-.235,-.245,w-.1,d-.11,.09,P.stone,h+.28);
   if(detail){
    const shine=dark?'#ffe4a1':'#bce5df';
    for(let j=1;j<=3;j++){
     const lo=.26+h*j*.225,hi=lo+.032;
     face([[-.285,-.286+d,lo],[-.302+w,-.286+d,lo],[-.302+w,-.286+d,hi],[-.285,-.286+d,hi]],shine);
    }
    flat(-.29,.23,.42,.095,dark?'#eabb71':'#d4c9a9',.24);
   }
   if(v<=1){box(-.13,-.13,.17,.17,.18,q,h+.42);wire(-.05,-.05,h+.6,h+.84,'#e9efe2');}
   else {const wing=v===3?1.15:.69;trim(.15,-.21,.20,.30,wing,P.navy,.23);windows(.15,-.21,.20,.30,wing,1,v===3?5:3,'two',.23)}
  }
 }else if(type==='i'){
  plaza('#918f86');shadow(-.34,-.28,.67,.58);
  const h=.18+.09*level+[0,.065,-.025,.035][v],q=[P.zinc,P.sand,P.brick,P.petrol][v];
  for(const [u,w,z] of smokeSources(tile,view.seed,view.index))chimney(u,w,z,P.smoke);
  box(-.35,-.24,.70,.51,h,q);
  const roofCount=v%2===0?level:Math.min(4,level+1);
  for(let j=0;j<roofCount;j++){
   const step=.64/roofCount,u=-.32+j*step,w=step-.015;
   const bump=v===2?.12:.07;
   face([[u,-.24,h],[u+w,-.24,h],[u+w,.27,h+bump],[u,.27,h+bump]],j%2?P.smoke[0]:q[0]);
   face([[u,.27,h],[u+w,.27,h],[u+w,.27,h+bump],[u,.27,h+bump]],P.smoke[1]);
  }
  grille(-.35,-.24,.70,.51,h*.68);
  if(detail){
   for(let i=0;i<2;i++){
    box(-.29+i*.17,.30,.125,.09,.058,[v%2?'#e3c790':'#a9c2be','#927b5c','#5e656a']);
   }
   for(let i=0;i<4;i++)flat(-.03+i*.062,.33,.031,.096,'#dfc27a',.009);
   flat(-.31,-.185,.53,.032,dark?'#d8a76a':'#dde5cc',h+.046);
  }
  if(level===3||v===2)circleBed(.29,.21,level===3?.135:.085,P.zinc,.04,level===3?.31:.12);
  if(level===1&&v!==2)circleBed(.22,.31,.095,P.zinc,.025,.08);
 }else if(type==='tree'||type==='forest'){
  conifer(-.18,-.19,.86,v===1);if(!tiny){conifer(.17,-.04,1,v===2);conifer(-.09,.24,.71,v===0)}
 }else if(type==='park'){
  path(-.4,-.059,.8,.118);path(-.059,-.4,.118,.8);
  circleBed(0,0,.16,P.stone,0,.08);circleBed(0,0,.121,P.pool,.08,.025);
  if(!tiny){wire(0,0,.105,.24,'#c9f1ef');flat(-.037,-.036,.076,.076,'#e6fbef',.16)}
  conifer(-.29,-.25,.59,true);conifer(.29,-.24,.66,v===1);conifer(-.26,.24,.65,v===2);
  if(detail){
   for(const side of [-1,1]){
    flat(.11*side-.064,.296,.128,.073,'#a56f60');
    for(let j=0;j<3;j++)flat(.11*side-.057+j*.039,.309,.033,.037,j%2?'#e7bc82':'#daa4a9',.02);
   }
   box(.23,.19,.125,.05,.052,['#dbbb8c','#a58b6e','#746857']);
  }
 }else if(type==='plant'){
  plaza('#999388');shadow(-.34,-.27,.69,.58);
  trim(-.37,-.18,.48,.50,.31,P.brick);grille(-.37,-.18,.48,.50,.23);
  chimney(-.39,-.37,.95,P.brick);chimney(-.21,-.35,.68,P.smoke);
  circleBed(.23,.05,.169,P.zinc,.02,.39);
  circleBed(.23,.05,.132,P.smoke,.4,.028);
 }else if(type==='water'){
  plaza('#879e99');shadow(-.23,-.24,.46,.46);
  for(const a of [-.18,.145])for(const b of [-.16,.145])box(a,b,.042,.042,.65,P.blue);
  box(-.21,-.20,.42,.4,.035,P.navy,.35);circleBed(0,0,.244,P.pool,.6,.32);
  circleBed(0,0,.19,P.pool,.92,.057);
 }else if(type==='police'||type==='fire'||type==='hospital'){
  plaza('#949a9b');
  const q=type==='fire'?P.red:type==='police'?P.navy:P.cement;
  shadow(-.32,-.25,.69,.61);trim(-.34,-.27,.66,.55,type==='hospital'?.57:.43,q);
  if(type==='fire'){
   grille(-.32,-.27,.61,.55,.27);trim(-.33,-.23,.16,.18,.26,P.zinc,.45);flagpole(-.24,-.14,.20,.72,'#e18466');
  }else{
   windows(-.34,-.27,.66,.55,type==='hospital'?.48:.33,2,type==='hospital'?2:1);
   if(type==='hospital'){box(-.33,.09,.44,.24,.12,P.stone,.11);badge(-.32,.33,.44,.245,'cross','#e25164');}
   else {badge(-.30,.28,.54,.27,'shield');flagpole(-.18,-.12,.30,.48,'#83b8ef');}
  }
 }else if(type==='school'){
  plaza('#a6a37b');hut(-.34,-.34,.65,.49,P.sand,P.terra,.30);
  box(-.07,-.09,.22,.32,.19,P.sand);flagpole(-.19,.31,.55,0,'#7aa9d5');
  path(.11,.25,.29,.12,'#e5c48d');
 }else if(type==='shelter'){
  plaza('#929d90');shadow(-.31,-.26,.65,.55);
  trim(-.34,-.28,.66,.56,.27,P.stone);box(-.24,.005,.49,.31,.17,P.navy);
  face([[-.14,.316,.065],[.14,.316,.065],[.14,.316,.14],[-.14,.316,.14]],'#364c5b');
  padmark(.33,.30,.10,'#edcf82');
 }else if(type==='station'){
  plaza('#8b928c');path(-.42,.21,.84,.19,'#d9c991');
  trim(-.37,-.29,.73,.42,.29,P.brick);windows(-.37,-.29,.73,.42,.27,3,1);
  for(const u of [-.33,.28])box(u,.20,.045,.052,.28,P.blue);
  box(-.37,.14,.74,.22,.055,P.navy,.26);
  if(!tiny)circleBed(-.06,-.26,.09,P.zinc,.31,.035);
 }else if(type==='leisure'){
  plaza('#9f9a8c');trim(-.36,-.27,.71,.54,.22,P.brick);
  trim(-.25,-.17,.49,.31,.12,P.gold,.26);
  for(let k=0;k<4;k++)box(-.28+.14*k,.275,.062,.028,.043,['#f6d398','#d79472','#a3565c'],.13);
  flagpole(-.2,-.1,.24,.42,'#e48dad');flagpole(.18,-.1,.22,.42,'#91d0d2');
 }else if(type==='aquarium'){
  plaza('#839b93');trim(-.35,-.24,.66,.5,.3,P.blue);windows(-.35,-.24,.66,.50,.28,3,1);
  circleBed(.02,-.02,.245,P.pool,.35,.18);
  dia(-.06,-.06,.17,'#a4e5e2',.54);
 }else if(type==='museum'){
  plaza('#a5a193');
  trim(-.37,-.27,.73,.59,.16,P.stone);
  for(let i=0;i<4;i++)box(-.31+.177*i,.235,.059,.065,.34,P.cement,.17);
  trim(-.37,-.27,.73,.56,.105,P.cement,.51);
  box(-.15,-.19,.29,.26,.14,P.gold,.66);
  dia(0,-.06,.22,'#f3d694',.82);
 }else if(type==='golf'){
  face([[-.40,-.35],[.11,-.40],[.37,-.13],[.40,.17],[.10,.37],[-.24,.22]],'#a4bd72');
  circleBed(.16,.06,.16,['#bed58b','#91ad71','#81a067'],0,.025);
  circleBed(-.16,.20,.095,['#dec38f','#af986b','#a68c69'],0,.012);
  dia(.18,.04,.036,'#47685a',.035);flagpole(.18,.04,.36,.034,'#ec8a62');
  conifer(-.27,-.28,.57);
 }
 return true;
}
global.AobeeCityIsoSprites=Object.freeze({drawTile,smokeSources});
})(window);

