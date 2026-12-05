// Original dimensional city view. Coordinates are world tile edges; simulation is read-only here.
(function(g) {
  "use strict";
  const ratio = .85;
  const project = (iso, x, y, scale, ox=0, oy=0) => iso
    ? [ox+(x-y)*scale*ratio, oy+(x+y)*scale*ratio*.5]
    : [ox+x*scale, oy+y*scale];
  const unproject = (iso, x, y, scale, ox=0, oy=0) => {
    if (!iso) return [(x-ox)/scale,(y-oy)/scale];
    const horizontal=(x-ox)/(scale*ratio), vertical=(y-oy)/(scale*ratio*.5);
    return [(vertical+horizontal)/2,(vertical-horizontal)/2];
  };
  function diamond(c,x,y,hw,hh,fill,stroke) {
    c.beginPath();
    c.moveTo(x,y-hh); c.lineTo(x+hw,y); c.lineTo(x,y+hh); c.lineTo(x-hw,y);
    c.closePath();
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}
  }
  let terrainBuffer=null, terrainKey="", boxKey="", frames=[], frameCount=0;
  function visible(q) {
    const key=[q.N,q.w,q.h,q.ox,q.oy,q.scale].join(":");
    if(key===boxKey)return frames;
    boxKey=key;frames=[];
    const hw=q.scale*ratio,hh=hw*.5,widthPad=hw*1.25,verticalPad=Math.max(72,hw*2.8);
    // Draw by x+y so a nearer building correctly overlaps a farther roof.
    for(let row=0;row<=2*(q.N-1);row++){
      const first=Math.max(0,row-q.N+1),last=Math.min(row,q.N-1);
      for(let j=first;j<=last;j++){
        const k=row-j,x=q.ox+(j-k)*hw,y=q.oy+(row+1)*hh;
        if(x<-widthPad||x>q.w+widthPad||y<-hh*2||y>q.h+verticalPad)continue;
        frames.push({i:k*q.N+j,j,k,x,y,halfW:hw,halfH:hh});
      }
    }
    return frames;
  }
  const neighbors = (grid,N,t) => [
    t.k ? grid[t.i-N]?.t : null,
    t.j<N-1 ? grid[t.i+1]?.t : null,
    t.k<N-1 ? grid[t.i+N]?.t : null,
    t.j ? grid[t.i-1]?.t : null
  ];
  function paintHazard(c,p,name,time){
    const {x,y,halfW:h,halfH:k}=p;
    const pulse=(Math.sin(time*9)+1)/2;
    if(name==="fire"){
      for(let j=-1;j<=1;j++){
        const a=x+j*h*.20,b=y-h*(.28+((time*8+j*.29)%1)*.24);
        c.beginPath();c.moveTo(a-h*.16,y+k*.6);c.lineTo(a,b);c.lineTo(a+h*.16,y+k*.6);c.closePath();
        c.fillStyle=j===0?"#ffe065":"#ff7140";c.fill();
      }
    } else if(name==="wave"){
      diamond(c,x,y,h,k,"rgba(46,150,216,.62)","#b5f5ff");
      c.beginPath();c.moveTo(x-h*.66,y+k*.27);
      for(let j=0;j<9;j++)c.lineTo(x-h*.66+j*h*.15,y+Math.sin(time*7+j)*k*.28);
      c.strokeStyle="rgba(199,253,255,"+(.50+pulse*.3)+")";c.lineWidth=2;c.stroke();
    } else if(name==="quake"){
      c.beginPath();c.moveTo(x-.72*h,y);c.lineTo(x-.23*h,y-.2*k);
      c.lineTo(x-.12*h,y+.32*k);c.lineTo(x+.62*h,y+.27*k);
      c.strokeStyle=pulse>.35?"#ffe7ac":"#f3bb7c";c.lineWidth=2;c.stroke();
      c.fillStyle="#e7bd8d9e";
      c.fillRect(x-h*.38,y+k*.5,Math.max(2,h*.14),Math.max(2,k*.18));
    }
  }
  function paintStreetLife(c,q,p){
    if(p.halfW<13||q.overlay)return;
    const score=q.local[p.i]?.traffic||0;
    const near=neighbors(q.grid,q.N,p);
    if(!near.includes("road")||(!score&&!near.some(x=>x==="r"||x==="c"||x==="i")))return;
    const roll=(p.i*73+11)%97;
    if(roll>=Math.min(47,14+score*.52))return;
    const east=near[1]==="road",west=near[3]==="road",north=near[0]==="road",south=near[2]==="road";
    const horizontal=(east||west)&&(!(north||south)||roll%2);
    const phase=((q.time*(.6+roll%4*.10)+roll*.052)%1+1)%1-.5;
    const dir=roll%2?1:-1;
    const dx=phase;
    const dy=horizontal?phase:-phase;
    const x=p.x+p.halfW*(dx*dir+(horizontal?-.15:.15)),y=p.y+p.halfH*(dy*dir+.15);
    c.fillStyle="#29343c60";c.fillRect(x-4,y-1,9,5);
    c.fillStyle=["#f1d17b","#f37e79","#aed9e4","#f4eed6"][roll%4];c.fillRect(x-3,y-4,7,4);
    c.fillStyle="#1f4360";c.fillRect(x-1,y-4,2,2);
  }
  function draw(c,q){
    const t=visible(q), terrain=g.AobeeCityIsoTerrain,sprites=g.AobeeCityIsoSprites;
    if(!terrain||!sprites)return false;
    c.imageSmoothingEnabled=false;
    let hash=2166136261;
    // Cache the terrain beneath the changing buildings/overlays; reset on a changed camera or zoning.
    for(const f of t){
      const s=q.grid[f.i].t;
      for(let j=0;j<s.length;j++)hash=Math.imul(hash^s.charCodeAt(j),16777619);
      hash=Math.imul(hash^47,16777619);
    }
    const now=q.time, phase=q.dusk, key=boxKey+"|"+hash+"|"+phase;
    if(!terrainBuffer&&g.document) terrainBuffer=g.document.createElement("canvas");
    function drawTerrain(where){
      where.fillStyle="#21394b";where.fillRect(0,0,q.w,q.h);
      for(const f of t){
        terrain.drawTile(where,q.grid[f.i],f.x,f.y,{
          index:f.i,seed:(f.i*7919)%991,halfW:f.halfW,halfH:f.halfH,
          dusk:phase,time:now,adjacent:neighbors(q.grid,q.N,f)
        });
      }
    }
    if(terrainBuffer){
      if(terrainKey!==key||terrainBuffer.width!==q.w||terrainBuffer.height!==q.h){
        if(terrainBuffer.width!==q.w)terrainBuffer.width=q.w;
        if(terrainBuffer.height!==q.h)terrainBuffer.height=q.h;
        const ground=terrainBuffer.getContext("2d");
        ground.imageSmoothingEnabled=false;drawTerrain(ground);terrainKey=key;
      }
      c.drawImage(terrainBuffer,0,0);
    }else drawTerrain(c);
    const hazards=new Map(q.hazards.map(x=>[x.i,x.type]));
    const selected=q.preview instanceof Set?q.preview:new Set(q.preview);
    for(const f of t){
      const {i,x,y,halfW,halfH}=f;
      if(q.overlay==="access"&&g.AobeeCityTraffic&&q.local[i]){
        const color=g.AobeeCityTraffic.color(q.grid[i],q.local[i].access);
        if(color)diamond(c,x,y,halfW,halfH,color);
      }else if(q.overlay&&q.local[i]){
        const v=q.local[i][q.overlay];
        if(Number.isFinite(v))diamond(c,x,y,halfW,halfH,q.overlay==="water"
          ? v?"#28aaff70":"#ee443369"
          : "hsla("+((["happy","land"].includes(q.overlay)?v:100-v)*1.2)+",90%,50%,.48)");
      }
      if(i===q.inspect)diamond(c,x,y,halfW-1,halfH-1,null,"#82eeef");
      if(i===q.target)diamond(c,x,y,halfW-1,halfH-1,null,"#fff09d");
      if(selected.has(i))diamond(c,x,y,halfW,halfH,q.valid?"#ffe48a83":"#f46d7795",q.valid?"#fff4c3":"#ffb9b0");
      if(i===q.hover)diamond(c,x,y,halfW,halfH,q.hoverValid?"#ffe48a66":"#f46d7780",q.hoverValid?"#fff4c3":"#ffb9b0");
      if(q.grid[i].t==="road")paintStreetLife(c,q,f);
      sprites.drawTile(c,q.grid[i],x,y,{index:i,seed:(i*7919)%991,halfW,halfH,dusk:phase,time:now,adjacent:neighbors(q.grid,q.N,f)});
      if(hazards.has(i))paintHazard(c,f,hazards.get(i),now);
    }
    if(q.dragLabel){
      c.fillStyle="#172c3b";c.fillRect(8,8,190,28);
      c.fillStyle="#fff";c.font="14px sans-serif";c.textAlign="left";
      c.fillText(q.dragLabel,16,27);
    }
    frameCount++;
    return true;
  }
  g.AobeeCityView=Object.freeze({project,unproject,draw,stats:()=>({frames:frameCount,visible:frames.length})});
})(window);
