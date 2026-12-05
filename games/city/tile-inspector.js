// Read-only explanation of the existing City simulation.
(function(root){
 "use strict";
 const RCI={r:"住宅",c:"商業",i:"工業"};
 const zoneNames={grass:"草地",tree:"森林",sea:"海",hill:"丘陵"};
 function nearestRoad(grid,n,index,max=12){
   if(index<0||index>=grid.length)return -1;
   const walk=i=>grid[i]&&!["sea","hill","seawall"].includes(grid[i].t);
   if(!walk(index))return -1;
   const seen=new Uint8Array(grid.length),q=[[index,0]];
   seen[index]=1;
   for(let k=0;k<q.length;k++){
     const [i,d]=q[k];
     if(grid[i].t==="road")return d;
     if(d>=max)continue;
     const x=i%n,j=[x?i-1:-1,x<n-1?i+1:-1,i>=n?i-n:-1,i+n<grid.length?i+n:-1];
     for(const t of j)if(t>=0&&!seen[t]&&walk(t)){seen[t]=1;q.push([t,d+1])}
   }
   return -1;
 }
 function describe(v){
   const a=v.tile, k=a.t, level=a.l||0, zoning=Object.hasOwn(RCI,k), title=v.name||zoneNames[k]||RCI[k]||"区画";
   const facts=[],blockers=[],risks=[];
   facts.push(level&&zoning ? "発展レベル "+level+"/3" : zoning?"未発展":"");
   if(k==="r")facts.push("人口 "+level*12+"人");
   if(k==="c"||k==="i")facts.push("雇用 "+level*(k==="c"?8:15)+"人");
   if(zoning&&Number.isFinite(v.demand))facts.push("需要 "+Math.round(v.demand*100)+"%");
   if(v.poweredDistance>=0)facts.push("通電した道路まで "+v.poweredDistance+"マス");
   else if(v.nearestDistance>=0)facts.push("一番近い道路まで "+v.nearestDistance+"マス");
   if(!zoning){
     return {title,summary:facts.filter(Boolean).join(" ・ ")||"ここは発展を待つ地区ではありません。",blockers,
       closing:"住宅・商業・工業をタップすると、発展条件が見られます。",kind:"info"};
   }
   if(v.poweredDistance<0){
     if(v.nearestDistance<0)blockers.push("近くに道路がありません。3マス以内に道路をつくってください。");
     else if(v.nearestDistance>3)blockers.push("道路まで"+v.nearestDistance+"マス。発展できるのは3マス以内です。");
     else blockers.push("近くの道路に電気が届いていません。道路を発電所につないでください。");
   }
   if(v.capacity===0)blockers.push("使える発電所がありません。道路につながった発電所が必要です。");
   else if(v.usedPower>v.capacity||(level<3&&v.usedPower+2>v.capacity))blockers.push("電力不足です（使用 "+v.usedPower+" / 供給 "+v.capacity+"）。");
   if(k==="r"){
     if(v.water)facts.push("水道あり");
     else if(v.population>=120)blockers.push("水道が届いていません。道路につながる給水塔と供給範囲を確認してください。");
     else facts.push("水道は人口120人から必要");
   }
   if(v.happiness<30)risks.push("幸福度が低く、今の建物が減ることがあります（"+v.happiness+"%）。");
   if(v.tax>13)risks.push("税率が高く、今の建物が減ることがあります（"+v.tax+"%）。");
   const declining=v.poweredDistance<0||v.usedPower>v.capacity||risks.length>0;
   const closing=declining&&level>0?"今ある建物も、原因が解決しないと縮小することがあります。"
     :level>=3?"最大レベルに到達しています。"
     :blockers.length?"発展に必要な条件を確認してください。"
     :"主な条件はクリアしています。需要に応じて時間をかけて発展します。";
   return {title,summary:facts.filter(Boolean).join(" ・ "),blockers:[...blockers,...risks],closing,kind:blockers.length||risks.length?"warn":"ok"};
 }
 root.AobeeCityInspector=Object.freeze({describe,nearestRoad});
})(window);
