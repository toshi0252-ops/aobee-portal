/* AOBEE CITY • isometric ground painter. World state is read-only here. */
(function () {
  'use strict';
  const ground = ['#758548','#7c8b4c','#84904f','#788b4e','#899551','#7c8d52'];
  const detailedGround = ['#7fa569','#83a86b','#87a96e','#7fa66b','#87a96e','#82a66c'];
  const detailedWoods = ['#558568','#568769','#598b6a','#538468'];
  const detailedSea = ['#337d9a','#347f9a','#37829d','#38849e','#337e99'];
  const woods = ['#658048','#587441','#6a8349','#627f48'];
  const groundSpeck = ['#657541','#9aa15d','#a0a067','#6e8048'];
  const shore = ['#a2a774','#b5aa77','#c6b980'];
  const sea = ['#3b7388','#437d91','#3b758d','#497f92','#3d7389'];
  const hill = ['#6d754d','#72764f','#777b55','#7b8055'];
  const paved = {
    r: ['#a4ab71','#7b925d'], c: ['#a5a7a0','#788784'],
    i: ['#9f9976','#897853'], plant: ['#a29d7d','#857b5f'],
    park: ['#9aac6e','#788e57'], water: ['#a6a89b','#7c8985'],
    police: ['#a7a59b','#7a8590'], fire: ['#a9a499','#928377'],
    school: ['#b0a485','#938475'], hospital: ['#b0ada2','#8b9692'],
    shelter: ['#aaa38d','#8b8b75'], station: ['#9c9a88','#7d796d'],
    leisure: ['#b0a884','#8b946a'], aquarium: ['#a8af9a','#7d9895'],
    museum: ['#b4a884','#968572'], golf: ['#9aaa67','#839354']
  };
  // Diamond edge midpoint order matches simulation adjacency N, E, S, W.
  const ux = [1,1,-1,-1], uy = [-1,1,1,-1];
  const corners = [0,1,2,3,0];
  const cornerX = [0,1,0,-1], cornerY = [-1,0,1,0];
  function diamond(ctx,x,y,w,h,fill){
    ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+w,y);
    ctx.lineTo(x,y+h);ctx.lineTo(x-w,y);ctx.closePath();ctx.fill();
  }
  function edge(ctx,x,y,w,h,dir,fill,lw,scale=1){
    const a=corners[dir],b=corners[dir+1];
    ctx.strokeStyle=fill;ctx.lineWidth=lw;ctx.beginPath();
    ctx.moveTo(x+w*cornerX[a]*scale,y+h*cornerY[a]*scale);
    ctx.lineTo(x+w*cornerX[b]*scale,y+h*cornerY[b]*scale);ctx.stroke();
  }
  function facet(ctx,x,y,w,h,fill,ax,ay,bx,by,cx,cy,dx,dy){
    ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(x+ax*w,y+ay*h);
    ctx.lineTo(x+bx*w,y+by*h);ctx.lineTo(x+cx*w,y+cy*h);
    if (dx!==undefined)ctx.lineTo(x+dx*w,y+dy*h);
    ctx.closePath();ctx.fill();
  }
  function piece(ctx,x,y,w,h,dir,half,lo,hi,fill){
    const X=ux[dir],Y=uy[dir],P=ux[(dir+1)&3],Q=uy[(dir+1)&3];
    facet(ctx,x,y,w,h,fill,
      X*lo+P*half,Y*lo+Q*half,X*hi+P*half,Y*hi+Q*half,
      X*hi-P*half,Y*hi-Q*half,X*lo-P*half,Y*lo-Q*half);
  }
  function band(ctx,x,y,w,h,dir,from,until,offset,fill,lw){
    const X=ux[dir],Y=uy[dir],P=ux[(dir+1)&3],Q=uy[(dir+1)&3];
    ctx.beginPath();ctx.moveTo(x+(X*from+P*offset)*w,y+(Y*from+Q*offset)*h);
    ctx.lineTo(x+(X*until+P*offset)*w,y+(Y*until+Q*offset)*h);
    ctx.strokeStyle=fill;ctx.lineWidth=lw;ctx.stroke();
  }
  function tessera(ctx,x,y,w,h,seed,palette,count){
    if(w<11)return;
    let a=seed>>>0;
    for(let i=0;i<count;i++){
      a=(Math.imul(a,1664525)+1013904223)>>>0;
      const fx=((a&255)/255-.5)*1.36,fy=(((a>>>8)&255)/255-.5)*.83;
      if(Math.abs(fx)+Math.abs(fy)>.83)continue;
      const size=1+((a>>>17)&1);
      ctx.fillStyle=palette[(a>>>20)%palette.length];ctx.fillRect(x+fx*w,y+fy*h,size,size);
    }
  }
  function road(ctx,x,y,w,h,adj,detail){
    let links=0;
    for(let d=0;d<4;d++)if(adj[d]==='road')links|=1<<d;
    if(!links)links=1|4;
    // Keep the street graph identical. Plus has broad light paving and cool tarmac.
    const curb=detail?'#d4cabc':'#aba895', asphalt=detail?'#3e4d62':'#515962';
    const shoulder=detail?.275:.214, lane=detail?.188:.163;
    for(let d=0;d<4;d++)if(links&(1<<d))piece(ctx,x,y,w,h,d,shoulder,detail?-.105:-.10,detail?.507:.506,curb);
    diamond(ctx,x,y,w*(detail?.55:.429),h*(detail?.55:.429),curb);
    for(let d=0;d<4;d++)if(links&(1<<d))piece(ctx,x,y,w,h,d,lane,-.08,.507,asphalt);
    diamond(ctx,x,y,w*(detail?.379:.329),h*(detail?.379:.329),asphalt);
    if(detail&&w>=8){
      // Parallel curb seams and broad pedestrian stripes model only the connected arms.
      const junction=(links&(links-1))!==0 && links!==5 && links!==10;
      for(let d=0;d<4;d++)if(links&(1<<d)){
        for(const side of [-1,1]){
          band(ctx,x,y,w,h,d,.24,.50,side*.234,'#ebe0cb',Math.max(.65,w*.032));
          band(ctx,x,y,w,h,d,.20,.50,side*.172,'#697b8c',Math.max(.55,w*.022));
        }
        if(junction){
          for(let j=-1;j<=1;j++)band(ctx,x,y,w,h,d,.28,.37,j*.085,'#e1ddc6',Math.max(1,w*.046));
        }else {
          band(ctx,x,y,w,h,d,.26,.45,0,'#e4c885',Math.max(.75,w*.042));
        }
      }
    }else if(w>=10){
      for(let d=0;d<4;d++)if(links&(1<<d))
        band(ctx,x,y,w,h,d,.28,.42,0,'#d6ba74',Math.max(1,w*.04));
      if(links===15){
        for(let d=0;d<4;d++)
          band(ctx,x,y,w,h,(d+1)&3,-.10,.10,-.287,'#aaa99a',Math.max(1,w*.035));
      }
    }
  }
  function rail(ctx,x,y,w,h,adj){
    let mask=0;
    for(let d=0;d<4;d++)if(adj[d]==='rail'||adj[d]==='station')mask|=1<<d;
    if(!mask)mask=1|4;
    for(let d=0;d<4;d++)if(mask&(1<<d))piece(ctx,x,y,w,h,d,.143,-.09,.507,'#625a50');
    diamond(ctx,x,y,w*.286,h*.286,'#625a50');
    for(let d=0;d<4;d++)if(mask&(1<<d)){
      const next=(d+1)&3;
      for(let slot=1;slot<=2;slot++)band(ctx,x,y,w,h,next,-.11,.11,-slot*.166,'#b39d77',Math.max(1,w*.074));
      band(ctx,x,y,w,h,d,.01,.512,-.084,'#d3d2c7',Math.max(1,w*.043));
      band(ctx,x,y,w,h,d,.01,.512,.084,'#d3d2c7',Math.max(1,w*.043));
    }
  }
  function panel(ctx,x,y,w,h,t,l,seed,adj){
    const p=paved[t]||paved.c;
    diamond(ctx,x,y,w*.84,h*.84,p[1]);
    diamond(ctx,x,y,w*.72,h*.72,p[0]);
    // The sidewalk is always drawn along street-facing edges; lot markings only for undeveloped zones.
    for(let d=0;d<4;d++)if(adj[d]==='road'||adj[d]==='rail')
      edge(ctx,x,y,w,h,d,'#c5bfaa',Math.max(1,w*.09),.96);
    if(!l&&(t==='r'||t==='c'||t==='i')&&w>=9){
      diamond(ctx,x,y,w*.43,h*.42,t==='r'?'#839958':t==='c'?'#8b9c9d':'#aa976a');
      for(let d=0;d<4;d++)edge(ctx,x,y,w,h,d,'#dbcda8',1,.55);
    }else if(t==='park'||t==='golf'){
      tessera(ctx,x,y,w,h,seed,groundSpeck,5);
    }
  }
  function drawTile(ctx,tile,x,y,view){
    const w=view.halfW,h=view.halfH,t=tile.t,adj=view.adjacent||[];
    const i=view.index|0,seed=(((view.seed|0)+1)*7919+i*2137)>>>0;
    if(t==='sea'){
      diamond(ctx,x,y,w+.24,h+.24,(view.detail?detailedSea:sea)[seed%sea.length]);
      const wave=(seed+(view.time||0)*2)*.12;
      if(w>=9){
        const fx=(seed%19)/30-.31,fy=Math.sin(wave)*.17;
        facet(ctx,x,y,w,h,(seed&1)?'#6095a0':'#538a9b',
          fx-.20,fy+.018,fx+.14,fy-.09,fx+.27,fy-.055,fx-.03,fy+.065);
        if(w>=19)facet(ctx,x,y,w,h,'#7ba4a8',-.26,.35,-.05,.26,.14,.21,.03,.32);
        if(view.detail&&w>=15){
          // Static fine ripples stay on the cached terrain layer, even while streets animate.
          band(ctx,x,y,w,h,1,-.10,.12,-.12,'#8ab7b8',Math.max(.55,w*.022));
          band(ctx,x,y,w,h,3,-.08,.10,.31,'#5695aa',Math.max(.55,w*.022));
        }
      }
      for(let d=0;d<4;d++)if(adj[d]&&adj[d]!=='sea'&&adj[d]!=='seawall'){
        edge(ctx,x,y,w,h,d,shore[(seed+d)%3],Math.max(1,w*.105),.986);
        if(w>=12)edge(ctx,x,y,w,h,d,'#80a4a2',Math.max(1,w*.052),.84);
      }
      return;
    }
    diamond(ctx,x,y,w+.24,h+.24,t==='hill'?hill[seed%hill.length]:
      t==='tree'?(view.detail?detailedWoods:woods)[seed%woods.length]:(view.detail?detailedGround:ground)[seed%ground.length]);
    if(t==='grass'||t==='tree'){
      if(view.detail) {
        if(w>=19&&((seed>>>11)%11)<3)
          tessera(ctx,x,y,w,h,seed,['#90a86b','#648655','#a8ad72'],4);
      }else tessera(ctx,x,y,w,h,seed,groundSpeck,t==='tree'?4:5);
    }else if(t==='hill'){
      // Shaded ridge compressed into the tile keeps the selection diamond truthful.
      facet(ctx,x,y,w,h,'#5b6349',-.98,0,0,.98,.45,.54,.17,-.41);
      facet(ctx,x,y,w,h,'#a1a174',-.98,0,-.13,-.82,.17,-.41,-.28,.27);
      facet(ctx,x,y,w,h,'#8a8d64',-.13,-.82,0,-.98,.91,-.08,.17,-.41);
      if(w>=15)facet(ctx,x,y,w,h,'#aead89',-.27,-.49,-.13,-.82,.19,-.48,-.02,-.45);
    }else if(t==='road'){
      road(ctx,x,y,w,h,adj,view.detail);
    }else if(t==='rail'){
      rail(ctx,x,y,w,h,adj);
    }else if(t==='seawall'){
      diamond(ctx,x,y,w*.8,h*.8,'#8c9277');
      let lanes=0;
      for(let d=0;d<4;d++)if(adj[d]==='sea'){
        lanes++;
        edge(ctx,x,y,w,h,d,'#536b69',Math.max(2,w*.21),.90);
        edge(ctx,x,y,w,h,d,'#aab2a6',Math.max(1,w*.12),.93);
        if(w>=14)edge(ctx,x,y,w,h,d,'#d7d4b8',Math.max(1,w*.042),.98);
      }
      if(!lanes)diamond(ctx,x,y,w*.58,h*.58,'#a7afa3');
    }else{
      panel(ctx,x,y,w,h,t,tile.l,seed,adj);
    }
  }
  window.AobeeCityIsoTerrain=Object.freeze({drawTile});
})();

