(function(global){
const levels=[
 {name:'消えたランプ',hint:'木の床は静か。見張りの赤い範囲をよけて、星の歯車を拾おう。',map:['#########','#......E#','#..##...#','#.......#','#...~#*.#','#...~#..#','#...~...#','#S......#','#########'],g:[[[6,2],[7,2],[7,5],[6,5]]],lures:1},
 {name:'鳴る床の向こう',hint:'金属の床で足音が響く。しのび足なら静かに渡れるよ。',map:['#########','#*#....E#','#.#.##..#','#..~~~~.#','#.#..#..#','#.#..#..#','#..~~~*.#','#S......#','#########'],g:[[[3,3],[7,3],[7,6],[3,6]]],lures:2},
 {name:'真夜中の大歯車',hint:'見張りが2体。音コマを投げて、進みたい道と反対に誘おう。',map:['#########','#*.....E#','#.#.###.#','#.~.~...#','#.#.#.#.#','#...#.~~#','#.#.....#','#S#.###*#','#########'],g:[[[3,1],[3,5],[1,5],[1,1]],[[7,3],[5,3],[5,6],[7,6]]],lures:3},
];
const additions = typeof module!=='undefined' ? require('./levels-extra.js') : global.WorkshopExtraLevels;
if(Array.isArray(additions))levels.push(...additions);
const TRAINING = levels.length;
levels.push({name:'最初の潜入',hint:'音で見張りを動かして、星の歯車を取り返そう。',map:[
 '#########','#########','#########','#########','##.######','##...*.E#','##.######','##S######','#########'
],g:[[[4,5],[6,5]]],lures:1});
const D=[[1,0],[0,1],[-1,0],[0,-1]], key=(x,y)=>y*9+x, dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y), pt=(x,y)=>({x,y});
class Game{
 constructor(n=0){const l=levels[n];this.n=n;this.map=l.map;this.time=0;this.lures=l.lures;this.gears=new Set;this.alert=0;this.noises=[];this.stealth=false;this.status='play';this.note='';this.clock=0;this.guards=l.g.map((path,i)=>({path:path.map(a=>pt(...a)),i:1,x:path[0][0],y:path[0][1],dir:Math.abs(path[1][0]-path[0][0])?(path[1][0]>path[0][0]?0:2):(path[1][1]>path[0][1]?1:3),next:1.05+i*.23,target:null,linger:0}));
 this.map.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch==='S')this.player=pt(x,y);if(ch==='E')this.exit=pt(x,y);if(ch==='*')this.gears.add(key(x,y));}));
 }
 tile(x,y){return this.map[y]?.[x]??'#'}
 floor(x,y){return this.tile(x,y)!=='#'}
 line(a,b){const n=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y));for(let i=1;i<=n*3;i++){let s=i/(n*3);if(!this.floor(Math.round(a.x+(b.x-a.x)*s),Math.round(a.y+(b.y-a.y)*s)))return false;}return true;}
 path(a,b){const todo=[{x:a.x,y:a.y,first:null,len:0}], seen=new Set([key(a.x,a.y)]);for(let i=0;i<todo.length;i++){let c=todo[i];if(c.x===b.x&&c.y===b.y)return c;for(let d=0;d<4;d++){let [dx,dy]=D[d],x=c.x+dx,y=c.y+dy,id=key(x,y);if(this.floor(x,y)&&!seen.has(id)){seen.add(id);todo.push({x,y,first:c.first??d,len:c.len+1});}}}return null;}
 sees(g,p){const [dx,dy]=D[g.dir],x=p.x-g.x,y=p.y-g.y,d=x*dx+y*dy,w=Math.abs(x*dy-y*dx);return (d>0&&d<=3&&w<=Math.floor(d/2)&&this.line(g,p))||(!x&&!y);}
 sound(x,y,r){this.noises.push({x,y,r,born:this.time});let heard=0;for(let g of this.guards){const p=this.path(g,pt(x,y));if(p&&p.len<=r){heard++;g.target=pt(x,y);g.linger=0;if(p.first!==null)g.dir=p.first;g.next=Math.max(this.time+.36,Math.min(g.next,this.time+.6));}}return heard;}
 move(dir){if(this.status!=='play')return false;const p=this.player,[dx,dy]=D[dir],x=p.x+dx,y=p.y+dy;if(!this.floor(x,y))return false;this.player=pt(x,y);if(!this.stealth&&this.tile(x,y)==='~')this.sound(x,y,4);if(this.gears.delete(key(x,y)))this.note=this.gears.size?'歯車を手に入れた！':'出口の扉が開いた！';if(this.guards.some(g=>g.x===x&&g.y===y))this.status='caught';else if(x===this.exit.x&&y===this.exit.y){if(this.gears.size)this.note='先に星の歯車を集めよう。';else this.status='clear';}return true;}
 willHear(g,x,y){const p=this.path(g,pt(x,y));return !!p&&p.len<=8;}
 canToss(x,y){const p=pt(x,y),d=dist(this.player,p);return this.status==='play'&&this.lures>0&&d>0&&d<=4&&this.floor(x,y)&&this.line(this.player,p);}
 toss(x,y){if(!this.canToss(x,y))return false;this.lures--;const heard=this.sound(x,y,8);this.note=heard?'カラン！ 見張りは音の方へ。':'カラン… 音は見張りまで届かなかった。';return true;}
 tick(dt){if(this.status!=='play')return;this.time+=dt;
 for(let g of this.guards){if(this.time<g.next)continue;
 if(g.target&&dist(g,g.target)===0){if(!g.linger)g.linger=this.time+1.85;
 if(this.time<g.linger){g.next=this.time+.1;continue;}g.target=null;g.linger=0;}
 let a=g.target||g.path[g.i];if(!g.target&&dist(g,a)===0){g.i=(g.i+1)%g.path.length;a=g.path[g.i];}
 const path=this.path(g,a);if(path?.first!=null){g.dir=path.first;g.x+=D[g.dir][0];g.y+=D[g.dir][1];}
 g.next=this.time+(g.target?.62:.83);
 }
 const overlap=this.guards.some(g=>g.x===this.player.x&&g.y===this.player.y);
 const seen=this.guards.some(g=>this.sees(g,this.player));this.alert=Math.max(0,this.alert+(seen?dt:-dt*1.65));if(overlap||this.alert>=.68)this.status='caught';this.noises=this.noises.filter(s=>this.time-s.born<.75);
 }
}
const out={Game,levels,D,TRAINING};
if(typeof module!=='undefined')module.exports=out;else global.Workshop=out;
})(typeof globalThis==='undefined'?this:globalThis);
