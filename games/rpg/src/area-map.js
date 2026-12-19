(function(root){
 'use strict';
 // Only public routes, plus shortcuts the story has already opened. Never enumerate quest markers or chests.
 const earlyBack=new Set(['return-village','back-woods','back-hollow','back-spring']);
 const coastBack=new Set(['road-back','harbor-back','cave-back','tower-back','furnace-back']);
 const cityOpen=new Set(['station-back','plaza-station','research-gate','commerce-gate','commerce-back','research-back','lab-gate','lab-back','archive-back','clocktower-back']);
 const bureauBack=new Set(['bureau-back','vault-back','facility-back','core-back']);
 const cityRequires={'city-gate':'EV301','archive-gate':'miraGuest','clocktower-gate':'EV303','bureau-gate':'EV304','vault-gate':'c3SecurityDoor','facility-gate':'EV306','core-gate':'guardianStopped'};
 const castleRequires={'valley-gate':'EV401','castle-gate':'EV402','garden-gate':'EV403','gallery-gate':'EV404','observatory-gate':'EV406','seal-gate':'EV406','top-gate':'EV410'};
 const lifeRequires={'c5-grove-gate':'EV503','life-gate':'EV504','c5-light-gate':'EV507','c5-compute-gate':'EV510','life-core-gate':'c5LifeConnected','light-core-gate':'c5LightConnected','compute-core-gate':'c5ComputeConnected'};
 const abyssRequires=['EV601','EV602','EV603','EV604','EV605','EV607'];
 const key=(x,y)=>x+','+y;
 function openGate(o,s){
  const id=o.id,e=s.events;
  if(o.hidden||o.secret||!id)return false;
  if(id==='service-lift')return !!(e.chapter1Complete&&e.crystalTested);
  if(o.type!=='gate')return false;
  const p=root.AobeeStory.stage(s), c1=e.chapter1Stage;
  if(earlyBack.has(id))return true;
  if(id==='forest')return p!=='morning'; // Includes the departure scene, which leads to the forest.
  if(id==='hill-gate')return root.AobeeStory.stages.indexOf(p)>=2;
  if(id==='chapter-entry')return p==='complete';
  if(id==='moco-trail')return root.AobeeChapter1.later.includes(c1);
  if(id==='spring-gate')return ['spring','stones','shrineTrail'].includes(c1)||!!(e.leafyJoined&&root.AobeeChapter1.later.includes(c1));
  if(id==='shrine-gate')return c1==='shrineTrail'||root.AobeeFinale.stages.includes(c1);
  if(coastBack.has(id))return !!e.chapter1Complete;
  if(id==='coast-gate')return !!(e.chapter1Complete&&e.chapter2Stage);
  if(id==='harbor-gate')return !!(e.chapter1Complete&&e.roadMarker);
  if(id==='cave-gate')return !!(e.chapter1Complete&&e.shipsRescued);
  if(id==='lighthouse-gate')return !!(e.chapter1Complete&&e.crystalTested);
  if(id==='furnace-gate')return !!(e.chapter1Complete&&e.warbeeRetreatSeen);
  if(id==='chronoa-gate')return !!e.chapter2Complete;
  if(cityOpen.has(id))return !!e.chapter3Stage;
  if(Object.hasOwn(cityRequires,id))return !!(e.chapter3Stage&&e[cityRequires[id]]);
  if(bureauBack.has(id))return !!e.chapter3Stage;
  if(id==='blackstar-road')return !!e.chapter3Complete;
  if(Object.hasOwn(root.AobeeChapter4.routes,id))return !!(e.chapter4Stage&&(!Object.hasOwn(castleRequires,id)||e[castleRequires[id]]));
  const r5=root.AobeeChapter5.routes[id];
  if(Array.isArray(r5)&&r5[3]===s.mapId)return !!(e.chapter4Complete&&e[lifeRequires[id]||'EV502']);
  const r6=root.AobeeChapter6.routes[id];
  if(Array.isArray(r6)&&r6[3]===s.mapId){
   if(!e.chapter5Complete)return false;
   if(id.startsWith('c6-forward-'))return !!e[abyssRequires[Number(id.at(-1))]];
   if(id.startsWith('c6-short-'))return !!e['c6Visited'+id.at(-1)];
   return true;
  }
  if(id==='ex-record-gate')return !!(e.gameClear&&e.postgame?.EX105?.done);
  if(id==='ex-record-back')return !!e.gameClear;
  return false;
 }
 function inspect(map,state,maps){
  const pos=state.position, dirs=Object.values(maps.directions);
  const doors=new Set(map.doors.map(d=>key(d.x,d.y)));
  const points=[{x:pos.x,y:pos.y}],reachable=new Set([key(pos.x,pos.y)]);
  for(let i=0;i<points.length;i++){
   const p=points[i];
   if(i&&doors.has(key(p.x,p.y)))continue; // A step on a door leaves this area.
   for(const [dx,dy] of dirs){
    const x=p.x+dx,y=p.y+dy,k=key(x,y);
    if(!reachable.has(k)&&maps.walkable(map,x,y)){reachable.add(k);points.push({x,y});}
   }
  }
  const exits=map.doors.filter(d=>!d.hidden&&!d.secret&&maps.maps[d.to]&&reachable.has(key(d.x,d.y)))
   .map(d=>({x:d.x,y:d.y,label:maps.maps[d.to].name+'へ'}));
  for(const o of map.objects){
   if(!openGate(o,state)||!points.some(p=>maps.distance(p,o)===1))continue;
   const label=(o.label||({forest:'星の森へ','return-village':'ほしの丘へ'}[o.id])||'出入口').replace(/^[←↑↓→]\s*|\s*[←↑↓→]$/g,'');
   exits.push({x:o.x,y:o.y,label});
  }
  return {pos:{x:pos.x,y:pos.y},reachable,exits:exits.sort((a,b)=>a.y-b.y||a.x-b.x)};
 }
 const walkColors={path:'#d9be89',bridge:'#d9be89',floor:'#65819a',rug:'#65819a',grass:'#52786d',flower:'#52786d'};
 function paint(canvas,map,data){
  const step=20,g=canvas.getContext('2d');
  canvas.width=map.w*step;canvas.height=map.h*step;
  for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){
   const t=map.tiles[y]?.[x];
   g.fillStyle=data.reachable.has(key(x,y))?(walkColors[t]||'#557784'):(t==='water'?'#245170':'#203549');
   g.fillRect(x*step,y*step,step,step);
  }
  function marker(x,y,n,fill,r){
   g.beginPath();g.arc((x+.5)*step,(y+.5)*step,r,0,Math.PI*2);
   g.fillStyle=fill;g.fill();g.lineWidth=2.5;g.strokeStyle='#172839';g.stroke();
   g.fillStyle='#142235';g.font='800 15px "Shippori Mincho",sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.fillText(n,(x+.5)*step,(y+.54)*step);
  }
  const currentExit=data.exits.findIndex(e=>e.x===data.pos.x&&e.y===data.pos.y);
  data.exits.forEach((e,i)=>marker(e.x,e.y,i+1,'#ffd96a',12));
  if(currentExit<0)marker(data.pos.x,data.pos.y,'●','#a3e9ff',12);
  else{
   g.beginPath();g.arc((data.pos.x+.5)*step,(data.pos.y+.5)*step,15.5,0,Math.PI*2);
   g.strokeStyle='#a3e9ff';g.lineWidth=3;g.stroke();
  }
 }
 root.AobeeAreaMap={inspect,paint};
})(globalThis);
