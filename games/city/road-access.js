// Bounded tile access for AOBEE CITY districts. No map/simulation data is mutated.
(function(root){
 "use strict";
 const MAX_ZONE_WALK=3;
 function adjacent(i,n,fn){
   const x=i%n;
   if(x)fn(i-1);
   if(x<n-1)fn(i+1);
   if(i>=n)fn(i-n);
   if(i+n<n*n)fn(i+n);
 }
 const walkable=a=>a&&a.t!=="sea"&&a.t!=="hill"&&a.t!=="seawall";
 function powerRoads(grid,n){
   const seen=new Uint8Array(grid.length),q=[];
   for(let i=0;i<grid.length;i++)if(grid[i].t==="plant"){seen[i]=1;q.push(i);}
   for(let k=0;k<q.length;k++)adjacent(q[k],n,i=>{
     if(!seen[i]&&(grid[i].t==="road"||grid[i].t==="plant")){
       seen[i]=1;q.push(i);
     }
   });
   return q.filter(i=>grid[i].t==="road");
 }
 function walkMap(grid,n,sources,max=MAX_ZONE_WALK){
   const distance=new Int8Array(grid.length).fill(-1), closest=new Int32Array(grid.length).fill(-1),q=[];
   for(const s of sources){
     if(!walkable(grid[s])||distance[s]>=0)continue;
     distance[s]=0;closest[s]=s;q.push(s);
   }
   for(let k=0;k<q.length;k++){
     const j=q[k],d=distance[j]+1;if(d>max)continue;
     adjacent(j,n,i=>{
       if(distance[i]>=0||!walkable(grid[i]))return;
       distance[i]=d;closest[i]=closest[j];q.push(i);
     });
   }
   return {distance,closest};
 }
 function color(a,d){
   if(!walkable(a))return null;
   return d===0?"#4cbbdf77":d===1?"#63d98377":d===2?"#9ed96577":d===3?"#f1cc6977":"#ed6a7577";
 }
 root.AobeeCityTraffic=Object.freeze({MAX_ZONE_WALK,adjacent,walkMap,powerRoads,color});
})(window);
